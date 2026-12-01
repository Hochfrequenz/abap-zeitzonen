import { defineConfig, devices } from '@playwright/test';

// Override with SMOKE_PORT when 4173 is taken locally.
const PORT = Number(process.env.SMOKE_PORT ?? 4173);

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.mjs',
  outputDir: '../../test-results',
  retries: 0,
  reporter: process.env.CI
    ? [['list'], ['github'], ['html', { open: 'never', outputFolder: '../../playwright-report' }]]
    : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    headless: true,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `node tools/serve.mjs build/site-fixture ${PORT}`,
    cwd: '../..',
    url: `http://127.0.0.1:${PORT}/de/index.html`,
    reuseExistingServer: false,
  },
});
