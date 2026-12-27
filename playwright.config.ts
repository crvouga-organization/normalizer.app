import { defineConfig, devices } from '@playwright/test';
import os from 'os';
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './src',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: 0,
  workers: isCI ? 2 : Math.max(4, os.cpus().length),
  reporter: isCI ? [['github'], ['list']] : [['list']],
  globalSetup: './src/test/playwright-global-setup.ts',

  use: {
    baseURL: 'http://localhost:5001',
    colorScheme: 'dark',
    trace: 'off',
    screenshot: 'off',
    video: 'off',
    launchOptions: {
      headless: true,
      args: [
        '--disable-dev-shm-usage',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
      ],
      timeout: 30000,
    },
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: {
    command: 'bun --no-env-file run src/test/playwright-web-server.ts',
    url: 'http://localhost:5001',
    reuseExistingServer: false,
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
    timeout: 60 * 1000,
    env: {
      PORT: '5001',
      NODE_ENV: 'test',
    },
  },
});
