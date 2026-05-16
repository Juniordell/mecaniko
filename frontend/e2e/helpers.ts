import { Page, expect } from '@playwright/test'

/** localStorage key the whole app authenticates with. FROZEN by the
 *  rewrite contract (report P0). If this changes, every session breaks. */
export const AUTH_KEY = 'mecaniko_api_key'

/** Every app route that must remain reachable after the rewrite.
 *  These URLs are FROZEN (report Phase 0 — "Freeze route URLs"). */
export const APP_ROUTES = [
  '/os',
  '/os/novo',
  '/dashboard',
  '/agenda',
  '/clientes',
  '/estoque',
  '/caixa',
  '/pedidos',
  '/notas',
  '/chat',
  '/configuracoes',
] as const

/**
 * Self-contained account creation. The smoke suite never depends on seed
 * data: every run signs up a fresh oficina via the real /cadastro flow,
 * which also exercises the signup → api_key → redirect contract.
 */
export async function signup(page: Page): Promise<{ email: string }> {
  const email = `e2e+${Date.now()}-${Math.random().toString(36).slice(2, 8)}@mecaniko.test`
  await page.goto('/cadastro')
  await page.getByLabel('Nome da oficina').fill('Oficina E2E')
  await page.getByLabel('Email de trabalho').fill(email)
  await page.getByLabel('Senha').fill('e2e-senha-123!')
  await page.getByRole('button', { name: 'Criar conta gratuita' }).click()

  // Contract: signup redirects to /os and persists the api_key.
  await expect(page).toHaveURL(/\/os(\?.*)?$/, { timeout: 30_000 })
  const apiKey = await page.evaluate((k) => localStorage.getItem(k), AUTH_KEY)
  expect(apiKey, `localStorage["${AUTH_KEY}"] must be set after signup`).toBeTruthy()
  return { email }
}

/** Create one OS through the real form; returns its detail URL. */
export async function createOS(page: Page): Promise<string> {
  await page.goto('/os/novo')
  await page.getByPlaceholder('+55 51 99999-9999').fill('+55 51 99999-0000')
  await page.getByLabel('Placa do veículo').fill('ABC1D23')
  await page.getByPlaceholder('Fiat').fill('Fiat')
  await page.getByPlaceholder('Uno').fill('Uno')
  await page.getByRole('button', { name: /Criar OS/ }).click()

  // os/novo does router.push(`/os/${id}`); id is not "novo".
  await expect(page).toHaveURL(/\/os\/(?!novo)[^/?#]+$/, { timeout: 30_000 })
  return new URL(page.url()).pathname
}
