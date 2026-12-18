import { defineConfig, devices } from '@playwright/test'

// In questo ambiente il motore WebKit non è scaricabile: si usa Chrome installato; su un Mac si possono aggiungere i progetti webkit.
const chrome = { launchOptions: { executablePath: process.env.CHROME_PATH || undefined } }
export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  use: { baseURL: 'http://localhost:4173', locale: 'it-IT' },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: true },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...chrome } },
    { name: 'iphone', use: { ...devices['iPhone 15'], browserName: 'chromium', ...chrome } },
    ...(process.env.WEBKIT ? [{ name: 'safari', use: { ...devices['Desktop Safari'] } }, { name: 'iphone-safari', use: { ...devices['iPhone 15'] } }] : [])
  ]
})
