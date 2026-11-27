import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: './tests', fullyParallel: true, forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0, workers: process.env.CI ? 2 : undefined,
  timeout: 30000, expect: { timeout: 5000 },
  reporter: [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/results.xml' }]],
  use: { baseURL: process.env.BASE_URL || 'http://127.0.0.1:4190', trace: 'retain-on-failure', screenshot: 'only-on-failure', video: 'retain-on-failure' },
  projects: [
    { name: 'api', testMatch: '**/api/*.spec.ts' },
    { name: 'chromium', testMatch: '**/e2e/*.spec.ts', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', testMatch: '**/e2e/*.spec.ts', use: { ...devices['Desktop Firefox'] } },
    { name: 'mobile', testMatch: '**/e2e/*.spec.ts', use: { ...devices['Pixel 7'] } },
  ],
  webServer: process.env.BASE_URL ? undefined : { command: 'npm start', url: 'http://127.0.0.1:4190/api/health', reuseExistingServer: !process.env.CI },
});
