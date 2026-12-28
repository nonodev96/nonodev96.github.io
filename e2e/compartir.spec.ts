import type {
  Browser,
  BrowserContext,
  Page,
  WebSocketRoute
} from '@playwright/test';
import jsQR from 'jsqr';
import { downloaded, expect, readImage, test } from './test';

const URL_ES = '/herramientas/compartir-archivos/';

/** Un segundo dispositivo: otro navegador, sin nada en común con el primero. */
async function secondDevice(
  browser: Browser,
  setup?: (context: BrowserContext) => Promise<void>
) {
  const context = await browser.newContext();
  // Sin el aviso de cookies, que taparía los botones.
  await context.addInitScript(() => {
    const choice = { v: 1, ts: Date.now(), analytics: false, marketing: false };
    localStorage.setItem('nn-consent', JSON.stringify(choice));
  });
  await setup?.(context);
  return context.newPage();
}

/** Lo que dice el QR que se ve en la página. */
async function readCode(page: Page): Promise<string> {
  const png = await page.locator('svg.code').screenshot();
  const { width, height, pixels } = await readImage(page, png, 'image/png');
  return jsQR(Uint8ClampedArray.from(pixels), width, height)?.data ?? '';
}

/** Hace que la cámara de la página enseñe lo que se le pase a `point`. */
async function fakeCamera(page: Page) {
  await page.addInitScript(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 720;
    const context = canvas.getContext('2d')!;
    let image: ImageBitmap | undefined;
    setInterval(() => {
      context.fillStyle = '#888';
      context.fillRect(0, 0, 720, 720);
      if (image) context.drawImage(image, 100, 100, 520, 520);
    }, 50);
    Object.assign(window, {
      nnPoint: async (url: string) => {
        const bytes = Uint8Array.from(atob(url), (char) => char.charCodeAt(0));
        image = await createImageBitmap(
          new Blob([bytes], { type: 'image/png' })
        );
      }
    });
    navigator.mediaDevices.getUserMedia = async () => canvas.captureStream();
  });
  return (png: Buffer) =>
    page.evaluate(
      (url) =>
        (window as unknown as { nnPoint(url: string): Promise<void> }).nnPoint(
          url
        ),
      png.toString('base64')
    );
}

const bytes = (length: number) =>
  Buffer.from(Uint8Array.from({ length }, (_, i) => (i * 31 + (i >> 9)) % 251));

const saveButton = (page: Page, name: string) =>
  page
    .locator('.file', { hasText: name })
    .getByRole('button', { name: 'Guardar' });

/** Manda un archivo de cada lado y comprueba que llegan iguales. */
async function exchange(one: Page, two: Page) {
  await expect(one.getByText('Dispositivos conectados')).toBeVisible();
  await expect(two.getByText('Dispositivos conectados')).toBeVisible();
  // Más de lo que cabe en un bloque, para que se junten varios.
  const big = bytes(9_000_001);
  await one.locator('#share-files').setInputFiles([
    {
      name: 'video grande.bin',
      mimeType: 'application/octet-stream',
      buffer: big
    },
    { name: 'vacío.txt', mimeType: 'text/plain', buffer: Buffer.alloc(0) }
  ]);
  await expect(one.getByText('· Enviado')).toHaveCount(2);
  await expect(two.getByText('· Recibido')).toHaveCount(2);
  const saved = await downloaded(two, () =>
    saveButton(two, 'video grande.bin').click()
  );
  expect(saved.name).toBe('video grande.bin');
  expect(saved.data.equals(big)).toBe(true);

  const small = bytes(1000);
  await two
    .locator('#share-files')
    .setInputFiles({ name: 'foto.jpg', mimeType: 'image/jpeg', buffer: small });
  const back = await downloaded(one, () => saveButton(one, 'foto.jpg').click());
  expect(back.data.equals(small)).toBe(true);

  await two.close();
  await expect(one.getByText('Se ha perdido la conexión')).toBeVisible();
  // Lo recibido se puede guardar aunque el otro se haya ido.
  await expect(saveButton(one, 'foto.jpg')).toBeVisible();
}

test('compartir solo con QR: cada uno escanea el código del otro, sin servidores', async ({
  page,
  browser
}) => {
  const outside: string[] = [];
  const watch = (target: Page) => {
    target.on('websocket', (socket) => outside.push(socket.url()));
    target.on('request', (request) => {
      if (/peerjs/.test(request.url())) outside.push(request.url());
    });
  };
  watch(page);
  const point = await fakeCamera(page);
  await page.goto(URL_ES);
  await page.getByRole('button', { name: 'Mostrar mi código' }).click();
  await expect(page.locator('svg.code')).toBeVisible();
  const offer = await readCode(page);
  expect(offer).toContain(`${URL_ES}#oferta=`);

  const other = await secondDevice(browser);
  watch(other);
  await other.goto(offer);
  await expect(
    other.getByRole('heading', { name: 'Escanéalo con el primer dispositivo' })
  ).toBeVisible();
  // No puede quedar en la dirección, que es lo que mide Google Tag Manager.
  expect(new URL(other.url()).hash).toBe('');

  await page.getByRole('button', { name: 'Escanear su respuesta' }).click();
  await point(await other.locator('svg.code').screenshot());
  await exchange(page, other);
  expect(outside).toEqual([]);
});

test('compartir solo con QR: avisa si el código no vale', async ({ page }) => {
  await page.goto(`${URL_ES}#oferta=AAAA`);
  await expect(page.getByText('El código no es válido')).toBeVisible();
  await page.getByRole('button', { name: 'Mostrar mi código' }).click();
  await page.locator('#share-reply').fill('https://example.com');
  await expect(
    page.getByText('Ese no es el código de respuesta')
  ).toBeVisible();
});

/** Hace de servidor de PeerJS: pasa los mensajes de un navegador a otro. */
function peerServer() {
  const peers = new Map<string, WebSocketRoute>();
  return (context: BrowserContext) =>
    context.routeWebSocket(/^wss:\/\/0\.peerjs\.com/, (socket) => {
      const id = new URL(socket.url()).searchParams.get('id')!;
      peers.set(id, socket);
      socket.onMessage((text) => {
        const message = JSON.parse(String(text));
        if (!message.dst) return;
        const target = peers.get(message.dst);
        if (target) target.send(JSON.stringify({ ...message, src: id }));
        else
          socket.send(
            JSON.stringify({ type: 'EXPIRE', src: message.dst, dst: id })
          );
      });
      socket.onClose(() => peers.delete(id));
      socket.send(JSON.stringify({ type: 'OPEN' }));
    });
}

test('compartir con PeerJS: basta con un código', async ({
  page,
  browser,
  context
}) => {
  const server = peerServer();
  await server(context);
  await page.goto(URL_ES);
  await page.getByRole('button', { name: 'PeerJS' }).click();
  await page.getByRole('button', { name: 'Crear una sala' }).click();
  await expect(page.locator('svg.code')).toBeVisible();
  const link = await readCode(page);
  expect(link).toMatch(/#sala=[A-Z2-9]{8}$/);
  const other = await secondDevice(browser, server);
  await other.goto(link);
  await exchange(page, other);
});

test('compartir con PeerJS: avisa si la sala no existe', async ({
  page,
  context
}) => {
  await peerServer()(context);
  await page.goto(URL_ES);
  await page.getByRole('button', { name: 'PeerJS' }).click();
  await page.locator('#share-code').fill('abcd');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('tiene ocho letras y números')).toBeVisible();
  await page.locator('#share-code').fill('abcd-2345');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByText('No hay ninguna sala abierta')).toBeVisible();
});
