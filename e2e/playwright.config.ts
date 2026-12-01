import { defineConfig, devices } from '@playwright/test';

// Run through `npm run test:e2e` (e2e/run-e2e.js starts the database, API and UI and sets E2E_BASE_URL)
export default defineConfig({
  testDir: './tests',
  outputDir: './.tmp/test-results',
  timeout: 180_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { outputFolder: './.tmp/report', open: 'never' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
