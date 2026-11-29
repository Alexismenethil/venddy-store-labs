import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Pixel 7'],
    browserName: 'chromium',
    baseURL: 'http://dulce-portal.localhost:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
