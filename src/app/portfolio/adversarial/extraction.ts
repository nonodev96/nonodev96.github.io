import * as THREE from 'three';

import { button, COLORS } from '../quantum/three-kit';
import {
  answerPoint,
  Beads,
  BLUE,
  BROWN,
  duration,
  type Example,
  iconButton,
  learn,
  percent,
  readout,
  riseWhenSeen,
  seeded,
  setIcon,
  terrainStage,
  toolbar
} from './scene-kit';
import type { Strings } from './strings';
import { HALF, place, Terrain } from './terrain';

const BATCH = 10;
const MAX_QUERIES = 150;
const GRID = 40;
const SCALE = 0.72;
const REACH = 0.12;
/** Bolas que forman la estela de cada pregunta. */
const TAIL = 9;
const INK = new THREE.Color(COLORS.ink);

/** El modelo original: unas fronteras irregulares que el atacante no conoce. */
const original = (x: number, y: number) =>
  Math.tanh(4 * (Math.sin(3.6 * x + 0.5) * Math.cos(3.2 * y - 0.4) + 0.35 * y));

/** Extracción: la copia aprende de las respuestas del modelo original. */
export function extractionWidget(
  root: HTMLElement,
  label: string,
  strings: Strings
): () => void {
  const t = strings.extraction;
  const bar = toolbar(root);

  // En móvil el original va detrás y la copia delante, para que se vean grandes.
  const stacked = root.clientWidth < 520;
  const offset = stacked
    ? new THREE.Vector3(0, 0, HALF * SCALE + 0.2)
    : new THREE.Vector3(HALF * SCALE + 0.12, 0, 0);
  const stage = terrainStage(
    root,
    label,
    2 * HALF * SCALE + 2 * offset.x + (stacked ? 0.9 : 0),
    stacked ? 400 : 300
  );
  stage.world.rotation.y = 0;
  const colors: [number, number] = [COLORS.blue, COLORS.accent];
  const blank = () => ({ height: 0, a: 1, b: 0, ink: 0 });
  const source = new Terrain({ colors, boundary: true }, (x, y) =>
    answerPoint(original(x, y))
  );
  const copy = new Terrain({ colors, boundary: true }, blank);
  for (const [which, name, terrain] of [
    [-1, t.original, source],
    [1, t.copy, copy]
  ] as const) {
    const group = new THREE.Group();
    group.scale.setScalar(SCALE);
    group.position.copy(offset).multiplyScalar(which);
    group.add(terrain.mesh);
    stage.world.add(group);
    stage.tag(
      name,
      group,
      stacked ? place(0.72, 0.6, 0.4) : place(0, 0.8, 0.4)
    );
  }
  riseWhenSeen(stage, [source]);

  /** Punto de la escena sobre el original (-1) o sobre la copia (1). */
  const over = (which: number, p: Example, h: number) =>
    place(p.x, p.y, h).multiplyScalar(SCALE).addScaledVector(offset, which);

  const comets = new Beads(BATCH * TAIL, 0.036);
  stage.world.add(comets.mesh);
  const out = readout(root);
  let random = seeded(3);
  let known: Example[] = [];
  let batch: Example[] = [];
  let progress = 1;
  let seconds = 0;
  let playing = false;
  let phase = 0;

  const report = () => {
    let same = 0;
    if (known.length) {
      const guess = learn(known, REACH);
      for (let i = 0; i < GRID * GRID; i++) {
        const x = -1 + (2 * ((i % GRID) + 0.5)) / GRID;
        const y = -1 + (2 * (Math.floor(i / GRID) + 0.5)) / GRID;
        if (guess(x, y) * original(x, y) > 0) same++;
      }
    }
    out.values(
      `${t.queries}: ${known.length}`,
      `${t.agreement}: ${known.length ? percent(same / GRID ** 2) : '?'}`
    );
    out.note(
      known.length === 0
        ? t.start
        : known.length >= MAX_QUERIES
          ? t.done
          : t.learning
    );
  };

  const hideComets = () => {
    for (let i = 0; i < BATCH * TAIL; i++) comets.hide(i);
  };

  /** Ida (0 a 1): la pregunta, sin color. Vuelta (1 a 2): la respuesta. */
  const flight = (p: Example, s: number): [THREE.Vector3, boolean] => {
    const back = s > 1;
    const k = back ? s - 1 : s;
    const smooth = k * k * (3 - 2 * k);
    const h = 0.45 * Math.min(1, Math.abs(p.label)) + 0.05;
    const at = over(back ? -1 : 1, p, back ? h : 0.05).lerp(
      over(back ? 1 : -1, p, h),
      smooth
    );
    at.y += 0.75 * Math.sin(Math.PI * smooth);
    return [at, back];
  };

  const showComets = () => {
    for (const [i, p] of batch.entries()) {
      const lag = 0.25 * (i / BATCH);
      for (let j = 0; j < TAIL; j++) {
        const s = progress * 2.45 - lag - j * 0.022;
        const slot = i * TAIL + j;
        if (s <= 0 || s >= 2) {
          comets.hide(slot);
          continue;
        }
        const [at, back] = flight(p, s);
        comets.set(slot, at, 1 - j / TAIL);
        comets.color(slot, back ? (p.label < 0 ? BLUE : BROWN) : INK);
      }
    }
  };

  const ask = () => {
    if (progress < 1 || known.length >= MAX_QUERIES) return;
    batch = Array.from({ length: BATCH }, () => {
      const x = random() * 1.8 - 0.9;
      const y = random() * 1.8 - 0.9;
      return { x, y, label: original(x, y) };
    });
    progress = 0;
    phase = 0;
    seconds = duration(1.9);
    stage.invalidate();
  };

  const setPlaying = (value: boolean) => {
    playing = value;
    setIcon(
      playButton,
      value ? 'pause' : 'play',
      value ? strings.pause : strings.play
    );
  };

  const reset = () => {
    setPlaying(false);
    random = seeded(3);
    known = [];
    progress = 1;
    hideComets();
    copy.change(blank, duration(0.8), [0, 0]);
    report();
    stage.invalidate();
  };

  const playButton = iconButton(
    'play',
    strings.play,
    () => {
      if (known.length >= MAX_QUERIES) reset();
      setPlaying(!playing);
    },
    'q-btn q-btn--action'
  );
  bar.append(
    playButton,
    button(t.ask, () => ask(), 'q-btn q-btn--action'),
    iconButton('reset', strings.reset, () => reset())
  );
  hideComets();
  report();

  stage.fallback = (ctx) => {
    const { width, height } = ctx.canvas;
    ctx.clearRect(0, 0, width, height);
    const size = 0.92 * (stacked ? height / 2 : Math.min(height, width / 2));
    for (const [i, terrain] of [source, copy].entries()) {
      terrain.drawFlat(
        ctx,
        stacked ? (width - size) / 2 : width / 2 + (i - 1) * size * 1.04,
        stacked
          ? (height / 2 - size) / 2 + (i * height) / 2
          : (height - size) / 2,
        size
      );
    }
  };

  stage.onFrame((dt) => {
    const moving = [source, copy].map((terrain) => terrain.update(dt));
    if (progress >= 1 && playing) {
      if (known.length < MAX_QUERIES) ask();
      else setPlaying(false);
    }
    if (progress >= 1) return moving.includes(true);
    progress = seconds ? Math.min(1, progress + dt / seconds) : 1;
    showComets();
    // El original se estremece donde le preguntan y la copia, donde aprende.
    if (seconds && phase === 0 && progress > 0.45) {
      phase = 1;
      for (const p of batch) source.ripple(p.x, p.y, 0.05);
    }
    if (progress >= 1) {
      known = [...known, ...batch];
      const guess = learn(known, REACH);
      if (seconds) for (const p of batch) copy.ripple(p.x, p.y, 0.05);
      copy.change((x, y) => answerPoint(guess(x, y)), duration(0.9), [
        batch[0].x,
        batch[0].y
      ]);
      report();
    }
    return true;
  });
  return () => stage.dispose();
}
