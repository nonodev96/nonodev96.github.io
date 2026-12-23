import * as THREE from 'three';

import { COLORS, button, el } from '../quantum/three-kit';
import {
  BLANK,
  BROWN,
  HALF,
  Terrain,
  ball,
  choices,
  duration,
  percent,
  place,
  readout,
  seeded,
  terrainStage
} from './scene-kit';
import type { Strings } from './strings';

type Mode = 'memorises' | 'generalises';

const MEMBERS = 16;
const PEAK_WIDTH = 0.08;
/** Seguridad a partir de la cual el atacante dice que el registro estaba. */
const THRESHOLD = 0.52;

/** Inferencia de pertenencia: el modelo se delata con lo que ha memorizado. */
export function inferenceWidget(
  root: HTMLElement,
  label: string,
  strings: Strings
): () => void {
  const t = strings.inference;
  const random = seeded(11);
  const spot = () => ({ x: random() * 1.8 - 0.9, y: random() * 1.8 - 0.9 });
  const near = (
    a: { x: number; y: number },
    b: { x: number; y: number },
    d: number
  ) => Math.hypot(a.x - b.x, a.y - b.y) < d;

  // No todos los registros se recuerdan igual: unos dejan más huella que otros.
  const members: { x: number; y: number; mark: number }[] = [];
  while (members.length < MEMBERS) {
    const p = spot();
    if (!members.some((m) => near(m, p, 0.32))) {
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
  const relief = (x: number, y: number) => {
    const c = confidence(x, y);
    return {
      height: c,
      color: BLANK.clone().lerp(BROWN, Math.min(1, Math.max(0, c - 0.2) / 0.5))
    };
  };

  choices<Mode>(
    root,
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
  const controls = el('div', 'q-controls');
  root.append(controls);

  const stage = terrainStage(root, label);
  const terrain = new Terrain(relief);
  const level = new THREE.Mesh(
    new THREE.PlaneGeometry(2 * HALF, 2 * HALF),
    new THREE.MeshBasicMaterial({
      color: COLORS.blue,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  level.rotation.x = -Math.PI / 2;
  level.position.y = THRESHOLD;
  const record = ball(0.07, COLORS.ink);
  record.visible = false;
  stage.world.add(terrain.mesh, level, record);

  const out = readout(root);
  let tries = 0;
  let hits = 0;
  let current = { x: 0, y: 0, member: false };
  let drop = 1;
  let dropSeconds = 0;
  let morph = 1;
  let morphSeconds = 0;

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
    while (members.some((m) => near(m, p, 0.24))) p = spot();
    return { ...p, member: false };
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
    dropSeconds = duration(0.9);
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
    report();
    out.note(t.guess(says, current.member));
  };

  const reset = () => {
    tries = 0;
    hits = 0;
    drop = 1;
    record.visible = false;
    terrain.target(relief);
    morph = 0;
    morphSeconds = duration(1);
    report();
    out.note(mode === 'memorises' ? t.start : t.startGeneral);
  };

  controls.append(
    button(t.tryOne, () => attempt(1), 'q-btn q-btn--action'),
    button(t.tryMany, () => attempt(20), 'q-btn q-btn--action'),
    button(strings.reset, () => reset(), 'q-btn q-btn--ghost')
  );
  reset();

  stage.onFrame((dt) => {
    let moving = false;
    if (morph < 1) {
      morph = morphSeconds ? Math.min(1, morph + dt / morphSeconds) : 1;
      terrain.morph(morph);
      moving = true;
    }
    if (drop < 1) {
      drop = dropSeconds ? Math.min(1, drop + dt / dropSeconds) : 1;
      const floor = confidence(current.x, current.y) + 0.07;
      record.position.copy(
        place(current.x, current.y, 1.9 + (floor - 1.9) * drop * drop)
      );
      if (drop >= 1) finish();
      moving = true;
    }
    return moving;
  });
  return () => stage.dispose();
}
