import * as THREE from 'three';

import { COLORS, button, el, labelSprite } from '../quantum/three-kit';
import {
  BLUE,
  BROWN,
  BLANK,
  type Example,
  HALF,
  Terrain,
  answerPoint,
  ball,
  duration,
  learn,
  percent,
  place,
  readout,
  seeded,
  terrainStage
} from './scene-kit';
import type { Strings } from './strings';

const BATCH = 10;
const MAX_QUERIES = 150;
const GRID = 40;
const SCALE = 0.72;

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
  const controls = el('div', 'q-controls');
  root.append(controls);

  // En móvil el original va detrás y la copia delante, para que se vean grandes.
  const stacked = root.clientWidth < 520;
  const offset = stacked
    ? new THREE.Vector3(0, 0, HALF * SCALE + 0.35)
    : new THREE.Vector3(HALF * SCALE + 0.18, 0, 0);
  const stage = terrainStage(
    root,
    label,
    2 * HALF * SCALE + 2 * offset.x + (stacked ? 0.8 : 0)
  );
  stage.world.rotation.y = 0;
  const side = (which: number, name: string, terrain: Terrain) => {
    const group = new THREE.Group();
    group.scale.setScalar(SCALE);
    group.position.copy(offset).multiplyScalar(which);
    const text = labelSprite(name, 0.36);
    text.position.copy(place(0, 1, 0.75));
    group.add(terrain.mesh, text);
    stage.world.add(group);
  };
  const copyTerrain = new Terrain(() => ({ height: 0, color: BLANK }));
  side(
    -1,
    t.original,
    new Terrain((x, y) => answerPoint(original(x, y)))
  );
  side(1, t.copy, copyTerrain);

  /** Punto de la escena sobre el original (-1) o sobre la copia (1). */
  const over = (which: number, p: Example, h: number) =>
    place(p.x, p.y, h)
      .multiplyScalar(SCALE)
      .addScaledVector(offset, which);

  const flying = Array.from({ length: BATCH }, () => {
    const dot = ball(0.05, COLORS.ink);
    dot.visible = false;
    stage.world.add(dot);
    return dot;
  });
  const out = readout(root);
  let random = seeded(3);
  let known: Example[] = [];
  let batch: Example[] = [];
  let progress = 1;
  let seconds = 0;
  let playing = false;

  const report = () => {
    let same = 0;
    if (known.length) {
      const copy = learn(known, 0.12);
      for (let i = 0; i < GRID * GRID; i++) {
        const x = -1 + (2 * ((i % GRID) + 0.5)) / GRID;
        const y = -1 + (2 * (Math.floor(i / GRID) + 0.5)) / GRID;
        if (copy(x, y) * original(x, y) > 0) same++;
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

  const ask = () => {
    if (progress < 1 || known.length >= MAX_QUERIES) return;
    batch = Array.from({ length: BATCH }, () => {
      const x = random() * 2 - 1;
      const y = random() * 2 - 1;
      return { x, y, label: original(x, y) };
    });
    const copy = learn([...known, ...batch], 0.12);
    copyTerrain.target((x, y) => answerPoint(copy(x, y)));
    progress = 0;
    seconds = duration(1.6);
  };

  const setPlaying = (value: boolean) => {
    playing = value;
    playButton.textContent = value ? strings.pause : strings.play;
  };

  const reset = () => {
    setPlaying(false);
    random = seeded(3);
    known = [];
    progress = 1;
    for (const dot of flying) dot.visible = false;
    copyTerrain.target(() => ({ height: 0, color: BLANK }));
    copyTerrain.morph(1);
    report();
    stage.invalidate();
  };

  const playButton = button(
    strings.play,
    () => {
      if (known.length >= MAX_QUERIES) reset();
      setPlaying(!playing);
    },
    'q-btn q-btn--action'
  );
  controls.append(
    playButton,
    button(t.ask, () => ask(), 'q-btn q-btn--action'),
    button(strings.reset, () => reset(), 'q-btn q-btn--ghost')
  );
  reset();

  stage.onFrame((dt) => {
    if (progress >= 1) {
      if (!playing) return false;
      if (known.length >= MAX_QUERIES) {
        setPlaying(false);
        return false;
      }
      ask();
    }
    progress = seconds ? Math.min(1, progress + dt / seconds) : 1;
    // Ida: la pregunta, sin color. Vuelta: la respuesta, con el suyo.
    const back = progress > 0.5;
    const k = back ? (progress - 0.5) * 2 : progress * 2;
    flying.forEach((dot, i) => {
      const p = batch[i];
      dot.visible = progress < 1;
      dot.position.lerpVectors(
        over(back ? -1 : 1, p, 0.5),
        over(back ? 1 : -1, p, 0.5),
        k
      );
      dot.position.y += 0.8 * Math.sin(Math.PI * k);
      dot.material.color.set(COLORS.ink);
      if (back) dot.material.color.copy(p.label < 0 ? BLUE : BROWN);
    });
    copyTerrain.morph(Math.max(0, (progress - 0.75) / 0.25));
    if (progress >= 1) {
      known = [...known, ...batch];
      report();
    }
    return true;
  });
  return () => stage.dispose();
}
