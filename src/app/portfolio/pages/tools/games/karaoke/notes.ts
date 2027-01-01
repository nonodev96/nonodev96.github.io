import type { Line_t } from './lyrics';
import { nearOctave } from './pitch';

/** Una nota cantada en un momento de la canción. */
export interface Sung_t {
  time: number;
  note: number;
}

const BAR = 10;

/** Dibuja las notas de un verso y, encima, lo que se está cantando. */
export function drawNotes(
  canvas: HTMLCanvasElement,
  line: Line_t | undefined,
  sung: readonly Sung_t[],
  time: number
): void {
  const ratio = window.devicePixelRatio || 1;
  const { clientWidth: width, clientHeight: height } = canvas;
  const [pixelsWide, pixelsHigh] = [width, height].map((side) =>
    Math.round(side * ratio)
  );
  if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
  if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
  const context = canvas.getContext('2d')!;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  const notes = line?.words.filter(({ note }) => note !== undefined) ?? [];
  if (!line || !notes.length) return;

  const style = getComputedStyle(canvas);
  const color = (name: string) => style.getPropertyValue(`--swiss-${name}`);
  const pitches = notes.map(({ note }) => note!);
  const low = Math.min(...pitches) - 3;
  const high = Math.max(...pitches) + 3;
  const x = (at: number) =>
    ((at - line.start) / (line.end - line.start)) * width;
  const y = (note: number) =>
    height - BAR - ((note - low) / (high - low)) * (height - 2 * BAR);

  for (const { start, end, note, golden } of notes) {
    context.fillStyle = color(golden ? 'tan' : 'line');
    context.fillRect(x(start), y(note!) - BAR / 2, x(end) - x(start), BAR);
  }

  context.lineWidth = 4;
  context.lineCap = 'round';
  let last: { x: number; y: number; time: number } | null = null;
  for (const { time: at, note } of sung) {
    if (at < line.start || at > line.end) continue;
    const word = notes.find(({ end }) => at < end) ?? notes[notes.length - 1];
    const near = nearOctave(note, word.note!);
    const point = {
      x: x(at),
      y: Math.min(height - 2, Math.max(2, y(near))),
      time: at
    };
    // Verde si va afinado y rojo si no.
    context.strokeStyle = color(
      Math.abs(near - word.note!) <= 1 ? 'added-ink' : 'error'
    );
    context.beginPath();
    const isNext = last && at > last.time && at - last.time < 0.1;
    context.moveTo(isNext ? last!.x : point.x, isNext ? last!.y : point.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    last = point;
  }

  if (time >= line.start && time <= line.end) {
    context.fillStyle = color('ink');
    context.fillRect(x(time) - 1, 0, 2, height);
  }
}
