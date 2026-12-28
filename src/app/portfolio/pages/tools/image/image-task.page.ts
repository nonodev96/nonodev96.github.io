import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { ImageTask_t } from '@app/portfolio/i18n/lang';
import { answerAgent } from '@app/services/webmcp/form-answer';
import { ColorFieldComponent } from '../shared/color-field.component';
import { downloadBlob } from '../shared/download';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { zipFiles } from '../shared/zip';
import { BackgroundRemover } from './background';
import {
  decode,
  type EncodeOptions_t,
  encode,
  fitWithin,
  scaleTo,
  toPng
} from './canvas';
import {
  applyTask,
  contentRect,
  cropRect,
  markRect,
  moveCrop,
  resizedSize,
  toPixels
} from './effects';
import { IMAGE_UI } from './image.i18n';
import {
  type Area_t,
  FONTS,
  type Font_t,
  type ImageErrorCode_t,
  type ImageItem_t,
  ImageToolError,
  INITIAL_SETTINGS,
  type Mark_t,
  OUTPUT_TYPES,
  type Output_t,
  type OutputType_t,
  type Rect_t,
  type Resize_t,
  type Rotate_t,
  type Settings_t
} from './image.types';
import { ImageEditorStore, type Result_t } from './image-editor.store';
import { type Box_t, ImageFrameComponent } from './image-frame.component';
import { type HiddenData_t, readHiddenData, stripHiddenData } from './metadata';
import {
  logoToUrl,
  PRESET_KEYS,
  type Preset_t,
  presets,
  urlToLogo
} from './presets';

const PREVIEW_SIDE = 1400;
const MAX_HISTORY = 100;
const EXTENSIONS: Record<OutputType_t, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif'
};

/** Tamaños habituales en redes sociales, en píxeles. */
const NETWORK_SIZES = {
  profile: [400, 400],
  square: [1080, 1080],
  portrait: [1080, 1350],
  story: [1080, 1920],
  thumbnail: [1280, 720],
  link: [1200, 630],
  header: [1500, 500]
} satisfies Record<string, [number, number]>;
type Network_t = keyof typeof NETWORK_SIZES;

interface State_t {
  /** Ajustes comunes, los que valen con `linked`. */
  shared: Settings_t;
  /** Ajustes de cada imagen cuando van por separado. */
  own: Readonly<Record<string, Settings_t>>;
  linked: boolean;
}

interface Preview_t {
  item: ImageItem_t;
  /** La imagen entera, para medir lo que ocupará. */
  full: HTMLCanvasElement;
  small: HTMLCanvasElement;
}

/** Una tarea del editor de imágenes. Todas comparten las imágenes abiertas. */
@Component({
  selector: 'nn-tool-image-task',
  imports: [
    NgTemplateOutlet,
    ToolShellComponent,
    ImageFrameComponent,
    ColorFieldComponent
  ],
  templateUrl: './image-task.page.html',
  styleUrls: [
    '../shared/tools.scss',
    '../shared/editor.scss',
    '../shared/media.scss',
    './image-task.page.scss'
  ],
  host: {
    '(window:beforeunload)': 'onUnload($event)',
    '(document:paste)': 'onPaste($event)'
  },
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ImageTaskPage {
  private readonly i18n = inject(I18nService);
  readonly store = inject(ImageEditorStore);
  private readonly router = inject(Router);
  private readonly remover = new BackgroundRemover();

  readonly ui = computed(() => IMAGE_UI[this.i18n.lang()]);
  readonly task: ImageTask_t = inject(ActivatedRoute).snapshot.data['task'];
  readonly section = computed(() => ({
    ...this.ui().tasks[this.task],
    path: this.i18n.imageTaskPath(this.task),
    back: this.ui().allTasks,
    guide: `image-${this.task}` as const
  }));
  readonly items = this.store.items;
  readonly current = this.store.current;

  readonly status = signal('');
  readonly busy = signal(false);
  readonly errors = signal<string[]>([]);
  readonly dragOver = signal(false);
  readonly comparing = signal(false);

  // Lo que se dibuja o recorta suele ser distinto en cada foto.
  private readonly state = signal<State_t>({
    shared: INITIAL_SETTINGS,
    own: {},
    linked: this.task !== 'hide' && this.task !== 'crop'
  });
  private readonly history = signal<State_t[]>([]);
  /** Etiqueta del último cambio, para agrupar los seguidos (teclear, arrastrar). */
  private lastTag = '';
  readonly canUndo = computed(() => this.history().length > 0);
  readonly linked = computed(() => this.state().linked);
  readonly settings = computed(() => this.settingsOf(this.current()));

  readonly outputTypes = OUTPUT_TYPES;
  readonly output = signal<Output_t>(
    this.task === 'convert'
      ? { type: 'image/webp', quality: 80, colors: null }
      : { type: 'same', quality: 92, colors: null }
  );
  readonly colorCounts = [256, 128, 64, 32, 16];
  /** Formato final de la imagen abierta. */
  readonly currentType = computed(() => {
    const item = this.current();
    return item ? this.typeFor(item) : 'image/png';
  });

  /* ----------------------------------------------------- vista previa */

  private readonly loaded = signal<Preview_t | null>(null);
  /** La vista previa de la imagen abierta, no la de una anterior. */
  readonly preview = computed(() => {
    const loaded = this.loaded();
    return loaded && loaded.item.blob === this.current()?.blob ? loaded : null;
  });
  readonly logos = signal<ReadonlyMap<string, HTMLCanvasElement>>(new Map());

  /** Resultado de comprimir la imagen abierta. */
  readonly encoded = signal<{ size: number; image: HTMLCanvasElement } | null>(
    null
  );

  /** Aún no se sabe cuánto ocupará con las opciones elegidas. */
  readonly measuring = signal(true);

  /** Ya se ha pedido quitar el fondo: las demás se hacen al abrirlas. */
  private readonly cutting = signal(false);
  private readonly masks = signal<ReadonlyMap<Blob, HTMLCanvasElement>>(
    new Map()
  );
  readonly mask = computed(() => {
    const item = this.current();
    return item && this.masks().get(item.blob);
  });

  /** Lo que se ve: el resultado a tamaño de pantalla. */
  readonly shown = computed(() => {
    const preview = this.preview();
    if (!preview) return null;
    const { small, item } = preview;
    // Al recortar se ve entera, con el recorte encima.
    if (this.task === 'crop') return small;
    if (this.task === 'convert') return this.encoded()?.image ?? small;
    if (this.task === 'resize') {
      const [width, height] = resizedSize(this.settings().resize, item);
      const scale = Math.min(1, PREVIEW_SIDE / Math.max(width, height));
      return scaleTo(small, width * scale, height * scale);
    }
    return applyTask(this.task, small, this.settings(), {
      logos: this.logos(),
      mask: this.mask()
    });
  });

  /** Tareas en las que el resultado mide lo mismo que la imagen de partida. */
  readonly canCompare = [
    'adjust',
    'convert',
    'background',
    'text',
    'hide'
  ].includes(this.task);
  /** Lo que queda sin los márgenes vacíos, si se ha pedido quitarlos. */
  private readonly content = computed(() => {
    const preview = this.preview();
    return this.settings().crop.trim && preview
      ? contentRect(preview.full)
      : undefined;
  });
  readonly nothingToTrim = computed(() => {
    const content = this.content();
    return !!content && content.width === 1 && content.height === 1;
  });

  readonly boxes = computed((): Box_t[] => {
    const item = this.current();
    if (!item) return [];
    const { crop, areas, marks } = this.settings();
    const t = this.ui();
    if (this.task === 'crop') {
      return [
        {
          id: 'crop',
          label: t.crop.box,
          ...cropRect(crop, item, this.content())
        }
      ];
    }
    if (this.task === 'hide') {
      return areas.map((area, i) => ({
        ...area,
        label: `${t.hide.area} ${i + 1}`
      }));
    }
    if (this.task === 'text') {
      return marks
        .filter(({ tile }) => !tile)
        .map((mark) => ({
          id: mark.id,
          label: mark.logo ? t.text.logoLabel : mark.text,
          angle: mark.angle,
          ...markRect(mark, item, this.logos())
        }));
    }
    return [];
  });
  readonly selected = signal('');
  readonly area = computed(() =>
    this.settings().areas.find(({ id }) => id === this.selected())
  );
  readonly mark = computed(() =>
    this.settings().marks.find(({ id }) => id === this.selected())
  );

  /* ------------------------------------------------- opciones de cada tarea */

  readonly ratios = [
    { label: '1:1', value: 1 },
    { label: '4:5', value: 4 / 5 },
    { label: '3:2', value: 3 / 2 },
    { label: '4:3', value: 4 / 3 },
    { label: '16:9', value: 16 / 9 },
    { label: '9:16', value: 9 / 16 }
  ];
  readonly networks = Object.keys(NETWORK_SIZES) as Network_t[];
  readonly networkSizes = NETWORK_SIZES;
  readonly network = computed(() => {
    const output = this.settings().crop.output;
    return this.networks.find((key) => NETWORK_SIZES[key] === output) ?? '';
  });
  /** Medidas del recorte en píxeles de la imagen original. */
  readonly cropSize = computed(() => {
    const item = this.current();
    if (!item) return undefined;
    const rect = cropRect(this.settings().crop, item, this.content());
    return toPixels(rect, item);
  });
  readonly resized = computed(() => {
    const item = this.current();
    return item && resizedSize(this.settings().resize, item);
  });
  readonly resizeModes = ['pixels', 'percent'] as const;
  readonly sliders = ['brightness', 'contrast', 'saturation'] as const;
  readonly fills = ['transparent', 'color'] as const;
  readonly hideStyles = ['pixelate', 'solid'] as const;
  readonly fonts = Object.keys(FONTS) as Font_t[];

  private readonly hiddenState = signal<
    HiddenData_t | 'reading' | 'unknown' | null
  >('reading');
  readonly hiddenData = computed(() => {
    const state = this.hiddenState();
    return typeof state === 'string' ? null : state;
  });
  /** Qué decir cuando no hay datos que enseñar. */
  readonly hiddenNotice = computed(() => {
    const state = this.hiddenState();
    const t = this.ui().metadata;
    if (state === 'reading') return '';
    return state === 'unknown' ? t.unknown : t.nothing;
  });
  readonly hiddenRows = computed(() => {
    const data = this.hiddenData();
    const t = this.ui().metadata;
    if (!data) return [];
    const { date, camera, serial, software, author, description } = data;
    return [
      { label: t.date, value: date?.toLocaleString(this.i18n.lang()) },
      { label: t.camera, value: camera },
      { label: t.serial, value: serial },
      { label: t.software, value: software },
      { label: t.author, value: author },
      { label: t.description, value: description }
    ].filter(({ value }) => value);
  });

  /** Falta algo por hacer antes de que tenga sentido descargar. */
  readonly pending = computed(() => {
    if (this.task === 'background') return !this.cutting();
    const every = this.items().map((item) => this.settingsOf(item));
    if (this.task === 'hide') return !every.some(({ areas }) => areas.length);
    if (this.task === 'text') return !every.some(({ marks }) => marks.length);
    return false;
  });
  /** Nombre nuevo para los archivos; vacío para dejar el que tienen. */
  readonly newName = signal('');
  readonly firstNumber = signal(1);
  /** Cómo se llamarán el primero y el último. */
  readonly nameSample = computed(() => {
    const items = this.items();
    const ends = items.length > 1 ? [items[0], items[items.length - 1]] : items;
    return ends
      .map((item) => this.outputName(item, this.typeFor(item)))
      .join(items.length > 2 ? ' … ' : ', ');
  });

  readonly presetKeys = PRESET_KEYS[this.task];
  readonly presets = computed(() =>
    presets.value().filter(({ task }) => task === this.task)
  );

  readonly whitened = computed(
    () =>
      this.currentType() === 'image/jpeg' &&
      this.current()?.type !== 'image/jpeg'
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => this.remover.close());
    afterNextRender(() => presets.load());

    effect((onCleanup) => {
      const item = this.current();
      let stale = false;
      onCleanup(() => {
        stale = true;
      });
      if (!item || untracked(this.loaded)?.item.blob === item.blob) return;
      void this.load(item, () => stale);
    });

    if (this.task === 'convert') {
      effect((onCleanup) => {
        const preview = this.preview();
        const options = this.optionsFor(this.currentType());
        const abort = new AbortController();
        this.measuring.set(true);
        const timer = setTimeout(async () => {
          if (!preview) return;
          try {
            const blob = await encode(preview.full, options, abort.signal);
            const image = fitWithin(await decode(blob), PREVIEW_SIDE);
            if (abort.signal.aborted) return;
            this.encoded.set({ size: blob.size, image });
            this.measuring.set(false);
          } catch (error) {
            if (!abort.signal.aborted) this.fail(error, preview.item.name);
          }
        }, 200);
        onCleanup(() => {
          abort.abort();
          clearTimeout(timer);
        });
      });
    }
  }

  private async load(item: ImageItem_t, stale: () => boolean): Promise<void> {
    this.encoded.set(null);
    this.hiddenState.set('reading');
    try {
      const full = await decode(item.blob);
      if (stale()) return;
      this.loaded.set({ item, full, small: fitWithin(full, PREVIEW_SIDE) });
      if (this.task === 'metadata') {
        const data = await readHiddenData(item.blob).catch(
          () => 'unknown' as const
        );
        if (!stale()) this.hiddenState.set(data);
      }
      if (this.task === 'background' && this.cutting() && !this.busy()) {
        await this.cut();
      }
    } catch (error) {
      if (!stale()) this.fail(error, item.name);
    }
  }

  /* --------------------------------------------------------------- archivos */

  onFiles(input: HTMLInputElement): void {
    const files = [...(input.files ?? [])];
    input.value = '';
    void this.addFiles(files);
  }

  onDragOver(event: DragEvent): void {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    this.dragOver.set(true);
  }

  onDrop(event: DragEvent): void {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    this.dragOver.set(false);
    void this.addFiles([...event.dataTransfer.files]);
  }

  onPaste(event: ClipboardEvent): void {
    const files = [...(event.clipboardData?.files ?? [])];
    if (!files.length) return;
    event.preventDefault();
    void this.addFiles(files);
  }

  private async addFiles(files: File[]): Promise<void> {
    if (!files.length || this.busy()) return;
    this.start(this.ui().loading);
    for (const file of files) {
      try {
        await this.store.addFile(file);
      } catch (error) {
        this.fail(error, file.name);
      }
    }
    this.finish();
  }

  open(id: string): void {
    this.store.open(id);
    this.selected.set('');
  }

  clear(): void {
    if (!confirm(this.ui().confirmClear)) return;
    this.store.clear();
    this.loaded.set(null);
    this.history.set([]);
    this.state.update(({ linked }) => ({
      shared: INITIAL_SETTINGS,
      own: {},
      linked
    }));
    this.cutting.set(false);
    this.masks.set(new Map());
    this.status.set('');
    this.errors.set([]);
  }

  onUnload(event: BeforeUnloadEvent): void {
    if (this.items().length && (this.canUndo() || this.store.edited())) {
      event.preventDefault();
    }
  }

  /* ---------------------------------------------------------------- ajustes */

  private settingsOf(item: ImageItem_t | undefined): Settings_t {
    const { shared, own, linked } = this.state();
    return linked || !item ? shared : (own[item.id] ?? INITIAL_SETTINGS);
  }

  private change(next: (state: State_t) => State_t, tag = ''): void {
    if (!tag || tag !== this.lastTag) {
      const before = this.state();
      this.history.update((list) => [...list, before].slice(-MAX_HISTORY));
    }
    this.lastTag = tag;
    this.state.update(next);
    this.status.set('');
  }

  /** Los cambios seguidos con la misma etiqueta se deshacen de una vez. */
  patch(change: Partial<Settings_t>, tag = ''): void {
    const id = this.current()?.id;
    if (!id) return;
    const next = { ...this.settings(), ...change };
    this.change(
      (state) =>
        state.linked
          ? { ...state, shared: next }
          : { ...state, own: { ...state.own, [id]: next } },
      tag && `${id}:${tag}`
    );
  }

  undo(): void {
    const previous = this.history().at(-1);
    if (!previous) return;
    this.history.update((list) => list.slice(0, -1));
    this.state.set(previous);
    this.lastTag = '';
  }

  toggleLinked(): void {
    const settings = this.settings();
    const ids = this.items().map(({ id }) => id);
    this.change(({ linked }) => ({
      linked: !linked,
      shared: settings,
      own: Object.fromEntries(ids.map((id) => [id, settings]))
    }));
  }

  onBox({ id, rect }: { id: string; rect: Rect_t }): void {
    const item = this.current();
    if (!item) return;
    if (this.task === 'crop') {
      this.patch({ crop: moveCrop(this.settings().crop, rect, item) }, 'crop');
    } else if (this.task === 'hide') {
      this.patchArea(id, rect, 'move');
    } else {
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 2;
      this.patchMark(id, { x, y }, 'move');
    }
  }

  trim(): void {
    const { crop } = this.settings();
    this.patch({ crop: { ...crop, trim: true, ratio: null, output: null } });
  }

  setRatio(ratio: number | null, output: [number, number] | null = null): void {
    const { crop } = this.settings();
    const item = this.current();
    // Al pasar a libre se parte de lo que ya estaba marcado.
    const rect = item ? cropRect(crop, item, this.content()) : crop.rect;
    this.patch({ crop: { ...crop, trim: false, ratio, output, rect } });
  }

  setNetwork(key: string): void {
    const size = this.networks.find((network) => network === key);
    if (!size) return this.setRatio(null);
    const output = NETWORK_SIZES[size];
    return this.setRatio(output[0] / output[1], output);
  }

  setCropSide(side: 'width' | 'height', pixels: number): void {
    const item = this.current();
    if (!item || !(pixels >= 1)) return;
    const { crop } = this.settings();
    const rect = cropRect(crop, item, this.content());
    const value = Math.min(1, pixels / item[side]);
    const next = { ...rect, [side]: value };
    if (crop.ratio && side === 'height') {
      next.width = (value * crop.ratio * item.height) / item.width;
    }
    next.x = Math.min(rect.x, 1 - next.width);
    next.y = Math.min(rect.y, 1 - next.height);
    this.patch({ crop: moveCrop(crop, next, item) }, side);
  }

  turn(by: 1 | 3): void {
    this.setRotate({ turns: (this.settings().rotate.turns + by) % 4 });
  }

  setRotate(change: Partial<Rotate_t>, tag = ''): void {
    this.patch({ rotate: { ...this.settings().rotate, ...change } }, tag);
  }

  setResize(change: Partial<Resize_t>, tag = ''): void {
    this.patch({ resize: { ...this.settings().resize, ...change } }, tag);
  }

  setResizeSide(side: 'width' | 'height', value: number): void {
    const pixels = value >= 1 ? Math.round(value) : null;
    // Con las proporciones bloqueadas manda el último lado que se escribe.
    const other = side === 'width' ? 'height' : 'width';
    const change = { [side]: pixels };
    if (this.settings().resize.locked) change[other] = null;
    this.setResize(change, side);
  }

  toggleLocked(): void {
    const [width, height] = this.resized() ?? [null, null];
    const locked = !this.settings().resize.locked;
    this.setResize({ locked, width, height: locked ? null : height });
  }

  slide(key: (typeof this.sliders)[number], value: number): void {
    this.patch({ adjust: { ...this.settings().adjust, [key]: value } }, key);
  }

  toggleGray(): void {
    const { adjust } = this.settings();
    this.patch({ adjust: { ...adjust, gray: !adjust.gray } });
  }

  resetAdjust(): void {
    this.patch({ adjust: INITIAL_SETTINGS.adjust });
  }

  addArea(rect: Rect_t): void {
    const id = crypto.randomUUID();
    // Las siguientes zonas se ocultan igual que la última.
    const last = this.settings().areas.at(-1);
    const { style = 'pixelate', color = '#000000' } = last ?? {};
    const areas = [...this.settings().areas, { ...rect, id, style, color }];
    this.patch({ areas });
    this.selected.set(id);
  }

  addCenterArea(): void {
    this.addArea({ x: 0.375, y: 0.375, width: 0.25, height: 0.25 });
  }

  patchArea(id: string, change: Partial<Area_t>, tag = ''): void {
    const areas = this.settings().areas.map((area) =>
      area.id === id ? { ...area, ...change } : area
    );
    this.patch({ areas }, tag && `${id}:${tag}`);
  }

  deleteArea(id: string): void {
    const areas = this.settings().areas.filter((area) => area.id !== id);
    this.patch({ areas });
  }

  addMark(change: Partial<Mark_t> = {}): void {
    const id = crypto.randomUUID();
    const mark: Mark_t = {
      id,
      x: 0.5,
      y: 0.5,
      size: 0.1,
      angle: 0,
      opacity: 1,
      tile: false,
      text: this.ui().text.sample,
      color: '#ffffff',
      font: 'sans',
      bold: true,
      logo: null,
      ...change
    };
    this.patch({ marks: [...this.settings().marks, mark] });
    this.selected.set(id);
  }

  async onLogo(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.errors.set([]);
    try {
      const image = fitWithin(await decode(file), 2048);
      const logo = crypto.randomUUID();
      this.logos.update((logos) => new Map(logos).set(logo, image));
      this.addMark({ logo, size: 0.3 });
    } catch (error) {
      this.fail(error, file.name);
    }
  }

  patchMark(id: string, change: Partial<Mark_t>, tag = ''): void {
    const marks = this.settings().marks.map((mark) =>
      mark.id === id ? { ...mark, ...change } : mark
    );
    this.patch({ marks }, tag && `${id}:${tag}`);
  }

  deleteMark(id: string): void {
    const marks = this.settings().marks.filter((mark) => mark.id !== id);
    this.patch({ marks });
  }

  /* ------------------------------------------------------------ preajustes */

  /** Guarda las opciones de la tarea. Con el mismo nombre, las sustituye. */
  savePreset(event: Event, input: HTMLInputElement): void {
    event.preventDefault();
    const name = input.value.trim();
    if (!name || !this.presetKeys) return;
    const settings = this.settings();
    const used = settings.marks.flatMap(({ logo }) => logo ?? []);
    const preset: Preset_t = {
      name,
      task: this.task,
      settings: Object.fromEntries(
        this.presetKeys.map((key) => [key, settings[key]])
      ),
      output: this.output(),
      logos: Object.fromEntries(
        [...this.logos()]
          .filter(([id]) => this.task === 'text' && used.includes(id))
          .map(([id, logo]) => [id, logoToUrl(logo)])
      )
    };
    presets.set([...this.otherPresets(name), preset]);
    input.value = '';
    this.status.set(this.ui().presets.saved(name));
    answerAgent(event, `Preset saved: ${name}`);
  }

  async applyPreset({ settings, output, logos }: Preset_t): Promise<void> {
    const loaded = await Promise.all(
      Object.entries(logos).map(
        async ([id, url]) => [id, await urlToLogo(url)] as const
      )
    );
    this.logos.update((current) => new Map([...current, ...loaded]));
    this.output.set(output);
    if (Object.keys(settings).length) this.patch(settings);
    this.selected.set(settings.marks?.[0]?.id ?? '');
  }

  deletePreset(name: string): void {
    presets.set(this.otherPresets(name));
  }

  private otherPresets(name: string): Preset_t[] {
    return presets
      .value()
      .filter((preset) => preset.task !== this.task || preset.name !== name);
  }

  /* --------------------------------------------------------- quitar el fondo */

  async cut(): Promise<void> {
    const preview = this.preview();
    if (!preview || this.busy()) return;
    this.start(this.ui().removing);
    try {
      await this.maskOf(preview.item, preview.full);
      this.cutting.set(true);
    } catch (error) {
      this.fail(error, preview.item.name);
    }
    this.finish();
    // Mientras tanto se ha podido abrir otra imagen.
    const next = this.preview();
    if (this.cutting() && next && !this.mask() && !this.errors().length) {
      await this.cut();
    }
  }

  private async maskOf(
    { blob }: ImageItem_t,
    canvas: HTMLCanvasElement
  ): Promise<HTMLCanvasElement> {
    const known = this.masks().get(blob);
    if (known) return known;
    const mask = await this.remover.mask(canvas);
    this.masks.update((masks) => new Map(masks).set(blob, mask));
    return mask;
  }

  /* ---------------------------------------------------------------- guardar */

  private typeFor(item: ImageItem_t): OutputType_t {
    const chosen = this.output().type;
    const type = chosen === 'same' ? item.type : chosen;
    const { fill } = this.settingsOf(item).background;
    const transparent = this.task === 'background' && fill === 'transparent';
    // Un fondo transparente en JPG se perdería.
    return transparent && type === 'image/jpeg' ? 'image/png' : type;
  }

  private optionsFor(type: OutputType_t): EncodeOptions_t {
    return { ...this.output(), type };
  }

  setOutput(change: Partial<Output_t>): void {
    this.output.update((output) => ({ ...output, ...change }));
  }

  private async process(item: ImageItem_t, final: boolean): Promise<Result_t> {
    if (this.task === 'metadata') {
      const { width, height, type } = item;
      const clean = await stripHiddenData(item.blob);
      if (clean) return { blob: clean, width, height, type };
    }
    const type = this.typeFor(item);
    const source = await decode(item.blob);
    const mask =
      this.task === 'background' ? await this.maskOf(item, source) : undefined;
    const canvas = applyTask(this.task, source, this.settingsOf(item), {
      logos: this.logos(),
      mask
    });
    // Entre tareas se guarda sin pérdidas, para no comprimir una y otra vez.
    const blob =
      final || this.task === 'convert'
        ? await encode(canvas, this.optionsFor(type))
        : await toPng(canvas);
    return { blob, width: canvas.width, height: canvas.height, type };
  }

  /** Aplica la tarea a cada imagen. Las que fallan se avisan y se saltan. */
  private async processAll(items: ImageItem_t[], final: boolean) {
    const results = new Map<ImageItem_t, Result_t>();
    for (const [i, item] of items.entries()) {
      this.status.set(this.ui().working(i + 1, items.length));
      try {
        results.set(item, await this.process(item, final));
      } catch (error) {
        this.fail(error, item.name);
      }
    }
    return results;
  }

  async download(items: ImageItem_t[]): Promise<void> {
    if (this.busy()) return;
    this.start('');
    let notice = '';
    try {
      const results = await this.processAll(items, true);
      const files = uniqueNames(
        [...results].map(([item, { blob }]) => ({
          name: this.outputName(item, blob.type as OutputType_t),
          blob
        }))
      );
      if (files.length === 1) {
        downloadBlob(files[0].blob, files[0].name);
      } else if (files.length) {
        const contents: { name: string; bytes: Uint8Array }[] = [];
        for (const { name, blob } of files) {
          contents.push({
            name,
            bytes: new Uint8Array(await blob.arrayBuffer())
          });
        }
        const zip = await zipFiles(contents, false);
        const type = 'application/zip';
        const name = `${this.ui().zip}.zip`;
        downloadBlob(new Blob([zip as BlobPart], { type }), name);
      }
      if (files.length) {
        const sum = (blobs: Blob[]) =>
          blobs.reduce((total, { size }) => total + size, 0);
        const before = sum([...results.keys()].map(({ original }) => original));
        const after = sum(files.map(({ blob }) => blob));
        notice = `${this.ui().done} ${this.compareSizes(before, after)}`;
      }
    } catch (error) {
      this.fail(error);
    }
    this.finish(notice);
  }

  /** Deja aplicada esta tarea y vuelve a la lista para elegir otra. */
  async carryOn(): Promise<void> {
    if (this.busy()) return;
    this.start('');
    const results = await this.processAll(this.items(), false);
    if (!this.errors().length) {
      try {
        await this.store.replace(
          new Map([...results].map(([{ id }, result]) => [id, result]))
        );
        this.history.set([]);
        await this.router.navigateByUrl(this.i18n.toolPath('image'));
      } catch (error) {
        this.fail(error);
      }
    }
    this.finish();
  }

  private outputName(item: ImageItem_t, type: OutputType_t): string {
    const extension = EXTENSIONS[type];
    const chosen = this.newName()
      .trim()
      .replace(/[\\/:*?"<>|]/g, '-');
    const items = this.items();
    if (chosen && items.length > 1) {
      const last = this.firstNumber() + items.length - 1;
      const number = this.firstNumber() + items.indexOf(item);
      const digits = Math.max(2, String(last).length);
      return `${chosen}-${String(number).padStart(digits, '0')}.${extension}`;
    }
    if (chosen) return `${chosen}.${extension}`;
    const name = item.name || this.ui().image;
    const suffix = this.task === 'convert' ? '' : `-${this.ui().suffix}`;
    return `${name}${suffix}.${extension}`;
  }

  /* ----------------------------------------------------------------- textos */

  typeLabel(type: OutputType_t): string {
    return type === 'image/webp' ? 'WebP' : EXTENSIONS[type].toUpperCase();
  }

  extension(type: OutputType_t): string {
    return EXTENSIONS[type];
  }

  compareSizes(before: number, after: number): string {
    const change = Math.round((after / before - 1) * 100);
    const sign = change > 0 ? '+' : change < 0 ? '−' : '';
    return this.ui().sizes(
      this.bytes(before),
      this.bytes(after),
      `${sign}${Math.abs(change)} %`
    );
  }

  private bytes(value: number): string {
    const [amount, unit, digits] =
      value < 1e6 ? [value / 1e3, 'kB', 0] : [value / 1e6, 'MB', 1];
    const format = { maximumFractionDigits: value < 1e4 ? 1 : digits };
    return `${amount.toLocaleString(this.i18n.lang(), format)} ${unit}`;
  }

  private start(status: string): void {
    this.busy.set(true);
    this.status.set(status);
    this.errors.set([]);
  }

  private finish(status = ''): void {
    this.busy.set(false);
    this.status.set(status);
  }

  private fail(error: unknown, name = ''): void {
    const code: ImageErrorCode_t =
      error instanceof ImageToolError ? error.code : 'export';
    const text = this.ui().errors[code];
    this.errors.update((list) => [...list, name ? `«${name}» ${text}` : text]);
  }
}

/** Dos archivos con el mismo nombre se pisarían dentro del ZIP. */
function uniqueNames<T extends { name: string }>(files: T[]): T[] {
  const used = new Set<string>();
  return files.map((file) => {
    let name = file.name;
    for (let n = 2; used.has(name.toLowerCase()); n++) {
      name = file.name.replace(/(\.[^.]+)$/, `-${n}$1`);
    }
    used.add(name.toLowerCase());
    return { ...file, name };
  });
}
