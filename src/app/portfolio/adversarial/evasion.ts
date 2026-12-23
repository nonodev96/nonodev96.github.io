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
  terrainStage,
  toolbar
} from './scene-kit';
import type { Strings } from './strings';
import { Terrain, place } from './terrain';

/** Centro de cada clase en el espacio de entradas. */
const CENTRES = [
  [-0.5, -0.35],
  [0.55, -0.4],
  [0.0, 0.65]
];
const START: [number, number] = [-0.24, -0.3];
const BUDGETS = { small: 0.15, large: 0.8 };
const STEP = 0.01;
/** Seguridad con la que el ataque se da por satisfecho. */
const ENOUGH = 0.6;
const RADIUS = 0.07;

const confidences = (x: number, y: number): number[] => {
  const scores = CENTRES.map(([cx, cy]) =>
    Math.exp(-5 * ((x - cx) ** 2 + (y - cy) ** 2))
  );
  const total = scores.reduce((a, b) => a + b, 1e-12);
  return scores.map((s) => s / total);
};
const best = (p: number[]) => p.indexOf(Math.max(...p));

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
  const bar = toolbar(root);
  let budget: keyof typeof BUDGETS = 'large';
  choices(
    bar,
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

  const stage = terrainStage(root, label);
  const terrain = new Terrain(
    { colors: [COLORS.blue, COLORS.accent, COLORS.green], boundary: true },
    (x, y) => {
      const p = confidences(x, y);
      const top = Math.max(...p);
      const second = 1 - top - Math.min(...p);
      return {
        height: 1.05 * (top - 1 / 3),
        a: p[0],
        b: p[1],
        ink: 0.4 + 0.6 * (top - second)
      };
    }
  );
  for (const [i, [x, y]] of CENTRES.entries()) {
    stage.tag(t.classes[i], stage.world, place(x, y, terrain.heightAt(x, y)));
  }

  const input = ball(RADIUS, COLORS.ink);
  const trail = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({ color: COLORS.red })
  );
  stage.world.add(input, trail);

  const out = readout(root);
  let path: [number, number][] = [START];
  let progress = 1;
  let seconds = 0;
  let manual = false;

  const lift = (x: number, y: number, by: number) =>
    place(x, y, terrain.heightAt(x, y) + by);

  const show = () => {
    const along = progress * (path.length - 1);
    const i = Math.min(path.length - 1, Math.floor(along));
    const [ax, ay] = path[i];
    const [bx, by] = path[Math.min(path.length - 1, i + 1)];
    const x = ax + (bx - ax) * (along - i);
    const y = ay + (by - ay) * (along - i);
    input.position.copy(lift(x, y, RADIUS));
    terrain.shadow(x, y, 0);
    trail.geometry.setDrawRange(
      0,
      Math.floor(progress * TRAIL) * SIDES * 6
    );
    const p = confidences(x, y);
    const winner = best(p);
    out.values(
      `${t.prediction}: ${t.classes[winner]} (${percent(p[winner])})`,
      `${t.change}: ${Math.hypot(x - START[0], y - START[1]).toFixed(2)} / ${BUDGETS[budget].toFixed(2)}`
    );
  };

  /** Recorre un camino, dejando un rastro rojo. */
  const TRAIL = 80;
  const SIDES = 6;
  const travel = (points: [number, number][], byHand: boolean) => {
    path = points;
    manual = byHand;
    progress = 0;
    seconds = duration(byHand ? 0.8 : 2);
    trail.geometry.dispose();
    trail.geometry =
      points.length > 1
        ? new THREE.TubeGeometry(
            new THREE.CatmullRomCurve3(
              points.map(([x, y]) => lift(x, y, 0.012))
            ),
            TRAIL,
            0.011,
            SIDES
          )
        : new THREE.BufferGeometry();
    show();
    stage.invalidate();
  };

  const reset = () => {
    terrain.reach(START[0], START[1], BUDGETS[budget]);
    travel([START], false);
    progress = 1;
    show();
    out.note(t.start);
  };

  const finish = () => {
    const [x, y] = path[path.length - 1];
    const winner = best(confidences(x, y));
    terrain.ripple(x, y, winner === 0 ? 0.03 : 0.08);
    out.note(
      winner !== 0 ? t.success(t.classes[winner]) : manual ? t.still : t.failure
    );
  };

  bar.append(
    button(
      t.untargeted,
      () => travel(attackPath(null, BUDGETS[budget]), false),
      'q-btn q-btn--action'
    ),
    button(
      t.targeted,
      () => travel(attackPath(2, BUDGETS[budget]), false),
      'q-btn q-btn--action'
    ),
    iconButton('reset', strings.reset, () => reset())
  );

  exploreTerrain(stage, terrain, {
    describe: (x, y) => {
      const p = confidences(x, y);
      const winner = best(p);
      return `${t.classes[winner]} ${percent(p[winner])}`;
    },
    // Mover la foto a mano, sin salirse del límite.
    onPick: (x, y) => {
      const d = Math.hypot(x - START[0], y - START[1]);
      const k = Math.min(1, BUDGETS[budget] / Math.max(d, 1e-6));
      travel(
        Array.from({ length: 24 }, (_, i) => {
          const s = (k * i) / 23;
          return [
            START[0] + (x - START[0]) * s,
            START[1] + (y - START[1]) * s
          ];
        }),
        true
      );
    },
    dots: () => {
      const i = Math.round(progress * (path.length - 1));
      return [{ x: path[i][0], y: path[i][1], color: COLORS.ink }];
    }
  });
  reset();

  stage.onFrame((dt) => {
    if (progress >= 1) {
      // La bola acompaña al relieve mientras se levanta.
      if (!terrain.settled) show();
      return false;
    }
    progress = seconds ? Math.min(1, progress + dt / seconds) : 1;
    show();
    if (progress >= 1) finish();
    return true;
  });
  return () => stage.dispose();
}
