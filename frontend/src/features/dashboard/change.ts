import { format, parseISO } from 'date-fns'
import { money } from '../../lib/money'

/** How this month compares with the last, such as "-29% on November ($64,800)". */
export function changeOnLastMonth(now: number, before: number, lastMonth: string): string {
  const name = format(parseISO(lastMonth), 'MMMM')
  if (before === 0) return `Nothing was won in ${name}`
  const change = Math.round((now / before - 1) * 100)
  if (change === 0) return `The same as ${name}`
  return `${change > 0 ? '+' : ''}${change}% on ${name} (${money(before)})`
}
