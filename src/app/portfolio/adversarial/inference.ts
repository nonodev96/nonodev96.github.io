import * as THREE from 'three';

import { COLORS, button } from '../quantum/three-kit';
import {
  ball,
  choices,
  duration,
  exploreTerrain,
  iconButton,
  percent,
  readout,
  seeded,
  terrainStage,
  toolbar
} from './scene-kit';
import type { Strings } from './strings';
import { HALF, Terrain, type TerrainPoint, place } from './terrain';

type Mode = 'memorises' | 'generalises';

const MEMBERS = 16;
const PEAK_WIDTH = 0.08;
/** Seguridad a partir de la cual el atacante dice que el registro estaba. */
const THRESHOLD = 0.52;
const RADIUS = 0.06;

/** Inferencia de pertenencia: el modelo se delata con lo que ha memorizado. */
export function inferenceWidget(
  root: HTMLElement,
  label: string,
  strings: Strings
): () => void {
  const t = strings.inference;
  const random = seeded(11);
  const spot = () => ({ x: random() * 1.64 - 0.82, y: random() * 1.64 - 0.82 });
  const near = (
    a: { x: number; y: number },
    b: { x: number; y: number },
    d: number
  ) => Math.hypot(a.x - b.x, a.y - b.y) < d;

  // No todos los registros se recuerdan igual: unos dejan más huella que otros.
  const members: { x: number; y: number; mark: number }[] = [];
  while (members.length < MEMBERS) {
    const p = spot();
    if (!members.some((m) => near(m, p, 0.29))) {
      members.push({ ...p, mark: 0.1 + 0.55 * random() });
    }
  }

  let mode: Mode = 'memorises';
  const confidence = (x: number, y: number) => {
    let c = 0.32 + 0.1 * Math.sin(2.2 * x + 0.6) * Math.cos(1.9 * y);
    for (const m of members) {
      const d2 = (m.x - x) ** 2 + (m.y - y) ** 2;
      c +=
        (mode === 'memorises' ? m.mark : 0.05 * m.mark) *
        Math.exp(-d2 / (2 * PEAK_WIDTH ** 2));
    }
    return c;
  };
  const relief = (x: number, y: number): TerrainPoint => {
    const c = confidence(x, y);
    return {
      height: c,
      a: 1,
      b: 0,
      ink: Math.min(1, Math.max(0, (c - 0.38) / 0.35))
    };
  };

  const bar = toolbar(root);
  choices<Mode>(
    bar,
    t.model,
    [
      ['memorises', t.memorises],
      ['generalises', t.generalises]
    ],
    mode,
    (key) => {
      mode = key;
      reset();
    }
  );

  const stage = terrainStage(root, label);
  const terrain = new Terrain(
    { colors: [COLORS.accent, COLORS.accent], level: THRESHOLD },
    relief
  );
  const level = new THREE.Mesh(
    new THREE.PlaneGeometry(1.84 * HALF, 1.84 * HALF),
    new THREE.MeshBasicMaterial({
      color: COLORS.blue,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  level.rotation.x = -Math.PI / 2;
  level.position.y = THRESHOLD;
  level.renderOrder = 2;
  const record = ball(RADIUS, COLORS.ink);
  record.visible = false;
  stage.world.add(level, record);

  const out = readout(root);
  let tries = 0;
  let hits = 0;
  let current = { x: 0, y: 0, member: false };
  let drop = 1;
  let seconds = 0;

  const report = () =>
    out.values(
      `${t.hits}: ${hits} / ${tries}${tries ? ` (${percent(hits / tries)})` : ''}`,
      `${t.chance}: 50 %`
    );

  const pick = () => {
    if (random() < 0.5) {
      const m = members[Math.floor(random() * MEMBERS)];
      return { x: m.x, y: m.y, member: true };
    }
    let p = spot();
    while (members.some((m) => near(m, p, 0.22))) p = spot();
    return { ...p, member: false };
  };

  const score = () => {
    const says = confidence(current.x, current.y) > THRESHOLD;
    tries++;
    if (says === current.member) hits++;
    return says;
  };
  const finish = () => {
    drop = 1;
    const says = score();
    record.material.color.set(
      says === current.member ? COLORS.green : COLORS.red
    );
    if (seconds) terrain.ripple(current.x, current.y, 0.07);
    report();
    out.note(t.guess(says, current.member));
  };
  /** Prueba n registros; se ve caer solo el último. */
  const attempt = (n: number) => {
    if (drop < 1) finish();
    for (let i = 0; i < n; i++) {
      current = pick();
      if (i < n - 1) score();
    }
    record.visible = true;
    record.material.color.set(COLORS.ink);
    drop = 0;
    seconds = duration(0.75);
    stage.invalidate();
  };

  const reset = () => {
    tries = 0;
    hits = 0;
    drop = 1;
    record.visible = false;
    terrain.shadow(9, 9, 0);
    terrain.change(relief, duration(1.2), [0, 0]);
    report();
    out.note(mode === 'memorises' ? t.start : t.startGeneral);
    stage.invalidate();
  };

  bar.append(
    button(t.tryOne, () => attempt(1), 'q-btn q-btn--action'),
    button(t.tryMany, () => attempt(20), 'q-btn q-btn--action'),
    iconButton('reset', strings.reset, () => reset())
  );
  exploreTerrain(stage, terrain, {
    describe: (x, y) => percent(confidence(x, y)),
    dots: () =>
      record.visible
        ? [{ ...current, color: record.material.color.getHex() }]
        : []
  });
  report();
  out.note(t.start);

  stage.onFrame((dt) => {
    if (drop >= 1) return false;
    drop = seconds ? Math.min(1, drop + dt / seconds) : 1;
    const { x, y } = current;
    const floor = terrain.heightAt(x, y) + RADIUS;
    const h = floor + (1.8 - floor) * (1 - drop * drop);
    record.position.copy(place(x, y, h));
    terrain.shadow(x, y, h - floor);
    if (drop >= 1) finish();
    return true;
  });
  return () => stage.dispose();
}
