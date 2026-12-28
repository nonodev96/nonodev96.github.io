import * as THREE from 'three';

import { COLORS, reduceMotion, Stage } from '../quantum/three-kit';
import { glassMaterial, itemMaterial } from './defences-materials';
import {
  choices,
  iconButton,
  readout,
  seeded,
  setIcon,
  toolbar
} from './scene-kit';
import type { Strings } from './strings';

type Mode = keyof Strings['defences']['modes'];

/** Posición de cada pieza a lo largo del recorrido. */
const AT = {
  start: -3,
  detector: -1.9,
  preprocessor: -0.95,
  model: 0.45,
  postprocessor: 1.75,
  end: 3
};
const LAYERS = 5;
const GAP = 0.2;
const SPEED = 1.15;
const EVERY = 0.95;
const ATTACKED = 0.4;
/** De cada cinco ataques, el que se cuela (ilustrativo: ninguna defensa es perfecta). */
const SLIPS = 4;

interface Item {
  group: THREE.Group;
  uniforms: Record<string, THREE.IUniform>;
  details: THREE.Group;
  s: number;
  attacked: boolean;
  /** Si la defensa consigue frenar este ataque. */
  stopped: boolean;
  rejected: boolean;
  /** Valores hacia los que tiende el aspecto. */
  color: THREE.Color;
  spike: number;
  detail: number;
}

const approach = (from: number, to: number, k: number) =>
  from + (to - from) * k;

/** Defensas: en qué punto del recorrido actúa cada una y qué cambia. */
export function defencesWidget(
  root: HTMLElement,
  label: string,
  strings: Strings
): () => void {
  const t = strings.defences;
  const random = seeded(5);
  let mode: Mode = 'none';
  let playing = !reduceMotion();
  const bar = toolbar(root);
  const playButton = iconButton(
    playing ? 'pause' : 'play',
    playing ? strings.pause : strings.play,
    () => {
      playing = !playing;
      setIcon(
        playButton,
        playing ? 'pause' : 'play',
        playing ? strings.pause : strings.play
      );
    },
    'q-btn q-btn--action'
  );
  bar.append(playButton);
  choices<Mode>(
    bar,
    t.defence,
    Object.entries(t.modes) as [Mode, string][],
    mode,
    (key) => {
      mode = key;
      setMode();
    }
  );

  // En móvil el recorrido va de arriba abajo para que se lean los nombres.
  const vertical = root.clientWidth < 520;
  const stage = new Stage(root, {
    camera: 'perspective',
    height: (w) => (vertical ? 500 : Math.max(260, Math.min(380, w * 0.36))),
    label,
    draggable: true,
    sway: true
  });
  stage.onResize((w, h) => {
    const fit = vertical ? 7 : Math.max(2.9, (7 * h) / w);
    const distance = fit / (2 * Math.tan((35 * Math.PI) / 360));
    stage.camera.position.set(0, vertical ? 0 : distance * 0.24, distance);
    stage.camera.lookAt(0, 0, 0);
  });
  // Todo se coloca a lo largo del eje x de esta pista.
  const lane = new THREE.Group();
  if (vertical) {
    lane.rotation.z = -Math.PI / 2;
    lane.position.y = -0.35;
    stage.world.rotation.set(0.5, -0.25, 0);
  } else {
    stage.world.rotation.y = -0.5;
    // El extremo cercano se ve más grande: se compensa para centrarlo.
    lane.position.x = -0.45;
  }
  stage.world.add(lane);
  const name = (text: string, s: number, h = 0.62) =>
    stage.tag(
      text,
      lane,
      // En vertical el eje y de la pista apunta a la derecha.
      new THREE.Vector3(s, vertical ? 1.15 : h, 0)
    );
  name(t.input, AT.start);
  name(t.model, AT.model);
  name(t.output, AT.end);

  lane.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(AT.start, 0, 0),
        new THREE.Vector3(AT.end, 0, 0)
      ]),
      new THREE.LineBasicMaterial({ color: COLORS.line })
    )
  );

  // El modelo es una pila de capas que se iluminan al paso de cada entrada.
  const plate = new THREE.PlaneGeometry(1.15, 1.15).rotateY(Math.PI / 2);
  const layers = Array.from({ length: LAYERS }, (_, i) => {
    const mesh = new THREE.Mesh(plate, glassMaterial(COLORS.blue));
    mesh.position.x = AT.model + (i - (LAYERS - 1) / 2) * GAP;
    mesh.renderOrder = i;
    lane.add(mesh);
    return mesh;
  });
  /** Las tres defensas que son una pieza aparte del recorrido. */
  const disc = new THREE.PlaneGeometry(0.95, 0.95).rotateY(Math.PI / 2);
  const gates = (['detector', 'preprocessor', 'postprocessor'] as const).map(
    (key) => {
      const mesh = new THREE.Mesh(disc, glassMaterial(COLORS.accentDark, true));
      mesh.position.x = AT[key];
      lane.add(mesh);
      return { key, mesh, tag: name(t.modes[key], AT[key], 0.9) };
    }
  );
  const panes = [...layers, ...gates.map((g) => g.mesh)];

  const sphere = new THREE.IcosahedronGeometry(0.17, 10);
  const crumb = new THREE.SphereGeometry(0.03, 10, 8);
  const crumbMaterial = new THREE.MeshStandardMaterial({
    color: COLORS.accentDark
  });

  let items: Item[] = [];
  let wait = 0;
  let answers = 0;
  let errors = 0;
  let attacks = 0;
  let blocked = 0;
  /** Refuerzo del modelo y giro de sus capas, y hacia dónde van. */
  let armour = 0;
  let twist = 0;

  const out = readout(root);
  const report = () =>
    out.values(
      `${t.errors}: ${errors} / ${answers}`,
      ...(mode === 'detector' ? [`${t.blocked}: ${blocked}`] : [])
    );

  const spawn = () => {
    const attacked = random() < ATTACKED;
    if (attacked) attacks++;
    const material = itemMaterial();
    const group = new THREE.Group();
    const details = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const dot = new THREE.Mesh(crumb, crumbMaterial);
      const a = (i / 6) * 2 * Math.PI;
      dot.position.set(0, 0.3 * Math.cos(a), 0.3 * Math.sin(a));
      details.add(dot);
    }
    details.scale.setScalar(0);
    group.add(new THREE.Mesh(sphere, material), details);
    group.position.x = AT.start;
    lane.add(group);
    const item: Item = {
      group,
      uniforms: material.uniforms,
      details,
      s: AT.start,
      attacked,
      stopped: attacks % 5 !== SLIPS,
      rejected: false,
      color: new THREE.Color(attacked ? COLORS.red : COLORS.accent),
      spike: attacked ? 1 : 0,
      detail: 0
    };
    item.uniforms['uColor'].value.copy(item.color);
    item.uniforms['uSpike'].value = item.spike;
    item.uniforms['uTime'].value = 10 * random();
    items.push(item);
  };

  const remove = (item: Item) => {
    lane.remove(item.group);
    (
      (item.group.children[0] as THREE.Mesh).material as THREE.Material
    ).dispose();
  };

  const advance = (item: Item, dt: number) => {
    const before = item.s;
    // Una entrada rechazada se frena y se deshace ahí mismo.
    item.s += SPEED * dt * (item.rejected ? 0.15 : 1);
    const crosses = (at: number) => before < at && item.s >= at;

    for (const pane of panes) {
      if (pane.visible && crosses(pane.position.x)) {
        pane.material.uniforms['uPulse'].value = 1;
      }
    }
    if (item.attacked && item.stopped) {
      if (mode === 'detector' && crosses(AT.detector - 0.12)) {
        item.rejected = true;
        blocked++;
        report();
      }
      if (mode === 'preprocessor' && crosses(AT.preprocessor)) {
        item.attacked = false;
        item.spike = 0;
        item.color.set(COLORS.accent);
      }
    }
    if (crosses(AT.model)) {
      const resists =
        item.stopped && (mode === 'trainer' || mode === 'transformer');
      const fails = item.attacked && !resists;
      item.color.set(fails ? COLORS.red : COLORS.green);
      item.spike = fails ? 0.75 : 0;
      item.detail = 1;
      answers++;
      if (fails) errors++;
      report();
    }
    if (mode === 'postprocessor' && crosses(AT.postprocessor)) item.detail = 0;

    const { uniforms, details, group } = item;
    const k = 1 - Math.exp(-7 * dt);
    uniforms['uTime'].value += dt;
    uniforms['uColor'].value.lerp(item.color, k);
    uniforms['uSpike'].value = approach(
      uniforms['uSpike'].value,
      item.spike,
      k
    );
    details.scale.setScalar(approach(details.scale.x, item.detail, k));
    details.rotation.x += 1.2 * dt;
    group.position.x = item.s;
    // Entran y salen creciendo y menguando, sin aparecer de golpe.
    const ends = Math.min(item.s - AT.start, AT.end - item.s) / 0.25;
    group.scale.setScalar(Math.min(1, Math.max(0, ends)));
    if (item.rejected) {
      uniforms['uDissolve'].value = Math.min(
        1,
        uniforms['uDissolve'].value + 1.3 * dt
      );
    }
    return item.s < AT.end && uniforms['uDissolve'].value < 1;
  };

  const goals = () => ({
    armour: mode === 'trainer' || mode === 'transformer' ? 1 : 0,
    twist: mode === 'transformer' ? 1 : 0
  });
  /** Coloca las capas: el transformador las gira y las cambia de color. */
  const base = new THREE.Color(COLORS.blue);
  const other = new THREE.Color(COLORS.green);
  const pose = () => {
    for (const [i, layer] of layers.entries()) {
      layer.rotation.x = (twist * Math.PI * (i + 1)) / (2 * LAYERS);
      const { uniforms } = layer.material;
      uniforms['uArmour'].value = armour;
      uniforms['uColor'].value.lerpColors(base, other, twist);
    }
  };

  const clear = () => {
    for (const item of items) remove(item);
    items = [];
  };

  const setMode = () => {
    clear();
    wait = 0;
    answers = 0;
    errors = 0;
    attacks = 0;
    blocked = 0;
    for (const { key, mesh, tag } of gates) {
      mesh.visible = key === mode;
      tag.anchor.visible = key === mode;
    }
    if (reduceMotion()) {
      ({ armour, twist } = goals());
      pose();
    }
    report();
    out.note(t.notes[mode]);
    stage.invalidate();
  };
  setMode();
  pose();

  // Sin WebGL, el mismo recorrido dibujado de lado.
  stage.fallback = (ctx) => {
    const { width, height } = ctx.canvas;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    if (vertical) ctx.rotate(Math.PI / 2);
    const unit = Math.max(width, height) / 7;
    const css = (color: THREE.Color) => `#${color.getHexString()}`;
    for (const pane of panes) {
      if (!pane.visible) continue;
      ctx.fillStyle = css(pane.material.uniforms['uColor'].value);
      ctx.fillRect(pane.position.x * unit - 1, -0.5 * unit, 3, unit);
    }
    for (const { s, uniforms, attacked } of items) {
      ctx.globalAlpha = 1 - uniforms['uDissolve'].value;
      ctx.fillStyle = css(uniforms['uColor'].value);
      ctx.beginPath();
      ctx.arc(s * unit, 0, (attacked ? 0.2 : 0.16) * unit, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
  };

  stage.onFrame((dt) => {
    let moving = false;
    const goal = goals();
    if (Math.abs(goal.armour - armour) + Math.abs(goal.twist - twist) > 1e-3) {
      const k = 1 - Math.exp(-5 * dt);
      armour = approach(armour, goal.armour, k);
      twist = approach(twist, goal.twist, k);
      pose();
      moving = true;
    }
    for (const pane of panes) {
      const pulse = pane.material.uniforms['uPulse'];
      if (pulse.value <= 0) continue;
      pulse.value = Math.max(0, pulse.value - 2.2 * dt);
      moving = true;
    }
    if (!playing) return moving;
    wait -= dt;
    if (wait <= 0) {
      spawn();
      wait = EVERY;
    }
    items = items.filter((item) => {
      const alive = advance(item, dt);
      if (!alive) remove(item);
      return alive;
    });
    return true;
  });
  return () => {
    clear();
    for (const resource of [sphere, crumb, crumbMaterial]) resource.dispose();
    stage.dispose();
  };
}
