import * as THREE from 'three';

import {
  COLORS,
  Stage,
  button,
  el,
  labelSprite,
  reduceMotion
} from '../quantum/three-kit';
import { choices, readout, seeded } from './scene-kit';
import type { Strings } from './strings';

type Mode = keyof Strings['defences']['modes'];

/** Posición de cada pieza a lo largo del recorrido. */
const AT = {
  start: -3,
  detector: -1.75,
  preprocessor: -0.75,
  model: 0.6,
  postprocessor: 1.8,
  end: 3
};
const SPEED = 1.3;
const EVERY = 0.85;
const ATTACKED = 0.4;
/** Parte de los ataques que frena una defensa que no es perfecta (ilustrativo). */
const EFFECTIVE = 0.8;

interface Item {
  group: THREE.Group;
  shape: THREE.Mesh;
  details: THREE.Group;
  s: number;
  attacked: boolean;
  /** Si la defensa consigue frenar este ataque. */
  stopped: boolean;
  stage: 'input' | 'output' | 'rejected';
}

/** Defensas: en qué punto del recorrido actúa cada una y qué cambia. */
export function defencesWidget(
  root: HTMLElement,
  label: string,
  strings: Strings
): () => void {
  const t = strings.defences;
  const random = seeded(5);
  let mode: Mode = 'none';
  choices<Mode>(
    root,
    t.defence,
    Object.entries(t.modes) as [Mode, string][],
    mode,
    (key) => {
      mode = key;
      setMode();
    }
  );
  const controls = el('div', 'q-controls');
  root.append(controls);

  // En móvil el recorrido va de arriba abajo para que se lean los nombres.
  const vertical = root.clientWidth < 520;
  const along = (s: number, aside = 0) =>
    vertical
      ? new THREE.Vector3(aside, -s, 0)
      : new THREE.Vector3(s, aside, 0);

  const stage = new Stage(root, {
    camera: 'perspective',
    height: (w) => (vertical ? 520 : Math.max(240, Math.min(340, w * 0.36))),
    label
  });
  stage.onResize((w, h) => {
    const fit = vertical ? 7.2 : (7.6 * h) / w;
    const distance = fit / (2 * Math.tan((35 * Math.PI) / 360));
    stage.camera.position.set(
      vertical ? 0 : distance * 0.05,
      vertical ? 0 : distance * 0.2,
      distance
    );
    stage.camera.lookAt(0, 0, 0);
  });

  const track = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      along(AT.start),
      along(AT.end)
    ]),
    new THREE.LineBasicMaterial({ color: COLORS.line })
  );
  stage.world.add(track);

  const caption = (s: number, text: string, above = false) => {
    const sprite = labelSprite(text, 0.32);
    sprite.position.copy(along(s, vertical ? 0 : above ? 0.75 : -0.85));
    if (vertical) sprite.position.x = 0.65 + sprite.scale.x / 2;
    stage.world.add(sprite);
    return sprite;
  };
  caption(AT.start + (vertical ? 0 : 0.2), t.input);
  caption(AT.model, t.model);
  caption(AT.end - (vertical ? 0 : 0.2), t.output);

  const solid = (geometry: THREE.BufferGeometry, color: number, opacity = 1) =>
    new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.5,
        transparent: true,
        opacity,
        depthWrite: opacity === 1
      })
    );

  const model = solid(new THREE.BoxGeometry(0.9, 0.9, 0.9), COLORS.blue, 0.55);
  model.position.copy(along(AT.model));
  model.rotation.set(0.3, 0.5, 0);
  /** Refuerzo del modelo: entrenado para resistir o transformado en otro. */
  const armour = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.12, 1.12, 1.12)),
    new THREE.LineBasicMaterial({ color: COLORS.green })
  );
  armour.position.copy(model.position);
  armour.rotation.copy(model.rotation);
  stage.world.add(model, armour);

  /** Las tres defensas que son una pieza aparte del recorrido. */
  const gates = (['detector', 'preprocessor', 'postprocessor'] as const).map(
    (key) => {
      const gate = solid(
        new THREE.TorusGeometry(0.42, 0.055, 16, 48),
        COLORS.accent
      );
      gate.position.copy(along(AT[key]));
      if (vertical) gate.rotation.x = Math.PI / 2 - 0.35;
      else gate.rotation.y = Math.PI / 2 - 0.35;
      stage.world.add(gate);
      return { key, gate, name: caption(AT[key], t.modes[key], true) };
    }
  );

  const cube = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  const spiky = new THREE.OctahedronGeometry(0.22);
  const answer = new THREE.SphereGeometry(0.15, 24, 16);
  const wrong = new THREE.TetrahedronGeometry(0.22);
  const crumb = new THREE.SphereGeometry(0.045, 12, 8);
  const shared = [cube, spiky, answer, wrong, crumb];

  let items: Item[] = [];
  let wait = 0;
  let answers = 0;
  let errors = 0;
  let attacks = 0;
  let blocked = 0;
  let playing = !reduceMotion();

  const out = readout(root);
  const report = () =>
    out.values(
      `${t.errors}: ${errors} / ${answers}`,
      ...(mode === 'detector' ? [`${t.blocked}: ${blocked}`] : [])
    );

  const dress = (item: Item, geometry: THREE.BufferGeometry, color: number) => {
    item.shape.geometry = geometry;
    (item.shape.material as THREE.MeshStandardMaterial).color.set(color);
  };

  const spawn = () => {
    const attacked = random() < ATTACKED;
    if (attacked) attacks++;
    const shape = solid(cube, COLORS.accent);
    const details = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const dot = solid(crumb, COLORS.accentDark);
      const a = (i / 5) * 2 * Math.PI;
      dot.position.set(0.3 * Math.cos(a), 0.3 * Math.sin(a), 0);
      details.add(dot);
    }
    details.visible = false;
    const group = new THREE.Group();
    group.add(shape, details);
    stage.world.add(group);
    const item: Item = {
      group,
      shape,
      details,
      s: AT.start,
      attacked,
      // Uno de cada cinco se cuela, para que se vea que ninguna es perfecta.
      stopped: attacks % 5 !== Math.round(5 * EFFECTIVE),
      stage: 'input'
    };
    if (attacked) dress(item, spiky, COLORS.red);
    items.push(item);
  };

  const remove = (item: Item) => {
    stage.world.remove(item.group);
    item.group.traverse((o) => {
      ((o as THREE.Mesh).material as THREE.Material | undefined)?.dispose();
    });
  };

  const advance = (item: Item, dt: number) => {
    const before = item.s;
    if (item.stage === 'rejected') {
      // Se aparta del recorrido y se desvanece.
      item.group.position.add(along(0.4 * dt, 1.1 * dt));
      item.group.scale.multiplyScalar(1 - 1.2 * dt);
      return item.group.scale.x > 0.25;
    }
    item.s += SPEED * dt;
    const crosses = (at: number) => before < at && item.s >= at;

    if (item.attacked && item.stopped) {
      if (mode === 'detector' && crosses(AT.detector)) {
        item.stage = 'rejected';
        blocked++;
        report();
      }
      if (mode === 'preprocessor' && crosses(AT.preprocessor)) {
        item.attacked = false;
        dress(item, cube, COLORS.accent);
      }
    }
    if (crosses(AT.model)) {
      const resists =
        item.stopped && (mode === 'trainer' || mode === 'transformer');
      const fails = item.attacked && !resists;
      item.stage = 'output';
      item.details.visible = true;
      dress(item, fails ? wrong : answer, fails ? COLORS.red : COLORS.green);
      answers++;
      if (fails) errors++;
      report();
    }
    if (mode === 'postprocessor' && crosses(AT.postprocessor)) {
      item.details.visible = false;
    }
    item.group.position.copy(along(item.s));
    item.shape.rotation.x += dt;
    item.shape.rotation.y += 1.4 * dt;
    return item.s < AT.end;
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
    for (const { key, gate, name } of gates) {
      gate.visible = key === mode;
      name.visible = key === mode;
    }
    armour.visible = mode === 'trainer' || mode === 'transformer';
    // El entrenador mejora el mismo modelo; el transformador lo cambia por otro.
    model.material.color.set(
      mode === 'transformer' ? COLORS.green : COLORS.blue
    );
    report();
    out.note(t.notes[mode]);
    stage.invalidate();
  };

  const playButton = button(
    playing ? strings.pause : strings.play,
    () => {
      playing = !playing;
      playButton.textContent = playing ? strings.pause : strings.play;
    },
    'q-btn q-btn--action'
  );
  controls.append(playButton);
  setMode();

  stage.onFrame((dt) => {
    if (!playing) return false;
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
    for (const geometry of shared) geometry.dispose();
    stage.dispose();
  };
}
