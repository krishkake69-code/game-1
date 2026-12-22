import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: 'capture.spec.ts',
  outputDir: '../test-results/marketing',
  workers: 1,
  retries: 0,
  timeout: 0,
  use: {
    headless: false,
    baseURL: 'http://127.0.0.1:4173',
    deviceScaleFactor: 1,
    actionTimeout: 15000,
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
})
