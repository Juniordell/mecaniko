'use client'

import { forwardRef, type InputHTMLAttributes } from 'react'

/**
 * Phase 1 primitives (design rewrite 2026-05-16). Brazilian data-entry
 * inputs over the `.input` class so CPF/CNPJ/CEP/placa/telefone/Pix feel
 * native and consistent. Each is controlled: `value` is the *masked*
 * string, `onChange(masked)` fires with the re-formatted string. Compose
 * inside <FormField>.
 */

type Base = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'type'
> & {
  value: string
  onChange: (value: string) => void
}

const onlyDigits = (s: string) => s.replace(/\D/g, '')

function makeMasked(
  format: (raw: string) => string,
  inputAttrs: Partial<InputHTMLAttributes<HTMLInputElement>>,
  displayName: string,
) {
  const Cmp = forwardRef<HTMLInputElement, Base>(function Masked(
    { value, onChange, className = '', ...rest },
    ref,
  ) {
    return (
      <input
        ref={ref}
        className={`input ${className}`.trim()}
        value={value}
        onChange={(e) => onChange(format(e.target.value))}
        {...inputAttrs}
        {...rest}
      />
    )
  })
  Cmp.displayName = displayName
  return Cmp
}

/* ---- masks --------------------------------------------------------------- */

function maskMoney(raw: string): string {
  const digits = onlyDigits(raw)
  if (!digits) return ''
  const n = (parseInt(digits, 10) / 100).toFixed(2)
  const [int, dec] = n.split('.')
  return `${int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${dec}`
}

function maskPhone(raw: string): string {
  const d = onlyDigits(raw).slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10)
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

function maskPlate(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 7)
}

function maskCnpj(raw: string): string {
  const d = onlyDigits(raw).slice(0, 14)
  let out = d
  if (d.length > 2) out = `${d.slice(0, 2)}.${d.slice(2)}`
  if (d.length > 5) out = `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`
  if (d.length > 8)
    out = `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`
  if (d.length > 12)
    out = `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`
  return out
}

function maskCep(raw: string): string {
  const d = onlyDigits(raw).slice(0, 8)
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d
}

/**
 * Convert a stored number of reais (e.g. 1234.5) into the masked string
 * MoneyInput expects ("1.234,50"). Use to seed a MoneyInput from existing
 * data; pair with parseBRMoney (Design) on submit.
 */
export function moneyToMasked(n: number | null | undefined): string {
  if (!n || !Number.isFinite(n)) return ''
  return maskMoney(Math.round(n * 100).toString())
}

/* ---- components ---------------------------------------------------------- */

/** R$ 1.234,56 — `value` is the formatted string without the "R$" prefix. */
export const MoneyInput = makeMasked(
  maskMoney,
  { inputMode: 'decimal', placeholder: '0,00' },
  'MoneyInput',
)

export const PhoneInput = makeMasked(
  maskPhone,
  { inputMode: 'tel', autoComplete: 'tel', placeholder: '(51) 99999-9999' },
  'PhoneInput',
)

export const PlateInput = makeMasked(
  maskPlate,
  {
    inputMode: 'text',
    autoCapitalize: 'characters',
    autoComplete: 'off',
    placeholder: 'ABC1D23',
    'aria-label': 'Placa do veículo',
  },
  'PlateInput',
)

export const CnpjInput = makeMasked(
  maskCnpj,
  { inputMode: 'numeric', placeholder: '00.000.000/0000-00' },
  'CnpjInput',
)

export const CepInput = makeMasked(
  maskCep,
  {
    inputMode: 'numeric',
    autoComplete: 'postal-code',
    placeholder: '00000-000',
  },
  'CepInput',
)
