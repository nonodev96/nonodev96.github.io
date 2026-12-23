import * as THREE from 'three';

import { COLORS, button, el, labelSprite } from '../quantum/three-kit';
import {
  ball,
  choices,
  duration,
  percent,
  place,
  readout,
  terrainStage,
  Terrain
} from './scene-kit';
import type { Strings } from './strings';

/** Centro de cada clase en el espacio de entradas. */
const CENTRES = [
  [-0.5, -0.35],
  [0.55, -0.4],
  [0.0, 0.65]
];
const CLASS_COLORS = [COLORS.blue, COLORS.accent, COLORS.green].map(
  (c) => new THREE.Color(c)
);
const START: [number, number] = [-0.24, -0.3];
const BUDGETS = { small: 0.15, large: 0.8 };
const STEP = 0.01;
/** Seguridad con la que el ataque se da por satisfecho. */
const ENOUGH = 0.6;
const RADIUS = 0.075;

const confidences = (x: number, y: number): number[] => {
  const scores = CENTRES.map(([cx, cy]) =>
    Math.exp(-5 * ((x - cx) ** 2 + (y - cy) ** 2))
  );
  const total = scores.reduce((a, b) => a + b, 1e-12);
  return scores.map((s) => s / total);
};
const best = (p: number[]) => p.indexOf(Math.max(...p));
const height = (x: number, y: number) =>
  1.05 * (Math.max(...confidences(x, y)) - 1 / 3);

/** Camino del ataque: pasos pequeños hacia donde más cambia la respuesta. */
function attackPath(target: number | null, budget: number): [number, number][] {
  const goal = (x: number, y: number) => {
    const p = confidences(x, y);
    return target === null ? -p[0] : p[target];
  };
  const path: [number, number][] = [START];
  let [x, y] = START;
  for (let i = 0; i < 400; i++) {
    const p = confidences(x, y);
    const winner = best(p);
    const reached = target === null ? winner !== 0 : winner === target;
    if (reached && p[winner] >= ENOUGH) break;
    const d = 1e-4;
    const gx = goal(x + d, y) - goal(x - d, y);
    const gy = goal(x, y + d) - goal(x, y - d);
    const norm = Math.hypot(gx, gy) || 1;
    const nx = x + (gx / norm) * STEP;
    const ny = y + (gy / norm) * STEP;
    if (Math.hypot(nx - START[0], ny - START[1]) > budget) break;
    x = nx;
    y = ny;
    path.push([x, y]);
  }
  return path;
}

/** Evasión: la entrada se mueve lo justo para cruzar la frontera entre clases. */
export function evasionWidget(
  root: HTMLElement,
  label: string,
  strings: Strings
): () => void {
  const t = strings.evasion;
  let budget: keyof typeof BUDGETS = 'large';
  choices(
    root,
    t.budget,
    [
      ['small', t.small],
      ['large', t.large]
    ],
    budget,
    (key) => {
      budget = key;
      reset();
    }
  );
  const controls = el('div', 'q-controls');
  root.append(controls);

  const stage = terrainStage(root, label);
  const terrain = new Terrain((x, y) => {
    const p = confidences(x, y);
    const color = new THREE.Color(0, 0, 0);
    p.forEach((v, i) => color.add(CLASS_COLORS[i].clone().multiplyScalar(v)));
    return { height: height(x, y), color };
  });
  stage.world.add(terrain.mesh);
  CENTRES.forEach(([x, y], i) => {
    const name = labelSprite(t.classes[i], 0.3);
    name.position.copy(place(x, y, height(x, y) + 0.42));
    stage.world.add(name);
  });

  const input = ball(RADIUS, COLORS.ink);
  const trail = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: COLORS.red })
  );
  const ring = new THREE.LineLoop(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: COLORS.ink })
  );
  stage.world.add(input, trail, ring);

  const out = readout(root);
  let path: [number, number][] = [START];
  let progress = 0;
  let seconds = 0;
  let running = false;

  const show = () => {
    const at = Math.min(
      path.length - 1,
      Math.round(progress * (path.length - 1))
    );
    const [x, y] = path[at];
    input.position.copy(place(x, y, height(x, y) + RADIUS));
    trail.geometry.dispose();
    trail.geometry = new THREE.BufferGeometry().setFromPoints(
      path.slice(0, at + 1).map(([a, b]) => place(a, b, height(a, b) + 0.03))
    );
    const p = confidences(x, y);
    const winner = best(p);
    out.values(
      `${t.prediction}: ${t.classes[winner]} (${percent(p[winner])})`,
      `${t.change}: ${Math.hypot(x - START[0], y - START[1]).toFixed(2)} / ${BUDGETS[budget]}`
    );
    stage.invalidate();
  };

  const reset = () => {
    running = false;
    path = [START];
    progress = 0;
    ring.geometry.dispose();
    ring.geometry = new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 96 }, (_, i) => {
        const a = (i / 96) * 2 * Math.PI;
        const clamp = (v: number) => Math.max(-1, Math.min(1, v));
        const x = clamp(START[0] + BUDGETS[budget] * Math.cos(a));
        const y = clamp(START[1] + BUDGETS[budget] * Math.sin(a));
        return place(x, y, height(x, y) + 0.02);
      })
    );
    show();
    out.note(t.start);
  };

  const attack = (target: number | null) => {
    path = attackPath(target, BUDGETS[budget]);
    progress = 0;
    seconds = duration(2.2);
    running = true;
  };

  controls.append(
    button(t.untargeted, () => attack(null), 'q-btn q-btn--action'),
    button(t.targeted, () => attack(2), 'q-btn q-btn--action'),
    button(strings.reset, () => reset(), 'q-btn q-btn--ghost')
  );
  reset();

  stage.onFrame((dt) => {
    if (!running) return false;
    progress = seconds ? Math.min(1, progress + dt / seconds) : 1;
    show();
    if (progress >= 1) {
      running = false;
      const [x, y] = path[path.length - 1];
      const winner = best(confidences(x, y));
      out.note(winner === 0 ? t.failure : t.success(t.classes[winner]));
    }
    return true;
  });
  return () => stage.dispose();
}
