import { defineConfig, devices } from '@playwright/test';

const iPhone = { ...devices['iPhone 14'], viewport: { width: 390, height: 844 } };
const { defaultBrowserType: _, ...iPhoneInChrome } = iPhone;

// Run `npm run export:web` first. The tests use the exported files, not the dev server.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { trace: 'retain-on-failure' },
  webServer: { command: 'node tools/serve-preview.mjs', port: 4173 },
  projects: [
    {
      name: 'chrome',
      use: {
        ...iPhoneInChrome,
        browserName: 'chromium',
        launchOptions: { executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' },
      },
    },
    { name: 'webkit', use: { ...iPhone, browserName: 'webkit' } },
  ],
});
