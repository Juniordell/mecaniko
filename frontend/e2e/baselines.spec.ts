import { test } from '@playwright/test'
import { signup, createOS } from './helpers'

/**
 * Visual baseline capture (report Phase 0). Writes full-page PNGs for the
 * nine screens the report names, at the four widths the acceptance
 * criteria require (375 / 768 / 1024 / 1440). These are *reference*
 * snapshots for before/after eyeballing — not pixel assertions (no
 * toHaveScreenshot), so they never fail a run and never block a merge.
 *
 * Run once on `main` BEFORE rewriting a screen:
 *   npx playwright test e2e/baselines.spec.ts
 * Output: e2e/__screenshots__/<width>/<screen>.png  (gitignored)
 */
const WIDTHS = [375, 768, 1024, 1440] as const

test('capture visual baselines for all rewrite-target screens', async ({ page }) => {
  test.slow() // nine screens × four widths on a slow machine
  await signup(page)
  const osPath = await createOS(page)

  const screens: Array<[string, string]> = [
    ['landing', '/'],
    ['login', '/login'],
    ['os-list', '/os'],
    ['os-detail', osPath],
    ['dashboard', '/dashboard'],
    ['agenda', '/agenda'],
    ['estoque', '/estoque'],
    ['caixa', '/caixa'],
    ['configuracoes', '/configuracoes'],
  ]

  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 })
    for (const [name, route] of screens) {
      await page.goto(route)
      // Let async data + skeletons settle before the snapshot.
      await page.waitForLoadState('networkidle').catch(() => {})
      await page.screenshot({
        path: `e2e/__screenshots__/${width}/${name}.png`,
        fullPage: true,
      })
    }
  }
})
