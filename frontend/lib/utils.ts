export function formatBRL(value: string | number): string {
  const num = typeof value === 'number' ? value : parseFloat(value)
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
  }).format(num).replace(' ', ' ')
}
