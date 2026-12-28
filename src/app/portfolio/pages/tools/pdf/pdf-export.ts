import {
  concatTransformationMatrix,
  decodePDFRawStream,
  degrees,
  drawObject,
  PDFAcroButton,
  PDFArray,
  PDFButton,
  PDFCheckBox,
  PDFContentStream,
  PDFDict,
  PDFDocument,
  PDFDropdown,
  type PDFFont,
  type PDFImage,
  PDFName,
  PDFNumber,
  PDFOptionList,
  type PDFPage,
  PDFRadioGroup,
  PDFRawStream,
  PDFRef,
  PDFSignature,
  PDFStream,
  PDFTextField,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  StandardFonts
} from 'pdf-lib';

import {
  cropArea,
  type Decor_t,
  pageMarks,
  type TextMark_t,
  viewToPdf
} from './marks';
import {
  type FormValues_t,
  LINE_HEIGHT,
  type PdfImage_t,
  type PdfMetadata_t,
  type PdfPage_t,
  PdfToolError,
  type Stamp_t
} from './pdf.types';

/** A4 en puntos. */
export const A4: [number, number] = [595.28, 841.89];
/** Tipografía con alfabeto latino completo, griego y cirílico (SIL OFL). */
const UNICODE_FONT = 'assets/pdfjs/standard_fonts/LiberationSans-Regular.ttf';

export interface ExportInput_t {
  /** Páginas del resultado, en orden. */
  pages: PdfPage_t[];
  sources: ReadonlyMap<
    string,
    { name: string; bytes: Uint8Array; kind: string }
  >;
  stamps: Stamp_t[];
  images: ReadonlyMap<string, PdfImage_t>;
  forms: FormValues_t;
  /** Convierte los formularios en contenido fijo. */
  flatten: boolean;
  /** Empieza de cero: no conserva nada del documento original salvo sus páginas. */
  fresh: boolean;
  decor: Decor_t;
  /** Sustituye a todos los metadatos del documento. */
  metadata: PdfMetadata_t | null;
}

/** Comprueba que pdf-lib puede trabajar con el PDF y devuelve cuántas páginas ve. */
export async function checkPdf(bytes: Uint8Array): Promise<number> {
  return (await load(bytes)).getPageCount();
}

async function load(bytes: Uint8Array): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (error) {
    // Los errores de pdf-lib no conservan su clase, solo el mensaje.
    throw new PdfToolError(
      /encrypted/i.test((error as Error)?.message) ? 'protected' : 'unreadable'
    );
  }
}

export async function blankPdf(size = A4): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.addPage(size);
  return pdf.save();
}

/** PDF de una página con la imagen a sangre y el lado largo de un A4. */
export async function imagePdf(image: PdfImage_t): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const scale = A4[1] / Math.max(image.width, image.height);
  const size = { width: image.width * scale, height: image.height * scale };
  pdf
    .addPage([size.width, size.height])
    .drawImage(await embedImage(pdf, image), { x: 0, y: 0, ...size });
  return pdf.save();
}

function embedImage(pdf: PDFDocument, image: PdfImage_t): Promise<PDFImage> {
  return image.format === 'png'
    ? pdf.embedPng(image.bytes)
    : pdf.embedJpg(image.bytes);
}

/**
 * Monta el PDF final. Si el resultado conserva todas las páginas de un PDF, se
 * parte de él y se mantienen su formulario, su índice y sus metadatos. Lo demás
 * se copia página a página, con los formularios convertidos en contenido fijo:
 * así tampoco queda dentro del archivo nada de las páginas descartadas.
 */
export async function buildPdf(input: ExportInput_t): Promise<Uint8Array> {
  const used = new Map<string, number[]>();
  for (const page of input.pages) {
    const indices = used.get(page.sourceId);
    if (indices) indices.push(page.index);
    else used.set(page.sourceId, [page.index]);
  }

  const docs = new Map<string, PDFDocument>();
  for (const id of used.keys()) {
    const source = input.sources.get(id);
    if (!source) throw new PdfToolError('export');
    docs.set(id, await load(source.bytes));
  }

  const complete = [...used.keys()].filter(
    (id) =>
      input.sources.get(id)?.kind === 'pdf' &&
      used.get(id)?.length === docs.get(id)?.getPageCount()
  );
  const baseId = input.fresh
    ? ''
    : (complete.find((id) => hasForm(docs.get(id))) ?? complete[0]);
  const output = docs.get(baseId) ?? (await PDFDocument.create());

  const placed = new Map<string, PDFPage>();
  for (const [id, doc] of docs) {
    const indices = used.get(id) ?? [];
    const flatten = id !== baseId || input.flatten;
    await fillForm(doc, input.forms[id], flatten);
    if (flatten) flattenForm(doc);
    if (id !== baseId) {
      for (const i of indices) {
        detachPage(doc.getPage(i));
        pruneResources(doc.getPage(i));
      }
    }
    const pages =
      id === baseId
        ? indices.map((i) => doc.getPage(i))
        : await output.copyPages(doc, indices);
    indices.forEach((index, i) => placed.set(`${id}:${index}`, pages[i]));
  }

  const result = input.pages.map((page) => {
    const target = placed.get(`${page.sourceId}:${page.index}`) as PDFPage;
    if (page.rotation) {
      target.setRotation(
        degrees((target.getRotation().angle + page.rotation) % 360)
      );
    }
    return { page, target };
  });

  const fonts = new FontPicker(output);
  const images = new Map<string, PDFImage>();
  for (const [index, { page, target }] of result.entries()) {
    for (const stamp of input.stamps.filter((s) => s.pageId === page.id)) {
      await drawStamp(output, target, stamp, input.images, images, fonts);
    }
    const geometry = { box: visibleBox(target), rotation: rotationOf(target) };
    const marks = pageMarks(geometry, index, result.length, input.decor);
    for (const mark of marks) await drawMark(target, mark, fonts);
    const area = cropArea(geometry, page.id, input.decor.crop);
    if (area) {
      const [ax, ay] = viewToPdf(geometry, area.x, area.y);
      const [bx, by] = viewToPdf(
        geometry,
        area.x + area.width,
        area.y + area.height
      );
      target.setCropBox(
        Math.min(ax, bx),
        Math.min(ay, by),
        Math.abs(bx - ax),
        Math.abs(by - ay)
      );
    }
  }

  setPageOrder(
    output,
    result.map(({ target }) => target)
  );
  if (input.metadata) setMetadata(output, input.metadata);
  return output.save({ updateFieldAppearances: false, addDefaultPage: false });
}

/** Sustituye páginas por su imagen, sin dejar en el archivo las originales. */
export async function replacePages(
  bytes: Uint8Array,
  replacements: ReadonlyMap<
    number,
    { jpeg: Uint8Array; width: number; height: number }
  >
): Promise<Uint8Array> {
  const source = await load(bytes);
  const output = await PDFDocument.create();
  const kept = source.getPageIndices().filter((i) => !replacements.has(i));
  for (const i of kept) {
    detachPage(source.getPage(i));
    // Sin saber qué recursos usa la página podría quedar dentro algo censurado.
    if (!pruneResources(source.getPage(i))) throw new PdfToolError('export');
  }
  const copies = await output.copyPages(source, kept);
  for (const i of source.getPageIndices()) {
    const image = replacements.get(i);
    if (!image) {
      output.addPage(copies[kept.indexOf(i)]);
      continue;
    }
    const { width, height } = image;
    output
      .addPage([width, height])
      .drawImage(await output.embedJpg(image.jpeg), {
        x: 0,
        y: 0,
        width,
        height
      });
  }
  return output.save({ updateFieldAppearances: false });
}

/* ------------------------------------------------------------ añadidos */

async function drawMark(
  page: PDFPage,
  mark: TextMark_t,
  fonts: FontPicker
): Promise<void> {
  const font = await fonts.for(mark.text);
  const back =
    font.widthOfTextAtSize(mark.text, mark.size) *
    { start: 0, middle: 0.5, end: 1 }[mark.anchor];
  const a = (mark.angle * Math.PI) / 180;
  page.drawText(mark.text, {
    x: mark.x - back * Math.cos(a),
    y: mark.y - back * Math.sin(a),
    rotate: degrees(mark.angle),
    font,
    size: mark.size,
    color: hexColor(mark.color),
    opacity: mark.opacity
  });
}

function rotationOf(page: PDFPage): number {
  return ((page.getRotation().angle % 360) + 360) % 360;
}

/** La parte de la página que enseñan los lectores: CropBox dentro de MediaBox. */
function visibleBox(page: PDFPage): number[] {
  const media = page.getMediaBox();
  const crop = page.getCropBox();
  const box = [
    Math.max(media.x, crop.x),
    Math.max(media.y, crop.y),
    Math.min(media.x + media.width, crop.x + crop.width),
    Math.min(media.y + media.height, crop.y + crop.height)
  ];
  return box[2] > box[0] && box[3] > box[1]
    ? box
    : [media.x, media.y, media.x + media.width, media.y + media.height];
}

async function drawStamp(
  pdf: PDFDocument,
  page: PDFPage,
  stamp: Stamp_t,
  images: ReadonlyMap<string, PdfImage_t>,
  embedded: Map<string, PDFImage>,
  fonts: FontPicker
): Promise<void> {
  const at = { x: stamp.x, y: stamp.y, rotate: degrees(stamp.angle) };
  if (stamp.type === 'text') {
    if (!stamp.text.trim()) return;
    page.drawText(stamp.text, {
      ...at,
      font: await fonts.for(stamp.text),
      size: stamp.size,
      lineHeight: stamp.size * LINE_HEIGHT,
      color: hexColor(stamp.color)
    });
    return;
  }
  if (stamp.type === 'box') return; // Se aplica después, ver replacePages().
  let image = embedded.get(stamp.imageId);
  if (!image) {
    const data = images.get(stamp.imageId);
    if (!data) throw new PdfToolError('export');
    image = await embedImage(pdf, data);
    embedded.set(stamp.imageId, image);
  }
  page.drawImage(image, { ...at, width: stamp.width, height: stamp.height });
}

function hexColor(hex: string) {
  const [r, g, b] = [1, 3, 5].map(
    (i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255
  );
  return rgb(r, g, b);
}

/**
 * Helvetica, que no ocupa nada porque la trae cualquier lector, solo cubre
 * WinAnsi. Para lo demás se incrusta una tipografía con más alfabetos.
 */
class FontPicker {
  private helvetica?: PDFFont;
  private unicode?: PDFFont;

  constructor(private readonly pdf: PDFDocument) {}

  async for(text: string): Promise<PDFFont> {
    this.helvetica ??= await this.pdf.embedFont(StandardFonts.Helvetica);
    if (!missingCharacters(this.helvetica, text)) return this.helvetica;
    if (!this.unicode) {
      const [{ default: fontkit }, response] = await Promise.all([
        import('@pdf-lib/fontkit'),
        fetch(new URL(UNICODE_FONT, document.baseURI))
      ]);
      if (!response.ok) throw new PdfToolError('export');
      this.pdf.registerFontkit(fontkit);
      this.unicode = await this.pdf.embedFont(await response.arrayBuffer());
    }
    const missing = missingCharacters(this.unicode, text);
    if (missing) throw new PdfToolError('characters', missing);
    return this.unicode;
  }
}

function missingCharacters(font: PDFFont, text: string): string {
  const known = new Set(font.getCharacterSet());
  const missing = [...text].filter(
    (char) =>
      !/[\n\r\t\f\v]/.test(char) && !known.has(char.codePointAt(0) as number)
  );
  return [...new Set(missing)].join(' ');
}

/* --------------------------------------------------------- formularios */

const N = (name: string): PDFName => PDFName.of(name);

function hasForm(pdf?: PDFDocument): boolean {
  const form = pdf?.catalog.lookup(N('AcroForm'));
  if (!(form instanceof PDFDict)) return false;
  const fields = form.lookup(N('Fields'));
  return fields instanceof PDFArray && fields.size() > 0;
}

async function fillForm(
  pdf: PDFDocument,
  values: Record<string, string> = {},
  flatten: boolean
): Promise<void> {
  const entries = Object.entries(values);
  if (!hasForm(pdf) || (!entries.length && !flatten)) return;
  const form = pdf.getForm();
  const afterDrawing: (() => void)[] = [];

  for (const [name, value] of entries) {
    const field = form.getFieldMaybe(name);
    if (field instanceof PDFTextField) {
      field.setText(value || undefined);
    } else if (field instanceof PDFCheckBox || field instanceof PDFRadioGroup) {
      setButton(field.acroField, value);
    } else if (field instanceof PDFDropdown || field instanceof PDFOptionList) {
      const { acroField } = field;
      const option = acroField
        .getOptions()
        .find((o) => o.value.decodeText() === value);
      if (option) {
        field.select((option.display ?? option.value).decodeText());
        // pdf-lib guarda el texto visible, pero el valor del campo es el otro.
        afterDrawing.push(() => acroField.dict.set(N('V'), option.value));
      } else {
        field.clear();
      }
    }
  }

  const texts = form
    .getFields()
    .filter(
      (field) =>
        !(
          field instanceof PDFButton ||
          field instanceof PDFSignature ||
          field instanceof PDFCheckBox ||
          field instanceof PDFRadioGroup
        ) && field.needsAppearancesUpdate()
    )
    .map((field) =>
      field instanceof PDFTextField
        ? (field.getText() ?? '')
        : field instanceof PDFDropdown || field instanceof PDFOptionList
          ? field.getOptions().join('')
          : ''
    );
  form.updateFieldAppearances(await new FontPicker(pdf).for(texts.join('')));
  for (const run of afterDrawing) run();
}

/** Marca la casilla u opción con ese valor y desmarca las demás del campo. */
function setButton(button: PDFAcroButton, value: string): void {
  const widgets = button.getWidgets();
  const exported = button.getExportValues();
  const chosen = widgets.find(
    (widget, i) =>
      exported?.[i]?.decodeText() === value ||
      widget.getOnValue()?.decodeText() === value
  );
  const on = chosen?.getOnValue() ?? N('Off');
  button.dict.set(N('V'), on);
  for (const widget of widgets) {
    widget.setAppearanceState(widget.getOnValue() === on ? on : N('Off'));
  }
}

const HIDDEN_FLAGS = 0b100010; // Hidden y NoView

/** Dibuja la apariencia de cada campo en su página y quita el formulario. */
function flattenForm(pdf: PDFDocument): void {
  for (const page of pdf.getPages()) {
    filterAnnotations(page, (annotation) => {
      if (annotation.lookup(N('Subtype')) !== N('Widget')) return true;
      const flags = annotation.lookup(N('F'));
      const hidden =
        flags instanceof PDFNumber && (flags.asNumber() & HIDDEN_FLAGS) !== 0;
      if (!hidden) drawAppearance(page, annotation);
      return false;
    });
  }
  pdf.catalog.delete(N('AcroForm'));
}

function drawAppearance(page: PDFPage, widget: PDFDict): void {
  const { context } = page.doc;
  const states = widget.lookup(N('AP'));
  if (!(states instanceof PDFDict)) return;
  let ref = states.get(N('N'));
  let form = context.lookup(ref);
  if (form instanceof PDFDict) {
    const state = widget.lookup(N('AS'));
    ref = state instanceof PDFName ? form.get(state) : undefined;
    form = context.lookup(ref);
  }
  if (!(ref instanceof PDFRef) || !(form instanceof PDFStream)) return;

  // Algoritmo 8.1 de la especificación: encaja la caja de la apariencia,
  // transformada por su matriz, en el rectángulo del campo.
  const rect = numbers(widget.lookup(N('Rect')), 4);
  const box = numbers(form.dict.lookup(N('BBox')), 4);
  if (!rect || !box) return;
  const [a, b, c, d, e, f] = numbers(form.dict.lookup(N('Matrix')), 6) ?? [
    1, 0, 0, 1, 0, 0
  ];
  const corners = [
    [box[0], box[1]],
    [box[2], box[1]],
    [box[0], box[3]],
    [box[2], box[3]]
  ].map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]);
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  const [left, bottom] = [Math.min(...xs), Math.min(...ys)];
  const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - bottom];
  if (!width || !height) return;
  const scaleX = Math.abs(rect[2] - rect[0]) / width;
  const scaleY = Math.abs(rect[3] - rect[1]) / height;

  // Algunos generadores no marcan la apariencia como XObject de formulario.
  form.dict.set(N('Type'), N('XObject'));
  form.dict.set(N('Subtype'), N('Form'));
  page.pushOperators(
    pushGraphicsState(),
    concatTransformationMatrix(
      scaleX,
      0,
      0,
      scaleY,
      Math.min(rect[0], rect[2]) - left * scaleX,
      Math.min(rect[1], rect[3]) - bottom * scaleY
    ),
    drawObject(page.node.newXObject('Campo', ref)),
    popGraphicsState()
  );
}

function numbers(value: unknown, length: number): number[] | null {
  if (!(value instanceof PDFArray) || value.size() !== length) return null;
  const list = Array.from({ length }, (_, i) => value.lookup(i));
  return list.every((n) => n instanceof PDFNumber)
    ? list.map((n) => (n as PDFNumber).asNumber())
    : null;
}

/* ------------------------------------------------------------- páginas */

/**
 * Quita de una página lo que apunta a otras (enlaces internos, hilos de
 * lectura), porque pdf-lib las copiaría enteras aunque no estén en el resultado.
 */
function detachPage(page: PDFPage): void {
  for (const key of ['AA', 'B', 'Metadata', 'PieceInfo']) {
    page.node.delete(N(key));
  }
  filterAnnotations(page, (annotation) => {
    const action = annotation.lookup(N('A'));
    const external =
      action instanceof PDFDict && action.lookup(N('S')) === N('URI');
    if (annotation.lookup(N('Subtype')) === N('Link') && !external) {
      return false;
    }
    if (external) (action as PDFDict).delete(N('Next'));
    else annotation.delete(N('A'));
    for (const key of ['P', 'AA', 'Dest', 'PA']) annotation.delete(N(key));
    return true;
  });
}

function filterAnnotations(
  page: PDFPage,
  keep: (annotation: PDFDict) => boolean
): void {
  const list = page.node.lookup(N('Annots'));
  if (!(list instanceof PDFArray)) return;
  const kept = page.doc.context.obj([]) as PDFArray;
  for (let i = 0; i < list.size(); i++) {
    const annotation = list.lookup(i);
    if (annotation instanceof PDFDict && keep(annotation)) {
      kept.push(list.get(i));
    }
  }
  page.node.set(N('Annots'), kept);
}

/** Deja en el documento justo estas páginas, en este orden. */
function setPageOrder(pdf: PDFDocument, pages: PDFPage[]): void {
  const root = pdf.catalog.Pages();
  const rootRef = pdf.catalog.get(N('Pages')) as PDFRef;
  const inherited = ['Resources', 'MediaBox', 'CropBox', 'Rotate'].map(N);
  for (const { node } of pages) {
    // Lo que heredaba de su rama del árbol pasa a la propia página.
    for (const key of inherited) {
      const value = node.getInheritableAttribute(key);
      if (value && !node.get(key)) node.set(key, value);
    }
  }
  for (const { node } of pages) node.set(N('Parent'), rootRef);
  for (const key of inherited) root.delete(key);
  root.set(N('Kids'), pdf.context.obj(pages.map(({ ref }) => ref)));
  root.set(N('Count'), PDFNumber.of(pages.length));
}

/**
 * Muchos programas dan a todas las páginas la misma lista de recursos. Se
 * quitan los que esta página no usa, para no llevarse las imágenes de otras.
 * Devuelve false si no se puede leer el contenido, y entonces no toca nada.
 */
function pruneResources(page: PDFPage): boolean {
  const contents = page.node.lookup(N('Contents'));
  const streams =
    contents instanceof PDFArray
      ? Array.from({ length: contents.size() }, (_, i) => contents.lookup(i))
      : [contents];
  const resources = page.node.Resources();
  if (!resources || !contents) return true;
  const used = usedResources(resources, streams, new Set());
  if (used) page.node.set(N('Resources'), used);
  return !!used;
}

function usedResources(
  resources: PDFDict,
  streams: unknown[],
  visited: Set<unknown>
): PDFDict | null {
  const names = new Set<PDFName>();
  // Un formulario sin recursos propios usa los de quien lo dibuja.
  const objects = resources.lookup(N('XObject'));
  const borrowing =
    objects instanceof PDFDict
      ? objects
          .keys()
          .map((name) => objects.lookup(name))
          .filter((o) => o instanceof PDFStream && borrowsResources(o))
      : [];
  for (const stream of [...streams, ...borrowing]) {
    const content = decode(stream);
    if (content === null) return null;
    for (const [, name] of content.matchAll(/\/([^\s/<>[\](){}%]+)/g)) {
      names.add(N(name));
    }
  }
  const result = resources.clone();
  for (const category of ['XObject', 'Pattern', 'ExtGState']) {
    const dict = resources.lookup(N(category));
    if (!(dict instanceof PDFDict)) continue;
    const used = dict.clone();
    for (const name of dict.keys()) {
      if (!names.has(name)) {
        used.delete(name);
        continue;
      }
      const form = dict.lookup(name);
      if (!(form instanceof PDFStream) || visited.has(form)) continue;
      visited.add(form);
      const own = form.dict.lookup(N('Resources'));
      if (own instanceof PDFDict) {
        const inner = usedResources(own, [form], visited);
        if (!inner) return null;
        form.dict.set(N('Resources'), inner);
      }
    }
    result.set(N(category), used);
  }
  return result;
}

function borrowsResources(stream: PDFStream): boolean {
  return (
    stream.dict.lookup(N('Subtype')) === N('Form') &&
    !stream.dict.has(N('Resources'))
  );
}

function decode(stream: unknown): string | null {
  try {
    const bytes =
      stream instanceof PDFRawStream
        ? decodePDFRawStream(stream).decode()
        : stream instanceof PDFContentStream
          ? stream.getUnencodedContents()
          : null;
    return bytes && new TextDecoder('latin1').decode(bytes);
  } catch {
    return null;
  }
}

/* ----------------------------------------------------------- metadatos */

export async function readMetadata(bytes: Uint8Array): Promise<PdfMetadata_t> {
  const pdf = await load(bytes);
  const read = (get: () => string | Date | undefined): string => {
    try {
      const value = get();
      return value instanceof Date ? value.toISOString() : (value ?? '');
    } catch {
      return ''; // Valor con un tipo que no toca o fecha imposible.
    }
  };
  return {
    title: read(() => pdf.getTitle()),
    author: read(() => pdf.getAuthor()),
    subject: read(() => pdf.getSubject()),
    keywords: read(() => pdf.getKeywords()),
    creator: read(() => pdf.getCreator()),
    producer: read(() => pdf.getProducer()),
    created: read(() => pdf.getCreationDate()),
    modified: read(() => pdf.getModificationDate())
  };
}

function setMetadata(pdf: PDFDocument, data: PdfMetadata_t): void {
  const { context, catalog } = pdf;
  // El bloque XMP repite estos datos: si se dejara, se contradirían.
  for (const ref of [context.trailerInfo.Info, catalog.get(N('Metadata'))]) {
    if (ref instanceof PDFRef) context.delete(ref);
  }
  context.trailerInfo.Info = undefined;
  catalog.delete(N('Metadata'));
  catalog.delete(N('PieceInfo'));
  for (const page of pdf.getPages()) {
    for (const key of ['Metadata', 'PieceInfo', 'LastModified']) {
      const ref = page.node.get(N(key));
      if (ref instanceof PDFRef) context.delete(ref);
      page.node.delete(N(key));
    }
  }
  if (data.title) pdf.setTitle(data.title);
  if (data.author) pdf.setAuthor(data.author);
  if (data.subject) pdf.setSubject(data.subject);
  if (data.keywords) pdf.setKeywords([data.keywords]);
  if (data.creator) pdf.setCreator(data.creator);
  if (data.producer) pdf.setProducer(data.producer);
  if (data.created) pdf.setCreationDate(new Date(data.created));
  if (data.modified) pdf.setModificationDate(new Date(data.modified));
}
