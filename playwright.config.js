// @ts-check
import { defineConfig } from '@playwright/test';

/**
 * Playwright E2E configuration for Real Estate Management SPA.
 *
 * Prerequisites:
 *   1. Laravel backend running: php artisan serve (or Herd)
 *   2. Vite dev server running: npm run dev
 *   3. Database seeded with a test admin account
 *
 * Run: npx playwright test
 * Run headed: npx playwright test --headed
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: 'http://localhost:8000',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
});
