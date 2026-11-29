import { defineConfig, devices } from '@playwright/test';
import { settings } from './src/config';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  failOnFlakyTests: !!process.env.CI,
  workers: settings.workers,
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  globalTimeout: 15 * 60_000,
  expect: { timeout: 12_000 },
  outputDir: `test-results/shard-${settings.shard}`,
  reporter: [
    ['html'],
    ['list'],
    ['blob', { outputFile: `blob-report/shard-${settings.shard}.zip` }],
    ['./src/reporters/audit-reporter.ts'],
  ],
  use: {
    baseURL: settings.baseURL,
    actionTimeout: 12_000,
    navigationTimeout: 30_000,
    storageState: { cookies: [], origins: [] },
    trace: settings.diagnostics ? 'retain-on-failure' : 'off',
    screenshot: settings.diagnostics ? 'only-on-failure' : 'off',
    video: settings.diagnostics ? 'retain-on-failure' : 'off',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
