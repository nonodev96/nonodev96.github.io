import * as THREE from 'three';

import {
  type C,
  cAbs2,
  cAdd,
  cArg,
  cConj,
  cExp,
  cMul,
  cx,
  formatC,
  GATES_1Q,
  type Gate1Name
} from './quantum-math';
import type { Strings } from './strings';
import {
  Arrow3D,
  blochSphere,
  blochToScene,
  button,
  COLORS,
  ease,
  el,
  reduceMotion,
  Stage
} from './three-kit';

export interface BlochConfig {
  type: 'bloch';
  title?: string;
  caption?: string;
  /** Estado inicial: "0", "1", "+", "-", "+i", "-i" o [[re, im], [re, im]]. */
  state?: string | [[number, number], [number, number]];
  /** Puertas disponibles. Por defecto X, Y, Z, H, S y T. */
  gates?: Gate1Name[];
  /** Muestra los botones de medir. */
  measure?: boolean;
  /** Muestra el botón de evolución libre (precesión alrededor de z). */
  evolve?: boolean;
}

type Qubit = [C, C];

const S2 = Math.SQRT1_2;
const NAMED: Record<string, Qubit> = {
  '0': [cx(1), cx(0)],
  '1': [cx(0), cx(1)],
  '+': [cx(S2), cx(S2)],
  '-': [cx(S2), cx(-S2)],
  '+i': [cx(S2), cx(0, S2)],
  '-i': [cx(S2), cx(0, -S2)]
};

/** Eje (en coordenadas de Bloch) y ángulo de la rotación de cada puerta. */
const ROTATION: Record<Gate1Name, [number, number, number, number]> = {
  I: [0, 0, 1, 0],
  X: [1, 0, 0, Math.PI],
  Y: [0, 1, 0, Math.PI],
  Z: [0, 0, 1, Math.PI],
  H: [S2, 0, S2, Math.PI],
  S: [0, 0, 1, Math.PI / 2],
  T: [0, 0, 1, Math.PI / 4]
};

const toBloch = ([a, b]: Qubit) => {
  const ab = cMul(cConj(a), b);
  return new THREE.Vector3(2 * ab[0], 2 * ab[1], cAbs2(a) - cAbs2(b));
};

/** Quita la fase global para que α sea real y no negativa. */
const normalizePhase = ([a, b]: Qubit): Qubit => {
  if (cAbs2(a) < 1e-12) return [cx(0), cx(Math.sqrt(cAbs2(b)))];
  const p = cExp(-cArg(a));
  return [cMul(a, p), cMul(b, p)];
};

const applyGate = (g: Gate1Name, [a, b]: Qubit): Qubit => {
  const m = GATES_1Q[g];
  return normalizePhase([
    cAdd(cMul(m[0][0], a), cMul(m[0][1], b)),
    cAdd(cMul(m[1][0], a), cMul(m[1][1], b))
  ]);
};

interface Anim {
  from: THREE.Vector3;
  axis: THREE.Vector3 | null;
  angle: number;
  to: THREE.Vector3;
  t: number;
  duration: number;
  done: () => void;
}

export function blochWidget(
  root: HTMLElement,
  config: BlochConfig,
  t: Strings
): () => void {
  const initial = normalizePhase(
    typeof config.state === 'string' || !config.state
      ? (NAMED[config.state ?? '0'] ?? NAMED['0'])
      : [cx(...config.state[0]), cx(...config.state[1])]
  );
  let qubit: Qubit = initial;
  /** Estado preparado: el que se mide con «×100» (no cambia al medir). */
  let prepared: Qubit = initial;
  let counts = [0, 0];
  let evolving = false;
  const queue: (() => Anim)[] = [];
  let anim: Anim | null = null;

  const controls = el('div', 'q-controls');
  root.appendChild(controls);

  const stage = new Stage(root, {
    camera: 'perspective',
    height: (w) => Math.min(400, Math.max(300, w * 0.75)),
    label: config.title ?? t.blochLabel,
    draggable: true
  });
  stage.camera.position.set(2.4, 1.7, 4.6);
  stage.camera.lookAt(0, 0, 0);
  stage.world.add(blochSphere());

  const arrow = new Arrow3D(COLORS.accentDark, 0.03);
  stage.world.add(arrow);
  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 20, 16),
    new THREE.MeshStandardMaterial({ color: COLORS.accent })
  );
  stage.world.add(tip);

  // Rastro del extremo del vector: muestra la trayectoria de las rotaciones.
  const MAX_TRAIL = 600;
  const trailPos = new Float32Array(MAX_TRAIL * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setDrawRange(0, 0);
  const trail = new THREE.Line(
    trailGeo,
    new THREE.LineBasicMaterial({ color: COLORS.accent })
  );
  stage.world.add(trail);
  let trailCount = 0;
  const pushTrail = (v: THREE.Vector3) => {
    if (trailCount === MAX_TRAIL) {
      trailPos.copyWithin(0, 3);
      trailCount--;
    }
    trailPos.set([v.x, v.y, v.z], trailCount * 3);
    trailCount++;
    trailGeo.setDrawRange(0, trailCount);
    trailGeo.attributes['position'].needsUpdate = true;
  };
  const clearTrail = () => {
    trailCount = 0;
    trailGeo.setDrawRange(0, 0);
  };

  let shown = toBloch(qubit);
  const draw = (b: THREE.Vector3) => {
    shown = b.clone();
    const v = blochToScene(b.x, b.y, b.z);
    arrow.set(v, v.length());
    tip.position.copy(v);
    stage.invalidate();
  };
  draw(shown);

  // Lecturas: amplitudes, probabilidades y ángulos.
  const readout = el('div', 'q-readout');
  readout.setAttribute('aria-live', 'polite');
  const hist = el('div', 'q-hist');
  root.append(readout);
  if (config.measure) root.append(hist);

  const update = () => {
    const [a, b] = qubit;
    const p0 = cAbs2(a);
    const theta = 2 * Math.acos(Math.min(1, Math.sqrt(p0)));
    const phi =
      cAbs2(b) < 1e-9 || p0 < 1e-9
        ? 0
        : (((cArg(b) - cArg(a)) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const deg = (r: number) => `${((r * 180) / Math.PI).toFixed(1)}°`;
    readout.innerHTML = '';
    readout.append(
      el(
        'span',
        '',
        `|ψ⟩ = ${formatC(a)}|0⟩ ${
          formatC(b).startsWith('−') ? '−' : '+'
        } ${formatC(b).replace(/^−/, '')}|1⟩`
      ),
      el('span', '', `P(0) = ${(p0 * 100).toFixed(1)} %`),
      el('span', '', `P(1) = ${((1 - p0) * 100).toFixed(1)} %`),
      el('span', '', `θ = ${deg(theta)}, φ = ${deg(phi)}`)
    );
    if (config.measure) {
      const total = counts[0] + counts[1];
      hist.innerHTML = '';
      for (const k of [0, 1]) {
        const row = el('div', 'q-bar');
        row.append(el('span', 'q-bar__label', `|${k}⟩`));
        const track = el('span', 'q-bar__track');
        const fill = el('span', 'q-bar__fill');
        fill.style.width = `${total ? (counts[k] / total) * 100 : 0}%`;
        track.append(fill);
        row.append(
          track,
          el(
            'span',
            'q-bar__value',
            total
              ? `${counts[k]} (${((counts[k] / total) * 100).toFixed(0)} %)`
              : '0'
          )
        );
        hist.append(row);
      }
      hist.setAttribute('aria-label', `${t.measurements}: ${total}`);
    }
  };
  update();

  const startNext = () => {
    if (anim || queue.length === 0) return;
    anim = queue.shift()?.() ?? null;
    if (anim && anim.duration === 0) finish();
  };
  const finish = () => {
    if (!anim) return;
    const a = anim;
    anim = null;
    draw(a.to);
    pushTrail(blochToScene(a.to.x, a.to.y, a.to.z));
    a.done();
    update();
    startNext();
  };
  const duration = () => (reduceMotion() ? 0 : 0.9);

  const gate = (g: Gate1Name) => {
    queue.push(() => {
      const [x, y, z, angle] = ROTATION[g];
      const next = applyGate(g, qubit);
      return {
        from: shown.clone(),
        axis: new THREE.Vector3(x, y, z).normalize(),
        angle,
        to: toBloch(next),
        t: 0,
        duration: duration(),
        done: () => {
          qubit = next;
          prepared = next;
        }
      };
    });
    if (queue.length > 4) queue.splice(0, queue.length - 4);
    startNext();
  };

  const measure = () => {
    queue.push(() => {
      const outcome = Math.random() < cAbs2(qubit[0]) ? 0 : 1;
      const next = NAMED[String(outcome)];
      return {
        from: shown.clone(),
        axis: null,
        angle: 0,
        to: toBloch(next),
        t: 0,
        duration: reduceMotion() ? 0 : 0.6,
        done: () => {
          qubit = next;
          counts[outcome]++;
          readout.dataset['last'] = String(outcome);
        }
      };
    });
    startNext();
  };

  const measureMany = () => {
    const p0 = cAbs2(prepared[0]);
    for (let i = 0; i < 100; i++) counts[Math.random() < p0 ? 0 : 1]++;
    update();
  };

  const reset = () => {
    queue.length = 0;
    anim = null;
    qubit = initial;
    prepared = initial;
    counts = [0, 0];
    clearTrail();
    draw(toBloch(qubit));
    update();
  };

  for (const g of config.gates ?? (['X', 'Y', 'Z', 'H', 'S', 'T'] as const)) {
    const b = button(g, () => gate(g), 'q-btn q-btn--gate');
    b.setAttribute('aria-label', `${t.applyGate} ${g}`);
    controls.append(b);
  }
  if (config.measure) {
    controls.append(
      button(t.measure, measure, 'q-btn q-btn--action'),
      button(t.measure100, measureMany, 'q-btn q-btn--action')
    );
  }
  if (config.evolve) {
    const evo = button(
      t.evolve,
      () => {
        evolving = !evolving;
        evo.textContent = evolving ? t.pause : t.evolve;
        evo.setAttribute('aria-pressed', String(evolving));
        if (!evolving) update();
      },
      'q-btn q-btn--action'
    );
    evo.setAttribute('aria-pressed', 'false');
    controls.append(evo);
  }
  controls.append(button(t.reset, reset, 'q-btn q-btn--ghost'));

  let sinceUpdate = 0;
  stage.onFrame((dt) => {
    if (anim) {
      anim.t = anim.duration ? Math.min(1, anim.t + dt / anim.duration) : 1;
      const k = ease(anim.t);
      let v: THREE.Vector3;
      if (anim.axis) {
        v = anim.from.clone().applyAxisAngle(anim.axis, anim.angle * k);
      } else {
        // Medición: el vector salta (con un arco corto) hacia un polo.
        v = anim.from.clone().lerp(anim.to, k);
        if (v.lengthSq() > 1e-6) v.normalize();
      }
      draw(v);
      pushTrail(blochToScene(v.x, v.y, v.z));
      if (anim.t >= 1) finish();
      return true;
    }
    if (evolving && !reduceMotion()) {
      // Evolución libre con H = ω Z / 2: la fase relativa gira a ω rad/s.
      const w = 1.2 * dt;
      qubit = [qubit[0], cMul(qubit[1], cExp(w))];
      prepared = qubit;
      const b = toBloch(qubit);
      draw(b);
      pushTrail(blochToScene(b.x, b.y, b.z));
      sinceUpdate += dt;
      if (sinceUpdate > 0.25) {
        sinceUpdate = 0;
        update();
      }
      return true;
    }
    return false;
  });

  return () => stage.dispose();
}
