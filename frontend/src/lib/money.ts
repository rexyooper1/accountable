const format = (options: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', ...options })

const whole = format({ maximumFractionDigits: 0 })
const withCents = format({ minimumFractionDigits: 2 })
const thousands = format({ notation: 'compact', minimumFractionDigits: 0, maximumFractionDigits: 0 })
const millions = format({ notation: 'compact', minimumFractionDigits: 0, maximumFractionDigits: 2 })

/** "$12,500", or "$12,500.50" when there are cents. */
export function money(value: number): string {
  return (Number.isInteger(value) ? whole : withCents).format(value)
}

/** "$120K", for chart labels and other tight places. */
export function compactMoney(value: number): string {
  return (value >= 999_500 ? millions : thousands).format(value)
}
