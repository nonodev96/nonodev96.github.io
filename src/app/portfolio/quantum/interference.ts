import * as THREE from 'three';

import {
  type C,
  type Op,
  type State,
  type Step,
  applyStep,
  cAbs,
  cAdd,
  cArg,
  contributions,
  cx,
  fromBits,
  ket
} from './quantum-math';
import type { Strings } from './strings';
import {
  Arrow2D,
  COLORS,
  Stage,
  button,
  ease,
  el,
  labelPlane,
  phaseColor,
  reduceMotion,
  setLabel
} from './three-kit';

export interface InterferenceVariant {
  label: string;
  init?: string;
  steps: Step[];
}

export interface InterferenceConfig {
  type: 'interference';
  title?: string;
  caption?: string;
  qubits: number;
  init?: string;
  steps?: Step[];
  variants?: InterferenceVariant[];
}

const RADIUS = 1;
const CELL_W = 2.8;
const CELL_H = 3.5;
const MAX_TERMS = 8;

const opName = (op: Op, t: Strings) => {
  switch (op.g) {
    case 'ORACLE':
      return t.oracle;
    case 'DIFF':
      return t.diffusion;
    case 'CX':
      return `CNOT(q${op.c}→q${op.t})`;
    case 'CZ':
      return `CZ(q${op.c}, q${op.t})`;
    case 'CCX':
      return `Toffoli(q${op.c.join(', q')}→q${op.t})`;
    default:
      return `${op.g}(q${op.t})`;
  }
};

interface Cell {
  group: THREE.Group;
  resultant: Arrow2D;
  terms: Arrow2D[];
  disk: THREE.Mesh;
  diskMat: THREE.MeshBasicMaterial;
  prob: THREE.Mesh;
}

export function interferenceWidget(
  root: HTMLElement,
  config: InterferenceConfig,
  t: Strings
): () => void {
  const n = config.qubits;
  const N = 2 ** n;
  const variants: InterferenceVariant[] = config.variants ?? [
    { label: '', init: config.init, steps: config.steps ?? [] }
  ];
  let variant = variants[0];
  const initOf = (v: InterferenceVariant): State =>
    fromBits(v.init ?? config.init ?? '0'.repeat(n));

  let picker: HTMLDivElement | null = null;
  if (variants.length > 1) {
    picker = el('div', 'q-variants');
    picker.setAttribute('role', 'radiogroup');
    picker.setAttribute('aria-label', t.variant);
    root.append(picker);
  }
  const controls = el('div', 'q-controls');
  root.append(controls);

  // En pantallas estrechas, dos círculos por fila para que se puedan leer.
  const cols = Math.min(N, root.clientWidth < 520 ? 2 : 4);
  const rows = Math.ceil(N / cols);
  const W = cols * CELL_W;
  const H = rows * CELL_H;

  const stage = new Stage(root, {
    camera: 'orthographic',
    height: (w) => Math.max(160 * rows, Math.min(300 * rows, (w * H) / W)),
    label: config.title ?? t.interferenceLabel
  });
  const cam = stage.camera as THREE.OrthographicCamera;
  const fit = () => {
    const aspect = stage.width / stage.height;
    let vw = W;
    let vh = vw / aspect;
    if (vh < H) {
      vh = H;
      vw = vh * aspect;
    }
    cam.left = -vw / 2;
    cam.right = vw / 2;
    cam.top = vh / 2;
    cam.bottom = -vh / 2;
    cam.updateProjectionMatrix();
    stage.invalidate();
  };
  stage.onResize(fit);

  const lineMat = new THREE.LineBasicMaterial({ color: COLORS.line });
  const cells: Cell[] = [];
  for (let i = 0; i < N; i++) {
    const group = new THREE.Group();
    const cx0 = ((i % cols) - (cols - 1) / 2) * CELL_W;
    const cy0 = ((rows - 1) / 2 - Math.floor(i / cols)) * CELL_H + 0.45;
    group.position.set(cx0, cy0, 0);

    // Circunferencia unidad (amplitud 1) y ejes real e imaginario.
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 96; k++) {
      const a = (k / 96) * Math.PI * 2;
      pts.push(
        new THREE.Vector3(Math.cos(a) * RADIUS, Math.sin(a) * RADIUS, 0)
      );
    }
    group.add(
      new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat),
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-RADIUS * 1.1, 0, 0),
          new THREE.Vector3(RADIUS * 1.1, 0, 0)
        ]),
        lineMat
      ),
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, -RADIUS * 1.1, 0),
          new THREE.Vector3(0, RADIUS * 1.1, 0)
        ]),
        lineMat
      )
    );
    // Disco de radio |a|: su área es proporcional a la probabilidad |a|².
    const diskMat = new THREE.MeshBasicMaterial({
      color: COLORS.accent,
      transparent: true,
      opacity: 0.28
    });
    const disk = new THREE.Mesh(new THREE.CircleGeometry(1, 64), diskMat);
    disk.position.z = -0.1;
    group.add(disk);

    const label = labelPlane(ket(i, n), 0.34);
    label.position.set(0, -RADIUS - 0.42, 0);
    const prob = labelPlane('0 %', 0.28, '#6b7280');
    prob.position.set(0, -RADIUS - 0.82, 0);
    group.add(label, prob);

    const terms = Array.from({ length: MAX_TERMS }, () => {
      const a = new Arrow2D(COLORS.accent, 0.03);
      a.position.z = 0.2;
      a.visible = false;
      group.add(a);
      return a;
    });
    const resultant = new Arrow2D(COLORS.ink, 0.05);
    resultant.position.z = 0.3;
    group.add(resultant);
    stage.scene.add(group);
    cells.push({ group, resultant, terms, disk, diskMat, prob });
  }

  let state: State = initOf(variant);
  let applied = 0;
  let anim: {
    from: State;
    to: State;
    terms: C[][];
    t: number;
    duration: number;
  } | null = null;
  let playing = false;

  const status = el('p', 'q-status');
  status.setAttribute('aria-live', 'polite');
  root.append(status);

  const probText = (a: C) => `${Math.round(cAbs(a) ** 2 * 1000) / 10} %`;

  /** Dibuja las amplitudes (y, durante un paso, sus contribuciones). */
  const draw = (amps: State, terms?: C[][], k = 1, from?: State) => {
    cells.forEach((cell, i) => {
      const a = amps[i];
      const shownR =
        from && k < 1
          ? THREE.MathUtils.lerp(cAbs(from[i]), cAbs(a), ease(k))
          : cAbs(a);
      cell.disk.scale.setScalar(Math.max(1e-3, shownR * RADIUS));
      cell.diskMat.color.copy(
        cAbs(a) > 1e-6 ? phaseColor(cArg(a)) : new THREE.Color(COLORS.line)
      );

      const list = terms?.[i] ?? [];
      // Fase 1: las contribuciones crecen una tras otra, punta con cola.
      // Fase 2: aparece la amplitud resultante y las contribuciones se apagan.
      const grow = Math.min(1, k / 0.55);
      const fade = k < 0.7 ? 1 : Math.max(0, 1 - (k - 0.7) / 0.3);
      let x = 0;
      let y = 0;
      cell.terms.forEach((arrow, j) => {
        const term = list[j];
        if (!terms || !term || k >= 1) {
          arrow.visible = false;
          return;
        }
        const local = Math.min(1, Math.max(0, grow * list.length - j));
        const tx = term[0] * RADIUS * local;
        const ty = term[1] * RADIUS * local;
        arrow.set(x, y, x + tx, y + ty);
        arrow.material.color.copy(phaseColor(cArg(term)));
        arrow.material.opacity = fade;
        x += tx;
        y += ty;
      });

      const rk = terms ? Math.max(0, (k - 0.55) / 0.45) : 1;
      if (terms && k < 1) {
        const old = from?.[i] ?? cx(0);
        const target = ease(rk);
        const rx = THREE.MathUtils.lerp(old[0], a[0], target);
        const ry = THREE.MathUtils.lerp(old[1], a[1], target);
        cell.resultant.set(0, 0, rx * RADIUS, ry * RADIUS);
        cell.resultant.material.opacity = rk > 0 ? 1 : 0.25;
      } else {
        cell.resultant.set(0, 0, a[0] * RADIUS, a[1] * RADIUS);
        cell.resultant.material.opacity = 1;
      }
    });
    stage.invalidate();
  };

  const setProbLabels = (amps: State) => {
    cells.forEach((cell, i) =>
      setLabel(cell.prob, probText(amps[i]), 0.28, '#6b7280')
    );
  };

  const kind = (terms: C[]) => {
    if (terms.length < 2) return null;
    const sum = terms.reduce((s, c) => cAdd(s, c), cx(0));
    const mags = terms.reduce((s, c) => s + cAbs(c), 0);
    if (cAbs(sum) < 1e-6) return t.destructiveTotal;
    if (cAbs(sum) > mags - 1e-6) return t.constructive;
    return t.partial;
  };

  const describe = (terms?: C[][]) => {
    const steps = variant.steps;
    if (applied === 0) {
      status.textContent = `${t.initialState} ${ket(
        state.findIndex((a) => cAbs(a) > 0.5),
        n
      )}.`;
      return;
    }
    const step = steps[applied - 1];
    const parts = terms
      ? terms
          .map((list, i) => {
            const k = kind(list);
            return k ? `${ket(i, n)} ${k}` : '';
          })
          .filter(Boolean)
      : [];
    status.textContent =
      `${t.afterStep} ${applied} / ${steps.length}: ${step
        .map((op) => opName(op, t))
        .join(', ')}. ` +
      (parts.length ? `${t.interference}: ${parts.join('; ')}.` : '');
  };

  const next = () => {
    if (anim || applied >= variant.steps.length) return;
    const step = variant.steps[applied];
    const to = applyStep(state, n, step);
    const terms = contributions(state, n, step);
    anim = { from: state, to, terms, t: 0, duration: reduceMotion() ? 0 : 1.8 };
  };

  const reset = () => {
    anim = null;
    playing = false;
    playBtn.textContent = t.play;
    applied = 0;
    state = initOf(variant);
    draw(state);
    setProbLabels(state);
    describe();
  };

  const playBtn = button(
    t.play,
    () => {
      if (applied >= variant.steps.length) reset();
      playing = !playing;
      playBtn.textContent = playing ? t.pause : t.play;
      if (playing) next();
    },
    'q-btn q-btn--action'
  );
  controls.append(
    playBtn,
    button(
      t.step,
      () => {
        playing = false;
        playBtn.textContent = t.play;
        next();
      },
      'q-btn q-btn--action'
    ),
    button(t.reset, () => reset(), 'q-btn q-btn--ghost')
  );

  if (picker) {
    for (const v of variants) {
      const b = button(
        v.label,
        () => {
          variant = v;
          for (const other of picker?.children ?? []) {
            other.setAttribute('aria-checked', String(other === b));
          }
          reset();
        },
        'q-btn q-btn--choice'
      );
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(v === variant));
      picker.append(b);
    }
  }

  reset();

  let pause = 0;
  stage.onFrame((dt) => {
    if (anim) {
      anim.t = anim.duration ? Math.min(1, anim.t + dt / anim.duration) : 1;
      draw(anim.to, anim.terms, anim.t, anim.from);
      if (anim.t >= 1) {
        const done = anim;
        anim = null;
        state = done.to;
        applied++;
        draw(state);
        setProbLabels(state);
        describe(done.terms);
        pause = 0.6;
      }
      return true;
    }
    if (playing) {
      if (applied >= variant.steps.length) {
        playing = false;
        playBtn.textContent = t.play;
        return false;
      }
      pause -= dt;
      if (pause <= 0) next();
      return true;
    }
    return false;
  });

  return () => stage.dispose();
}
