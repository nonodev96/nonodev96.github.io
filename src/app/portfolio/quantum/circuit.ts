import * as THREE from 'three';

import {
  type Op,
  type State,
  type Step,
  applyStep,
  cAbs2,
  cArg,
  formatC,
  fromBits,
  ket
} from './quantum-math';
import type { Strings } from './strings';
import {
  COLORS,
  Stage,
  button,
  el,
  labelPlane,
  phaseHue,
  reduceMotion
} from './three-kit';

export interface CircuitVariant {
  label: string;
  /** Bits del estado inicial, p. ej. "01". */
  init?: string;
  steps: Step[];
}

export interface CircuitConfig {
  type: 'circuit';
  title?: string;
  caption?: string;
  qubits: number;
  init?: string;
  steps?: Step[];
  /** Varios circuitos para elegir (p. ej. las cuatro funciones de Deutsch). */
  variants?: CircuitVariant[];
}

const COL = 1.3;
const LEFT = 1.7;
const BOX = 0.62;

const fill = (color: number, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity });

/** Material oscuro (puntos, líneas, ⊕) que destella al pasar el pulso. */
const ink = () => {
  const m = fill(COLORS.ink);
  m.userData['ink'] = true;
  return m;
};

function opLabel(op: Op): string {
  switch (op.g) {
    case 'ORACLE':
      return op.label ?? 'O';
    case 'DIFF':
      return op.label ?? 'D';
    default:
      return op.g;
  }
}

/** Dibuja una columna del circuito y devuelve los materiales que destellan. */
function drawStep(
  step: Step,
  x: number,
  wireY: (q: number) => number,
  n: number
): { group: THREE.Group; flash: THREE.MeshBasicMaterial[] } {
  const group = new THREE.Group();
  const flash: THREE.MeshBasicMaterial[] = [];

  const box = (cy: number, h: number, text: string) => {
    const bg = fill(COLORS.cream);
    flash.push(bg);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(BOX, h), bg);
    plane.position.set(x, cy, 0.1);
    const border = new THREE.LineSegments(
      new THREE.EdgesGeometry(plane.geometry),
      new THREE.LineBasicMaterial({ color: COLORS.ink })
    );
    border.position.copy(plane.position);
    const label = labelPlane(text, Math.min(0.36, BOX * 0.6));
    label.position.set(x, cy, 0.2);
    group.add(plane, border, label);
  };
  const dot = (q: number) => {
    const m = ink();
    flash.push(m);
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.09, 24), m);
    d.position.set(x, wireY(q), 0.2);
    group.add(d);
  };
  const vline = (q1: number, q2: number) => {
    const m = ink();
    flash.push(m);
    const top = Math.max(wireY(q1), wireY(q2));
    const bottom = Math.min(wireY(q1), wireY(q2));
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.03, top - bottom), m);
    l.position.set(x, (top + bottom) / 2, 0.05);
    group.add(l);
  };
  const target = (q: number) => {
    const m = ink();
    flash.push(m);
    const bg = new THREE.Mesh(
      new THREE.CircleGeometry(0.2, 32),
      fill(COLORS.cream)
    );
    bg.position.set(x, wireY(q), 0.1);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.21, 40), m);
    ring.position.set(x, wireY(q), 0.2);
    const h = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.03), m);
    h.position.set(x, wireY(q), 0.2);
    const v = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.4), m);
    v.position.set(x, wireY(q), 0.2);
    group.add(bg, ring, h, v);
  };

  for (const op of step) {
    switch (op.g) {
      case 'CX':
        vline(op.c, op.t);
        dot(op.c);
        target(op.t);
        break;
      case 'CCX':
        vline(Math.min(...op.c, op.t), Math.max(...op.c, op.t));
        for (const c of op.c) dot(c);
        target(op.t);
        break;
      case 'CZ':
        vline(op.c, op.t);
        dot(op.c);
        dot(op.t);
        break;
      case 'ORACLE':
      case 'DIFF': {
        const top = wireY(0);
        const bottom = wireY(n - 1);
        box((top + bottom) / 2, top - bottom + BOX, opLabel(op));
        break;
      }
      default:
        box(wireY(op.t), BOX, op.g);
    }
  }
  return { group, flash };
}

export function circuitWidget(
  root: HTMLElement,
  config: CircuitConfig,
  t: Strings
): () => void {
  const n = config.qubits;
  const variants: CircuitVariant[] = config.variants ?? [
    { label: '', init: config.init, steps: config.steps ?? [] }
  ];
  let variant = variants[0];
  const initOf = (v: CircuitVariant) =>
    fromBits(v.init ?? config.init ?? '0'.repeat(n));

  const controls = el('div', 'q-controls');
  root.appendChild(controls);
  let picker: HTMLDivElement | null = null;
  if (variants.length > 1) {
    picker = el('div', 'q-variants');
    picker.setAttribute('role', 'radiogroup');
    picker.setAttribute('aria-label', t.variant);
    root.insertBefore(picker, controls);
  }

  const stage = new Stage(root, {
    camera: 'orthographic',
    height: (w) => {
      const cols = Math.max(...variants.map((v) => v.steps.length));
      const W = LEFT + cols * COL + 0.7;
      const H = n + 0.4;
      return Math.max(70 + 46 * n, Math.min(70 + 90 * n, (w * H) / W));
    },
    label: config.title ?? t.circuitLabel
  });
  const cam = stage.camera as THREE.OrthographicCamera;

  const gates = new THREE.Group();
  const wires = new THREE.Group();
  const pulses = new THREE.Group();
  stage.scene.add(wires, gates, pulses);

  const wireY = (q: number) => (n - 1) / 2 - q;
  const colX = (k: number) => LEFT + COL / 2 + k * COL;
  let cols = 0;
  let width = 1;
  let flashes: { mats: THREE.MeshBasicMaterial[]; t: number }[] = [];
  const glowMat = fill(COLORS.accent);
  const glowSoft = fill(COLORS.accent, 0.35);

  const fit = () => {
    const H = n + 0.5;
    const aspect = stage.width / stage.height;
    let vw = width;
    let vh = vw / aspect;
    if (vh < H) {
      vh = H;
      vw = vh * aspect;
    }
    cam.left = width / 2 - vw / 2;
    cam.right = width / 2 + vw / 2;
    cam.top = vh / 2;
    cam.bottom = -vh / 2;
    cam.updateProjectionMatrix();
    stage.invalidate();
  };

  const build = () => {
    for (const g of [gates, wires, pulses]) {
      for (const child of [...g.children]) g.remove(child);
    }
    cols = variant.steps.length;
    width = LEFT + cols * COL + 0.7;
    const init = variant.init ?? config.init ?? '0'.repeat(n);
    for (let q = 0; q < n; q++) {
      const w = new THREE.Mesh(
        new THREE.PlaneGeometry(width - 1.25, 0.025),
        fill(COLORS.muted)
      );
      w.position.set(1.25 + (width - 1.25) / 2, wireY(q), 0);
      const label = labelPlane(`q${q}  |${init[q]}⟩`, 0.32);
      const lw = (label.geometry as THREE.PlaneGeometry).parameters.width;
      label.position.set(0.1 + lw / 2, wireY(q), 0.1);
      wires.add(w, label);

      // El «pulso» de información que recorre cada cable.
      const p = new THREE.Group();
      const core = new THREE.Mesh(new THREE.CircleGeometry(0.08, 24), glowMat);
      const halo = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), glowSoft);
      core.position.z = 0.35;
      halo.position.z = 0.3;
      p.add(halo, core);
      p.position.y = wireY(q);
      pulses.add(p);
    }
    flashes = [];
    const stepFlash: THREE.MeshBasicMaterial[][] = [];
    variant.steps.forEach((step, k) => {
      const { group, flash } = drawStep(step, colX(k), wireY, n);
      gates.add(group);
      stepFlash.push(flash);
    });
    stepMats = stepFlash;
    fit();
  };
  let stepMats: THREE.MeshBasicMaterial[][] = [];

  // Estado de la animación: el cabezal recorre el circuito en unidades de columna.
  const START = -0.75;
  let head = START;
  let goal = START;
  let applied = 0;
  let state: State = initOf(variant);

  const end = () => cols - 1 + 0.75;

  // Lecturas: amplitudes y probabilidades de cada estado de la base.
  const status = el('p', 'q-status');
  status.setAttribute('aria-live', 'polite');
  const bars = el('div', 'q-bars');
  root.append(status, bars);

  const update = () => {
    status.textContent =
      applied === 0
        ? t.initialState
        : applied >= cols
          ? t.finalState
          : `${t.afterStep} ${applied} / ${cols}`;
    bars.innerHTML = '';
    state.forEach((a, i) => {
      const p = cAbs2(a);
      const row = el('div', `q-bar${p < 1e-9 ? ' q-bar--zero' : ''}`);
      const track = el('span', 'q-bar__track');
      const f = el('span', 'q-bar__fill');
      f.style.width = `${p * 100}%`;
      f.style.background =
        p < 1e-9 ? 'transparent' : `hsl(${phaseHue(cArg(a))} 50% 45%)`;
      track.append(f);
      row.append(
        el('span', 'q-bar__label', ket(i, n)),
        track,
        el('span', 'q-bar__value', `${formatC(a)} · ${(p * 100).toFixed(1)} %`)
      );
      bars.append(row);
    });
  };

  const reset = () => {
    head = START;
    goal = START;
    applied = 0;
    state = initOf(variant);
    setPlaying(false);
    update();
    stage.invalidate();
  };

  let playing = false;
  const play = button(
    t.play,
    () => {
      if (applied >= cols) reset();
      setPlaying(!playing);
    },
    'q-btn q-btn--action'
  );
  const setPlaying = (v: boolean) => {
    playing = v;
    play.textContent = v ? t.pause : t.play;
    if (v) goal = end();
    else goal = head;
    if (v && reduceMotion()) head = goal;
  };
  const stepBtn = button(
    t.step,
    () => {
      setPlaying(false);
      if (applied >= cols) return;
      goal = applied + 0.35;
      if (reduceMotion()) head = goal;
    },
    'q-btn q-btn--action'
  );
  controls.append(play, stepBtn, button(t.reset, reset, 'q-btn q-btn--ghost'));

  if (picker) {
    for (const v of variants) {
      const b = button(
        v.label,
        () => {
          variant = v;
          for (const other of picker?.children ?? []) {
            other.setAttribute('aria-checked', String(other === b));
          }
          build();
          reset();
        },
        'q-btn q-btn--choice'
      );
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(v === variant));
      picker.append(b);
    }
  }

  stage.onResize(() => fit());
  build();
  update();

  stage.onFrame((dt, time) => {
    let animating = false;
    if (head < goal) {
      head = Math.min(goal, head + dt * 1.1);
      animating = true;
    }
    // Aplica las columnas que el pulso ya ha cruzado.
    while (applied < cols && head >= applied) {
      state = applyStep(state, n, variant.steps[applied]);
      flashes.push({ mats: stepMats[applied], t: 0 });
      applied++;
      update();
    }
    if (playing && head >= end()) setPlaying(false);

    const x = colX(0) + head * COL;
    pulses.visible = head > START && head < end();
    for (const p of pulses.children) {
      p.position.x = x;
      p.scale.setScalar(1 + 0.12 * Math.sin(time * 8));
    }
    if (pulses.visible) animating = true;

    flashes = flashes.filter((f) => {
      f.t += dt;
      const k = Math.max(0, 1 - f.t / 0.6);
      for (const m of f.mats) {
        m.color
          .set(m.userData['ink'] ? COLORS.ink : COLORS.cream)
          .lerp(new THREE.Color(COLORS.accent), k);
      }
      animating = true;
      return k > 0;
    });
    return animating;
  });

  return () => stage.dispose();
}
