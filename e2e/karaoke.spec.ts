import type { Page } from '@playwright/test';
import { downloaded, expect, test } from './test';

const PAGE = '/herramientas/juegos/karaoke/';
const RATE = 16_000;

/** Un WAV con un tono por canal, o en silencio si la frecuencia es 0. */
function wav(seconds: number, ...channels: number[]): Buffer {
  const frames = seconds * RATE;
  const size = frames * channels.length * 2;
  const data = Buffer.alloc(44 + size);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + size, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20);
  data.writeUInt16LE(channels.length, 22);
  data.writeUInt32LE(RATE, 24);
  data.writeUInt32LE(RATE * channels.length * 2, 28);
  data.writeUInt16LE(channels.length * 2, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(size, 40);
  for (let i = 0; i < frames; i++)
    channels.forEach((hertz, channel) => {
      const value = Math.sin((2 * Math.PI * hertz * i) / RATE) * 12_000;
      data.writeInt16LE(
        Math.round(value),
        44 + 2 * (i * channels.length + channel)
      );
    });
  return data;
}

/** Cuatro segundos en los que toca cantar un do (la nota 0). */
const ULTRASTAR = [
  '#TITLE:Canción de prueba',
  '#BPM:60',
  '#GAP:0',
  ': 0 4 0 Do',
  ': 4 4 0 ~o',
  '- 8',
  ': 8 4 0 otro',
  ': 12 4 0  do',
  'E'
].join('\n');

/** Un micrófono que da siempre el mismo tono, y un medidor de lo que se oye. */
async function fakeAudio(page: Page, hertz: number) {
  await page.addInitScript((frequency) => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      const output = context.createMediaStreamDestination();
      const gain = new GainNode(context, { gain: 0.3 });
      const tone = new OscillatorNode(context, { frequency });
      tone.connect(gain).connect(output);
      tone.start();
      return output.stream;
    };
    type Connect_t = (this: AudioNode, ...args: unknown[]) => AudioNode;
    const connect = AudioNode.prototype.connect as Connect_t;
    const meters = new Map<BaseAudioContext, AnalyserNode>();
    const spy: Connect_t = function (...args) {
      const [target] = args;
      if (target instanceof AudioDestinationNode) {
        const { context } = target;
        if (!meters.has(context))
          meters.set(context, new AnalyserNode(context, { fftSize: 8192 }));
        connect.call(this, meters.get(context));
      }
      return connect.apply(this, args);
    };
    AudioNode.prototype.connect = spy as typeof AudioNode.prototype.connect;
    Object.assign(window, {
      nnHeard: () =>
        Math.max(
          0,
          ...[...meters.values()].map((meter) => {
            const samples = new Float32Array(meter.fftSize);
            meter.getFloatTimeDomainData(samples);
            return Math.max(...samples);
          })
        )
    });
  }, hertz);
}

/** El volumen de lo que sale por los altavoces. */
const heard = (page: Page) =>
  page.evaluate(() => (window as unknown as { nnHeard(): number }).nnHeard());

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });

/** Abre una canción, con su letra si la tiene. */
const open = (page: Page, song: Buffer, name?: string, lyrics = '') =>
  page
    .locator('#karaoke-files')
    .setInputFiles([
      { name: 'cancion.wav', mimeType: 'audio/wav', buffer: song },
      ...(name
        ? [{ name, mimeType: 'text/plain', buffer: Buffer.from(lyrics) }]
        : [])
    ]);

async function connect(page: Page) {
  await button(page, 'Conectar el micrófono').click();
  await expect(button(page, 'Desconectar')).toBeVisible();
}

// El do central es 261,63 Hz. Cantado una octava más abajo vale igual.
for (const [name, hertz, min, max] of [
  ['afinado', 130.81, 8500, 10_000],
  ['desafinado', 370, 0, 0]
] as const) {
  test(`karaoke: puntúa lo que se canta ${name}`, async ({ page }) => {
    await fakeAudio(page, hertz);
    await page.goto(PAGE);
    await open(page, wav(5, 0), 'cancion.txt', ULTRASTAR);
    await expect(page.locator('.song')).toHaveText('Canción de prueba');
    await connect(page);
    await button(page, 'Reproducir').click();
    await expect(page.locator('.line')).toHaveText('otro do');
    await expect(button(page, 'Cantar otra vez')).toBeVisible();
    const points = Number(await page.locator('.total strong').textContent());
    expect(points).toBeGreaterThanOrEqual(min);
    expect(points).toBeLessThanOrEqual(max);
  });
}

test('karaoke: sigue una letra LRC y cuenta los versos cantados', async ({
  page
}) => {
  await fakeAudio(page, 220);
  await page.goto(PAGE);
  await open(
    page,
    wav(3, 0),
    'letra.lrc',
    '[ti:Mi tema]\n[00:00.20]Primer verso\n[00:01.50]Segundo <00:02.00>verso\n[00:02.80]\n'
  );
  await expect(page.locator('.song')).toHaveText('Mi tema');
  await expect(page.locator('.line')).toHaveText('Primer verso');
  await expect(page.locator('.next')).toHaveText('Segundo verso');
  await connect(page);
  await page.getByLabel('Posición en la canción').fill('1.7');
  await expect(page.locator('.line')).toHaveText('Segundo verso');
  // Con la letra un segundo más tarde, vuelve a tocar el primero.
  await page.getByLabel(/Retrasar o adelantar/).fill('1');
  await expect(page.locator('.line')).toHaveText('Primer verso');
  await page.getByLabel(/Retrasar o adelantar/).fill('0');
  await button(page, 'Volver al principio').click();
  await button(page, 'Reproducir').click();
  await expect(page.locator('.total')).toHaveText('2 de 2 versos cantados');
});

test('karaoke: marca los tiempos de una letra y la guarda en LRC', async ({
  page
}) => {
  await page.goto(PAGE);
  await open(page, wav(20, 0));
  await page.locator('summary', { hasText: 'Pegar la letra' }).click();
  await page.locator('#karaoke-lyrics').fill('Uno\n\nDos');
  await button(page, 'Usar esta letra').click();
  await button(page, 'Reproducir').click();
  await expect(page.locator('.line')).toHaveText('Uno');
  await button(page, 'Ahora').click();
  await expect(page.locator('.line')).toHaveText('Dos');
  await page.waitForTimeout(1000);
  await button(page, 'Ahora').click();
  const { name, data } = await downloaded(page, () =>
    button(page, 'Guardar la letra en LRC').click()
  );
  expect(name).toBe('cancion.lrc');
  const times = [...data.toString().matchAll(/\[00:(\d\d\.\d\d)\](\w+)/g)];
  expect(times.map(([, , text]) => text)).toEqual(['Uno', 'Dos']);
  const gap = Number(times[1][1]) - Number(times[0][1]);
  expect(gap).toBeGreaterThan(0.9);
  expect(gap).toBeLessThan(4);
});

test('karaoke: la voz solo se oye si se activa, y se atenúa la original', async ({
  page
}) => {
  await fakeAudio(page, 220);
  await page.goto(PAGE);
  // El mismo tono en los dos canales, como la voz de una canción.
  await open(page, wav(30, 1000, 1000));
  await connect(page);
  await page.waitForTimeout(300);
  expect(await heard(page)).toBeLessThan(0.001);
  await page.getByLabel('Oír mi voz por los altavoces').check();
  await expect.poll(() => heard(page)).toBeGreaterThan(0.1);
  await button(page, 'Desconectar').click();
  await expect.poll(() => heard(page)).toBeLessThan(0.001);

  await button(page, 'Reproducir').click();
  await expect.poll(() => heard(page)).toBeGreaterThan(0.2);
  await page.getByLabel('Atenuar la voz original').check();
  await expect.poll(() => heard(page)).toBeLessThan(0.03);
});

test('karaoke: las canciones de prueba suenan y van con su letra', async ({
  page
}) => {
  await page.goto('/en/tools/games/');
  await expect(page.locator('.card', { hasText: 'Trastea' })).toHaveAttribute(
    'href',
    'https://nonodev96.github.io/clone-hero-godot/'
  );
  await page.locator('.card', { hasText: 'Karaoke' }).click();
  await button(page, 'Brother John').click();
  await expect(page.locator('.line')).toHaveText('Are you sleeping?');
  await button(page, 'Twinkle, Twinkle, Little Star').click();
  await expect(page.locator('.line')).toHaveText(
    'Twinkle, twinkle, little star,'
  );
  const loudest = await page.locator('video').evaluate(async (video) => {
    const song = await fetch((video as HTMLVideoElement).src);
    const context = new OfflineAudioContext(1, 1, 22_050);
    const audio = await context.decodeAudioData(await song.arrayBuffer());
    return audio.getChannelData(0).reduce((a, b) => Math.max(a, b), 0);
  });
  expect(loudest).toBeGreaterThan(0.3);
  expect(loudest).toBeLessThan(0.99);
});

test('karaoke: avisa si no hay micrófono o no se entiende el archivo', async ({
  page
}) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException('', 'NotFoundError');
    };
  });
  await page.goto(PAGE);
  await button(page, 'Conectar el micrófono').click();
  await expect(
    page.getByText('No se encuentra ningún micrófono')
  ).toBeVisible();
  await page.locator('#karaoke-files').setInputFiles({
    name: 'foto.png',
    mimeType: 'image/png',
    buffer: Buffer.from('x')
  });
  await expect(page.getByText('no es un audio, un vídeo ni')).toBeVisible();
});
