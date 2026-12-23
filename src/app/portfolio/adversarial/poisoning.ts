import type * as THREE from 'three';

import { COLORS, labelSprite } from '../quantum/three-kit';
import {
  type Example,
  Terrain,
  answerPoint,
  ball,
  choices,
  duration,
  gaussian,
  learn,
  percent,
  place,
  readout,
  seeded,
  terrainStage
} from './scene-kit';
import type { Strings } from './strings';

type Mode = 'clean' | 'degrade' | 'backdoor';

const REACH = 0.2;
const TRIGGER: [number, number] = [-0.5, 0.78];

const cloud = (
  random: () => number,
  n: number,
  [cx, cy]: [number, number],
  spread: number,
  label: number
): Example[] =>
  Array.from({ length: n }, () => ({
    x: Math.max(-0.95, Math.min(0.95, cx + spread * gaussian(random))),
    y: Math.max(-0.95, Math.min(0.95, cy + spread * gaussian(random))),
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

  let mode: Mode = 'clean';
  choices<Mode>(
    root,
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
  const terrain = new Terrain((x, y) => answerPoint(model(x, y)));
  stage.world.add(terrain.mesh);
  const zone = labelSprite(t.trigger, 0.24);
  zone.position.copy(place(TRIGGER[0], TRIGGER[1], 0.95));
  stage.world.add(zone);

  const surface = (p: Example) => answerPoint(model(p.x, p.y)).height + 0.03;
  const dots = training.map((p) => {
    const dot = ball(0.035, p.label < 0 ? COLORS.blue : COLORS.accentDark);
    stage.world.add(dot);
    return { p, dot, from: 0 };
  });
  let bad: { p: Example; dot: THREE.Mesh; from: number }[] = [];

  const out = readout(root);
  let progress = 1;
  let seconds = 0;

  const show = () => {
    // Primero caen los ejemplos envenenados y después el modelo aprende de ellos.
    const fall = Math.min(1, progress / 0.5);
    const learnt = Math.max(0, (progress - 0.4) / 0.6);
    terrain.morph(learnt);
    for (const { p, dot, from } of dots) {
      dot.position.copy(place(p.x, p.y, from + (surface(p) - from) * learnt));
    }
    for (const { p, dot, from } of bad) {
      dot.position.copy(
        place(p.x, p.y, from + (surface(p) - from) * fall * fall)
      );
    }
    stage.invalidate();
  };

  const train = () => {
    for (const { dot } of bad) {
      stage.world.remove(dot);
      dot.geometry.dispose();
      (dot.material as THREE.Material).dispose();
    }
    for (const d of dots) d.from = d.dot.position.y;
    model = learn([...training, ...poison[mode]], REACH);
    terrain.target((x, y) => answerPoint(model(x, y)));
    bad = poison[mode].map((p, i) => {
      const dot = ball(0.045, COLORS.red);
      stage.world.add(dot);
      return { p, dot, from: 1.4 + (i % 5) * 0.15 };
    });
    progress = 0;
    seconds = duration(2);

    const hits = test.filter((p) => model(p.x, p.y) * p.label > 0).length;
    out.values(
      `${t.accuracy}: ${percent(hits / test.length)}`,
      `${t.withTrigger}: ${model(...TRIGGER) < 0 ? t.blue : t.brown}`
    );
    out.note(t.notes[mode]);
  };
  train();
  progress = 1;
  show();

  stage.onFrame((dt) => {
    if (progress >= 1) return false;
    progress = seconds ? Math.min(1, progress + dt / seconds) : 1;
    show();
    return true;
  });
  return () => stage.dispose();
}
