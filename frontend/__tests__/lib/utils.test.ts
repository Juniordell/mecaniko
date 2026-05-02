/**
 * Failing tests for formatBRL from @/lib/utils.
 *
 * RED by design — @/lib/utils does not exist yet.
 * All tests will fail with a module-not-found error until the implementer
 * creates frontend/lib/utils.ts and exports formatBRL.
 *
 * formatBRL contract:
 *   - Accepts a number or a string representation of a decimal number.
 *   - Returns a string formatted as Brazilian Real: "R$ 0,00"
 *   - Uses a period (.) as the thousands separator and a comma (,) as the
 *     decimal separator, matching pt-BR locale conventions.
 */

import { describe, it, expect } from 'vitest'
import { formatBRL } from '@/lib/utils'

describe('formatBRL', () => {
  it('formats integer zero as "R$ 0,00"', () => {
    expect(formatBRL(0)).toBe('R$ 0,00')
  })

  it('formats "1000.00" as "R$ 1.000,00"', () => {
    // Thousands separator must be a period in pt-BR format
    expect(formatBRL('1000.00')).toBe('R$ 1.000,00')
  })

  it('formats "125.50" as "R$ 125,50"', () => {
    expect(formatBRL('125.50')).toBe('R$ 125,50')
  })

  it('formats "999999.99" as "R$ 999.999,99"', () => {
    expect(formatBRL('999999.99')).toBe('R$ 999.999,99')
  })

  it('formats numeric 0 as "R$ 0,00"', () => {
    // Function must accept a plain number in addition to strings
    expect(formatBRL(0)).toBe('R$ 0,00')
  })
})
