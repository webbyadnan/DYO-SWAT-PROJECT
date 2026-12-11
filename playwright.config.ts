import { defineConfig, devices } from '@playwright/test'
import { loadEnv } from 'vite'

const localEnvironment = loadEnv('development', process.cwd(), '')
const configuredAdminPath = localEnvironment.VITE_ADMIN_BASE_PATH?.trim()

if (configuredAdminPath && /^\/[a-z0-9-]+$/i.test(configuredAdminPath)) {
  process.env.E2E_ADMIN_BASE_PATH = configuredAdminPath
}

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: 'test-results/playwright',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
    trace: process.env.RUN_LIVE_HUMAN_TEST === '1' ? 'off' : 'retain-on-failure',
    video: process.env.RUN_LIVE_HUMAN_TEST === '1' ? 'off' : 'retain-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'chromium-desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'chromium-mobile',
      use: {
        ...devices['Pixel 7'],
      },
    },
  ],
})
