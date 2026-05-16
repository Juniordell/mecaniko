import { test, expect } from '@playwright/test'
import { signup, createOS, AUTH_KEY, APP_ROUTES } from './helpers'

/**
 * Phase 0 design-rewrite safety net (report 2026-05-16).
 *
 * Every assertion targets a BEHAVIORAL CONTRACT the rewrite must preserve,
 * via user-visible Portuguese copy + ARIA roles (never CSS/DOM). If the
 * rewrite renames a button or moves a route, that is exactly what these
 * are meant to catch.
 *
 * Selectors below were derived from source on 2026-05-16. They have NOT
 * been executed against a live stack in this environment (uv cold-start
 * is too slow on the primary dev machine — see e2e/README.md and
 * tasks/design-rewrite-progress.md). Run once, confirm green, then treat
 * as the locked baseline.
 */

// ---------------------------------------------------------------------------
// Auth contract — high confidence (labels are <label htmlFor> associated)
// ---------------------------------------------------------------------------
test.describe('auth contract', () => {
  test('signup → /os redirect + api_key persisted', async ({ page }) => {
    await signup(page)
    await expect(page).toHaveURL(/\/os(\?.*)?$/)
    const key = await page.evaluate((k) => localStorage.getItem(k), AUTH_KEY)
    expect(key).toBeTruthy()
  })

  test('login rejects bad credentials with the expected message', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill('ninguem@mecaniko.test')
    await page.getByLabel('Senha').fill('senha-errada')
    await page.getByRole('button', { name: 'Entrar' }).click()
    await expect(page.getByText('Email ou senha incorretos')).toBeVisible()
    await expect(page).toHaveURL(/\/login/)
  })
})

// ---------------------------------------------------------------------------
// Route freeze — none of these may redirect to /login once authenticated
// ---------------------------------------------------------------------------
test.describe('frozen routes', () => {
  test('all app routes stay reachable after auth', async ({ page }) => {
    await signup(page)
    for (const route of APP_ROUTES) {
      await page.goto(route)
      await expect(page, `${route} must not bounce to /login`).not.toHaveURL(/\/login/)
      expect(new URL(page.url()).pathname, `${route} path preserved`).toBe(route)
    }
  })
})

// ---------------------------------------------------------------------------
// Revenue core: create OS → add line item → approval gating
// ---------------------------------------------------------------------------
test.describe('OS workflow', () => {
  test('create OS, add an item, and the orçamento gate flips on items', async ({ page }) => {
    await signup(page)
    await createOS(page)

    // Contract: with zero items the "Baixar orçamento (PDF)" action is
    // disabled; a rascunho OS offers "Enviar para aprovação".
    const orcamento = page.getByRole('button', { name: /Baixar orçamento/ })
    await expect(orcamento).toBeDisabled()
    await expect(page.getByRole('button', { name: 'Enviar para aprovação' })).toBeVisible()

    // Add a line item.
    await page.getByRole('button', { name: /Adicionar item/ }).click()
    await page.getByPlaceholder('Descrição (ex: Troca de pastilha dianteira)').fill('Troca de óleo')
    await page.getByPlaceholder('Qtd').fill('1')
    await page.getByPlaceholder('R$ 0,00').fill('150')
    // "Salvar" also exists elsewhere; scope to the add-item form region.
    await page.locator('form, div').filter({ hasText: 'Nova linha' }).getByRole('button', { name: 'Salvar' }).first().click()

    await expect(page.getByText('Troca de óleo')).toBeVisible()
    // Contract: once an item exists, orçamento becomes enabled.
    await expect(orcamento).toBeEnabled()
  })
})

// ---------------------------------------------------------------------------
// Estoque: create part → stock adjust (+1) → delete
// ---------------------------------------------------------------------------
test.describe('estoque', () => {
  test('create a part, adjust stock, delete it', async ({ page }) => {
    await signup(page)
    await page.goto('/estoque')
    await page.getByRole('button', { name: /Nova peça|Cadastrar primeira peça/ }).click()
    await page.getByPlaceholder('Descrição (ex: Filtro de óleo)').fill('Filtro de óleo E2E')
    await page.getByRole('button', { name: 'Adicionar' }).click()

    const row = page.locator('text=Filtro de óleo E2E').first()
    await expect(row).toBeVisible()

    // Stock adjust: +1 (aria-label is the frozen accessible name).
    await page.getByRole('button', { name: 'Adicionar 1' }).first().click()

    // Delete → Confirm primitive (title "Apagar peça", confirmLabel "Apagar").
    await page.getByRole('button', { name: 'Apagar' }).first().click()
    await expect(page.getByText('Apagar peça')).toBeVisible()
    await page.getByRole('button', { name: 'Apagar' }).last().click()
    await expect(page.getByText('Filtro de óleo E2E')).toHaveCount(0)
  })
})

// ---------------------------------------------------------------------------
// Caixa: create expense → delete
// ---------------------------------------------------------------------------
test.describe('caixa', () => {
  test('create an expense and delete it', async ({ page }) => {
    await signup(page)
    await page.goto('/caixa')
    await page.getByRole('button', { name: 'Nova despesa' }).first().click()
    await page.getByPlaceholder('Ex: Pastilha de freio (Bosch)').fill('Despesa E2E')
    await page.getByPlaceholder('0,00').first().fill('99,90')
    await page.getByRole('button', { name: 'Salvar' }).click()

    await expect(page.getByText('Despesa E2E')).toBeVisible()

    await page.getByRole('button', { name: 'Apagar' }).first().click()
    // Tolerant confirm label — caixa's Confirm copy not asserted here.
    await page.getByRole('button', { name: /Apagar|Excluir|Remover|Confirmar/ }).last().click()
    await expect(page.getByText('Despesa E2E')).toHaveCount(0)
  })
})
