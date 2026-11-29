import { defineConfig, devices } from '@playwright/test';

const puerto = process.env.PUERTO_WEB_PRUEBAS ?? '3000';

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Pixel 7'],
    browserName: 'chromium',
    baseURL: `http://dulce-portal.localhost:${puerto}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
