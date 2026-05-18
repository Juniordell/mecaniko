import { defineConfig, devices } from '@playwright/test'

/**
 * Phase 0 safety-rail config (design rewrite, 2026-05-16).
 *
 * These are *behavioral baselines*: they assert the contracts the rewrite
 * must NOT break — frozen routes, the auth localStorage key, and the
 * core operational happy paths — using user-visible Portuguese copy and
 * ARIA roles rather than CSS/DOM structure (which the rewrite will change).
 *
 * The stack must already be running before `npm run test:e2e`:
 *   1. uv run uvicorn src.mecaniko.api.main:app --port 8000
 *   2. cd frontend && npm run dev          (Next on :3000)
 *
 * webServer auto-start is intentionally NOT configured: the suite needs
 * BOTH the FastAPI API and Next, and `uv` cold-start is very slow on the
 * primary dev machine (known: see tasks/design-rewrite-progress.md). Start
 * the stack yourself, then run the suite. Override the base URL with
 * BASE_URL if serving elsewhere.
 */
export default defineConfig({
  testDir: './e2e',
  // Slow primary dev machine — generous, single worker, no flakiness budget.
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  outputDir: 'e2e/.artifacts',
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
  ],
})
