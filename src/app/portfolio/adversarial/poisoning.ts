import * as THREE from 'three';

import { COLORS } from '../quantum/three-kit';
import {
  Beads,
  type Example,
  answerPoint,
  choices,
  duration,
  exploreTerrain,
  gaussian,
  learn,
  percent,
  readout,
  seeded,
  terrainStage,
  toolbar
} from './scene-kit';
import type { Strings } from './strings';
import { Terrain, place } from './terrain';

type Mode = 'clean' | 'degrade' | 'backdoor';

const REACH = 0.2;
const TRIGGER: [number, number] = [-0.5, 0.72];
const FALL = 0.5;
const SPREAD = 0.7;

const cloud = (
  random: () => number,
  n: number,
  [cx, cy]: [number, number],
  spread: number,
  label: number
): Example[] =>
  Array.from({ length: n }, () => ({
    x: Math.max(-0.9, Math.min(0.9, cx + spread * gaussian(random))),
    y: Math.max(-0.9, Math.min(0.9, cy + spread * gaussian(random))),
    label
  }));

/** Envenenamiento: ejemplos manipulados que cambian lo que aprende el modelo. */
export function poisoningWidget(
  root: HTMLElement,
  label: string,
  strings: Strings
): () => void {
  const t = strings.poisoning;
  const random = seeded(7);
  const groups = (n: number) => [
    ...cloud(random, n, [-0.5, -0.3], 0.2, -1),
    ...cloud(random, n, [0.5, -0.3], 0.2, 1)
  ];
  const training = groups(30);
  // Entradas nuevas, que el modelo no ha visto, para medir el acierto.
  const test = groups(200);
  const poison: Record<Mode, Example[]> = {
    clean: [],
    degrade: cloud(random, 26, [-0.45, -0.3], 0.17, 1),
    backdoor: cloud(random, 12, TRIGGER, 0.07, 1)
  };
  /** De dónde sale la onda de lo aprendido. */
  const origin: Record<Mode, [number, number]> = {
    clean: [0, 0],
    degrade: [-0.45, -0.3],
    backdoor: TRIGGER
  };

  let mode: Mode = 'clean';
  choices<Mode>(
    toolbar(root),
    t.data,
    [
      ['clean', t.clean],
      ['degrade', t.degrade],
      ['backdoor', t.backdoor]
    ],
    mode,
    (key) => {
      mode = key;
      train();
    }
  );

  const stage = terrainStage(root, label);
  let model = learn(training, REACH);
  const terrain = new Terrain(
    { colors: [COLORS.blue, COLORS.accent], boundary: true },
    (x, y) => answerPoint(model(x, y))
  );
  stage.tag(t.trigger, stage.world, place(TRIGGER[0], TRIGGER[1], 0.5));

  const good = new Beads(training.length, 0.032);
  for (const [i, p] of training.entries()) {
    good.color(
      i,
      new THREE.Color(p.label < 0 ? COLORS.blue : COLORS.accentDark)
    );
  }
  const bad = new Beads(26, 0.04);
  for (let i = 0; i < 26; i++) bad.color(i, new THREE.Color(COLORS.red));
  stage.world.add(good.mesh, bad.mesh);

  const out = readout(root);
  /** Segundos desde que se eligieron los datos. */
  let clock = Number.POSITIVE_INFINITY;
  let learning = false;
  const landed = new Set<number>();
  const delay = (i: number) => (SPREAD * i) / Math.max(1, poison[mode].length);

  const show = () => {
    for (const [i, p] of training.entries()) {
      good.set(i, place(p.x, p.y, terrain.heightAt(p.x, p.y) + 0.02));
    }
    for (let i = 0; i < 26; i++) {
      const p = poison[mode][i];
      const k = Math.min(1, (clock - delay(i)) / FALL);
      if (!p || k <= 0) {
        bad.hide(i);
        continue;
      }
      const floor = terrain.heightAt(p.x, p.y) + 0.03;
      const h = floor + (1.7 - floor) * (1 - k * k);
      bad.set(i, place(p.x, p.y, h), 1, k < 1 ? 1 + 2.5 * k : 1);
      if (k >= 1 && !landed.has(i)) {
        landed.add(i);
        if (duration(1)) terrain.ripple(p.x, p.y, 0.05);
      }
    }
  };

  const relearn = () => {
    learning = false;
    terrain.change(
      (x, y) => answerPoint(model(x, y)),
      duration(1.5),
      origin[mode]
    );
  };

  const train = () => {
    model = learn([...training, ...poison[mode]], REACH);
    landed.clear();
    clock = duration(1) ? 0 : Number.POSITIVE_INFINITY;
    learning = true;
    if (clock > 0 || mode === 'clean') relearn();
    report();
    show();
    stage.invalidate();
  };

  const report = () => {
    const hits = test.filter((p) => model(p.x, p.y) * p.label > 0).length;
    out.values(
      `${t.accuracy}: ${percent(hits / test.length)}`,
      `${t.withTrigger}: ${model(...TRIGGER) < 0 ? t.blue : t.brown}`
    );
    out.note(t.notes[mode]);
  };

  exploreTerrain(stage, terrain, {
    describe: (x, y) => (model(x, y) < 0 ? t.blue : t.brown),
    dots: () => [
      ...training.map((p) => ({
        ...p,
        color: p.label < 0 ? COLORS.blue : COLORS.accentDark
      })),
      ...poison[mode].map((p) => ({ ...p, color: COLORS.red }))
    ]
  });
  report();
  show();

  stage.onFrame((dt) => {
    const falling = clock < SPREAD + FALL;
    if (!falling && terrain.settled) return false;
    clock += dt;
    // Primero caen los ejemplos y después el modelo aprende de ellos.
    if (learning && clock > 0.75 * (SPREAD + FALL)) relearn();
    show();
    return true;
  });
  return () => stage.dispose();
}
