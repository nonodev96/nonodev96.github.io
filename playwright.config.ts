import { defineConfig, devices } from '@playwright/test';

const PORT = 4310;

/** Pruebas de la web ya compilada: `pnpm run build && pnpm run e2e`. */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['list']] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure'
  },
  webServer: {
    command: `node scripts/serve.mjs ${process.env['SITE'] ?? 'dist/nonodev96/browser'} ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false
  }
});
