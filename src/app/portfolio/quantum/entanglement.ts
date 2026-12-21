import * as THREE from 'three';

import { type State, applyStep, blochVector, cx, sample } from './quantum-math';
import type { Strings } from './strings';
import {
  Arrow3D,
  COLORS,
  Stage,
  blochSphere,
  blochToScene,
  button,
  ease,
  el,
  labelSprite,
  reduceMotion
} from './three-kit';

type StateKey = 'phi+' | 'psi+' | 'ghz' | 'product';

export interface EntanglementConfig {
  type: 'entanglement';
  title?: string;
  caption?: string;
  states?: StateKey[];
}

const h = Math.SQRT1_2;
const STATES: Record<StateKey, { n: number; label: string; amps: State }> = {
  'phi+': {
    n: 2,
    label: '|Φ⁺⟩ = (|00⟩ + |11⟩)/√2',
    amps: [cx(h), cx(0), cx(0), cx(h)]
  },
  'psi+': {
    n: 2,
    label: '|Ψ⁺⟩ = (|01⟩ + |10⟩)/√2',
    amps: [cx(0), cx(h), cx(h), cx(0)]
  },
  ghz: {
    n: 3,
    label: '|GHZ⟩ = (|000⟩ + |111⟩)/√2',
    amps: [cx(h), cx(0), cx(0), cx(0), cx(0), cx(0), cx(0), cx(h)]
  },
  product: {
    n: 2,
    label: '|+⟩|+⟩',
    amps: [cx(0.5), cx(0.5), cx(0.5), cx(0.5)]
  }
};

const R = 0.85;
const GAP = 2.7;

export function entanglementWidget(
  root: HTMLElement,
  config: EntanglementConfig,
  t: Strings
): () => void {
  const keys = config.states ?? (['phi+', 'psi+', 'ghz', 'product'] as const);
  let key: StateKey = keys[0];
  let basis: 'Z' | 'X' = 'Z';

  const picker = el('div', 'q-variants');
  picker.setAttribute('role', 'radiogroup');
  picker.setAttribute('aria-label', t.variant);
  const basisPicker = el('div', 'q-variants');
  basisPicker.setAttribute('role', 'radiogroup');
  basisPicker.setAttribute('aria-label', t.basis);
  const controls = el('div', 'q-controls');
  root.append(picker, basisPicker, controls);

  const stage = new Stage(root, {
    camera: 'perspective',
    height: (w) => Math.min(380, Math.max(260, w * 0.55)),
    label: config.title ?? t.entanglementLabel,
    draggable: true
  });
  const cam = stage.camera as THREE.PerspectiveCamera;

  const content = new THREE.Group();
  stage.world.add(content);
  let arrows: Arrow3D[] = [];
  let clouds: THREE.Mesh[] = [];
  let centers: THREE.Vector3[] = [];
  let link: THREE.Mesh | null = null;
  let linkCurve: THREE.CatmullRomCurve3 | null = null;
  const beads: THREE.Mesh[] = [];
  const linkMat = new THREE.MeshStandardMaterial({
    color: COLORS.accent,
    emissive: COLORS.accent,
    emissiveIntensity: 0.6,
    transparent: true,
    opacity: 0.8
  });
  const beadMat = new THREE.MeshBasicMaterial({ color: COLORS.accentDark });
  const cloudMat = new THREE.MeshStandardMaterial({
    color: COLORS.accent,
    transparent: true,
    opacity: 0.35,
    depthWrite: false
  });

  /** Vectores de Bloch reducidos que se dibujan ahora mismo. */
  let shown: THREE.Vector3[] = [];
  let linkOpacity = 1;
  let anim: {
    from: THREE.Vector3[];
    to: THREE.Vector3[];
    t: number;
    duration: number;
  } | null = null;

  const fitCamera = () => {
    const n = STATES[key].n;
    const span = (n - 1) * GAP + 2 * R + 0.8;
    const vfov = THREE.MathUtils.degToRad(cam.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * cam.aspect);
    const dist = Math.max(
      span / 2 / Math.tan(hfov / 2),
      (2 * R + 1) / 2 / Math.tan(vfov / 2)
    );
    cam.position.set(0, dist * 0.28, dist * 1.02);
    cam.lookAt(0, -0.1, 0);
    stage.invalidate();
  };

  const prepared = () => {
    const s = STATES[key];
    return Array.from({ length: s.n }, (_, q) => {
      const b = blochVector(s.amps, s.n, q);
      return new THREE.Vector3(b.x, b.y, b.z);
    });
  };

  const build = () => {
    for (const c of [...content.children]) content.remove(c);
    beads.length = 0;
    const { n } = STATES[key];
    centers = Array.from(
      { length: n },
      (_, q) => new THREE.Vector3((q - (n - 1) / 2) * GAP, 0, 0)
    );
    arrows = [];
    clouds = [];
    centers.forEach((c, q) => {
      const sphere = blochSphere(R, q === 0);
      sphere.position.copy(c);
      const a = new Arrow3D(COLORS.accentDark, 0.028);
      a.position.copy(c);
      const cloud = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 24, 16),
        cloudMat
      );
      cloud.position.copy(c);
      const label = labelSprite(`q${q}`, 0.26);
      label.position.set(c.x, -R - 0.45, 0);
      content.add(sphere, a, cloud, label);
      arrows.push(a);
      clouds.push(cloud);
    });

    // Enlace entre las esferas: un arco con cuentas que viajan por él.
    const pts = [centers[0].clone().add(new THREE.Vector3(0.3, R + 0.15, 0))];
    for (let q = 1; q < n; q++) {
      const a = centers[q - 1];
      const b = centers[q];
      pts.push(new THREE.Vector3((a.x + b.x) / 2, R + 0.75, 0));
      pts.push(
        b.clone().add(new THREE.Vector3(q === n - 1 ? -0.3 : 0, R + 0.15, 0))
      );
    }
    linkCurve = new THREE.CatmullRomCurve3(pts);
    link = new THREE.Mesh(
      new THREE.TubeGeometry(linkCurve, 80, 0.035, 10),
      linkMat
    );
    content.add(link);
    for (let i = 0; i < 4 * (n - 1); i++) {
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 12, 10),
        beadMat
      );
      beads.push(bead);
      content.add(bead);
    }
    fitCamera();
  };

  const draw = (vs: THREE.Vector3[]) => {
    shown = vs.map((v) => v.clone());
    vs.forEach((v, q) => {
      const d = blochToScene(v.x, v.y, v.z).multiplyScalar(R);
      arrows[q].set(d, d.length());
      // Un vector corto significa estado mixto: el qubit solo no tiene un estado definido.
      const mixed = 1 - Math.min(1, v.length());
      clouds[q].visible = mixed > 0.05;
      clouds[q].scale.setScalar(0.4 + mixed);
    });
    stage.invalidate();
  };

  // Historial y estadísticas.
  const status = el('p', 'q-status');
  status.setAttribute('aria-live', 'polite');
  const history = el('div', 'q-history');
  root.append(status, history);
  let runs: string[] = [];

  const entangled = () => prepared().every((v) => v.length() < 0.5);

  const describe = () => {
    const s = STATES[key];
    const total = runs.length;
    const equal = runs.filter((r) => new Set(r).size === 1).length;
    const head = `${s.label}. ${entangled() ? t.entangledNote : t.productNote}`;
    status.textContent = total
      ? `${head} ${t.runs}: ${total}. ${t.allEqual}: ${equal} (${Math.round(
          (equal / total) * 100
        )} %).`
      : head;
    history.innerHTML = '';
    for (const r of runs.slice(-24)) {
      history.append(el('span', 'q-chip', r));
    }
  };

  const measureOnce = (animate: boolean) => {
    const s = STATES[key];
    // Medir en la base X equivale a aplicar H a cada qubit y medir en Z.
    const amps =
      basis === 'X'
        ? applyStep(
            s.amps,
            s.n,
            Array.from({ length: s.n }, (_, q) => ({ g: 'H' as const, t: q }))
          )
        : s.amps;
    const outcome = sample(amps)
      .toString(2)
      .padStart(s.n, '0')
      .split('')
      .map(Number);
    const label = outcome
      .map((b) => (basis === 'Z' ? String(b) : b ? '−' : '+'))
      .join('');
    runs.push(label);
    if (runs.length > 500) runs = runs.slice(-500);
    if (animate) {
      const to = outcome.map((b) =>
        basis === 'Z'
          ? new THREE.Vector3(0, 0, b ? -1 : 1)
          : new THREE.Vector3(b ? -1 : 1, 0, 0)
      );
      anim = {
        from: prepared(),
        to,
        t: 0,
        duration: reduceMotion() ? 0 : 0.8
      };
      linkOpacity = 1;
    }
  };

  const reset = () => {
    anim = null;
    runs = [];
    linkOpacity = 1;
    draw(prepared());
    describe();
  };

  const choice = (
    parent: HTMLElement,
    label: string,
    checked: boolean,
    onPick: () => void
  ) => {
    const b = button(
      label,
      () => {
        for (const other of parent.children) {
          other.setAttribute('aria-checked', String(other === b));
        }
        onPick();
      },
      'q-btn q-btn--choice'
    );
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(checked));
    parent.append(b);
  };
  for (const k of keys) {
    choice(picker, t.states[k], k === key, () => {
      key = k;
      build();
      reset();
    });
  }
  for (const b of ['Z', 'X'] as const) {
    choice(basisPicker, `${t.basis} ${b}`, b === basis, () => {
      basis = b;
      reset();
    });
  }

  controls.append(
    button(
      t.measure,
      () => {
        measureOnce(true);
        describe();
      },
      'q-btn q-btn--action'
    ),
    button(
      t.measure100,
      () => {
        for (let i = 0; i < 100; i++) measureOnce(false);
        describe();
      },
      'q-btn q-btn--action'
    ),
    button(t.reset, reset, 'q-btn q-btn--ghost')
  );

  stage.onResize(() => fitCamera());
  build();
  reset();

  stage.onFrame((dt, time) => {
    let animating = false;
    if (anim) {
      anim.t = anim.duration ? Math.min(1, anim.t + dt / anim.duration) : 1;
      const k = ease(anim.t);
      const a = anim;
      draw(a.from.map((f, q) => f.clone().lerp(a.to[q], k)));
      linkOpacity = 1 - k;
      if (anim.t >= 1) anim = null;
      animating = true;
    }
    // El enlace late mientras los qubits siguen entrelazados.
    const isEntangled = entangled() && shown.every((v) => v.length() < 0.5);
    if (link && linkCurve) {
      const visible = (entangled() && linkOpacity > 0.01) || false;
      link.visible = visible;
      linkMat.opacity =
        (0.45 + (reduceMotion() ? 0.2 : 0.25 * Math.sin(time * 3))) *
        (isEntangled ? 1 : linkOpacity);
      beads.forEach((b, i) => {
        b.visible = visible && isEntangled;
        const u = ((reduceMotion() ? 0 : time * 0.25) + i / beads.length) % 1;
        b.position.copy(linkCurve?.getPointAt(u) ?? b.position);
      });
      if (visible && !reduceMotion()) animating = true;
    }
    for (const c of clouds) {
      if (c.visible && !reduceMotion()) {
        c.rotation.y += dt;
        animating = true;
      }
    }
    return animating;
  });

  return () => stage.dispose();
}
