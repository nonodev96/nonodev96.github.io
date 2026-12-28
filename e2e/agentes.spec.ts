import type { Page } from '@playwright/test';

import { expect, test } from './test';

/** WebMCP (window.toolManager), que el navegador de las pruebas aún no trae. */
interface AgentWindow_t {
  tools: Map<string, (input: object) => Promise<Record<string, unknown>>>;
  toolManager: object;
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const view = window as unknown as AgentWindow_t;
    view.tools = new Map();
    view.toolManager = {
      registerTool: (tool: {
        name: string;
        execute: (input: object) => Promise<Record<string, unknown>>;
      }) => void view.tools.set(tool.name, tool.execute)
    };
  });
});

const call = (page: Page, name: string, input: object) =>
  page.evaluate(
    ([tool, args]) =>
      (window as unknown as AgentWindow_t).tools.get(tool)!(args),
    [name, input] as const
  );

test('agentes: las herramientas se usan desde cualquier página', async ({
  page
}) => {
  await page.goto('/en/');
  await expect
    .poll(() =>
      page.evaluate(() => [
        ...(window as unknown as AgentWindow_t).tools.keys()
      ])
    )
    .toEqual([
      'search_site',
      'open_page',
      'check_color_contrast',
      'create_qr_code',
      'generate_password',
      'encode_text',
      'control_pomodoro',
      'add_pomodoro_task'
    ]);

  const contrast = await call(page, 'check_color_contrast', {
    foreground: '#000',
    background: '#fff'
  });
  expect(contrast).toMatchObject({
    ratio: 21,
    page: expect.stringMatching(/\/en\/tools\/color-contrast\/$/)
  });
  await expect(page.locator('.ratio')).toHaveText('21:1');

  expect(
    await call(page, 'encode_text', { text: 'hola', algorithm: 'base64' })
  ).toMatchObject({ output: 'aG9sYQ==' });
  expect(await call(page, 'create_qr_code', { text: 'hola' })).toMatchObject({
    shown: true
  });
  expect(await call(page, 'generate_password', { length: 20 })).toMatchObject({
    generated: true,
    length: 20
  });
  expect(
    await call(page, 'add_pomodoro_task', { title: 'Escribir' })
  ).toMatchObject({ added: 'Escribir', tasks: 1 });
  expect(
    await call(page, 'control_pomodoro', { action: 'start' })
  ).toMatchObject({ running: true });
  await expect(page).toHaveURL(/\/en\/tools\/pomodoro\/$/);
});
