import {
  differenceInCalendarDays,
  differenceInHours,
  differenceInMinutes,
  format,
  isSameYear,
  parseISO,
} from 'date-fns'
import { plural } from './text'

// Dates travel as plain "2026-12-15" and times as local "2026-12-15T14:30:00", with no time zone.
// The app and its browser are on the same computer, so both mean the same day.

export const today = () => format(new Date(), 'yyyy-MM-dd')

/** Now, in the form a date-and-time field needs. */
export const nowForInput = () => format(new Date(), "yyyy-MM-dd'T'HH:mm")
export const nowExactly = () => format(new Date(), "yyyy-MM-dd'T'HH:mm:ss")

export const formatDate = (date: string) => format(parseISO(date), 'd MMM yyyy')
export const shortDate = (date: string) => format(parseISO(date), 'd MMM')
export const formatLongDate = (date: string) => format(parseISO(date), 'EEEE, d MMM yyyy')
export const monthName = (month: string) => format(parseISO(month), 'MMM')
export const monthAndYear = (month: string) => format(parseISO(month), 'MMMM yyyy')

export function formatDateTime(time: string): string {
  const parsed = parseISO(time)
  return format(parsed, isSameYear(parsed, new Date()) ? 'd MMM, HH:mm' : 'd MMM yyyy, HH:mm')
}

/** "2 hours ago", "Yesterday" or "8 days ago". A plain date for anything older or still to come. */
export function relativeTime(time: string): string {
  const then = parseISO(time)
  const now = new Date()
  const days = differenceInCalendarDays(now, then)
  if (then > now || days > 30) return formatDate(time)
  if (days > 1) return `${days} days ago`
  if (days === 1) return 'Yesterday'
  const minutes = differenceInMinutes(now, then)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${plural(minutes, 'minute')} ago`
  return `${plural(differenceInHours(now, then), 'hour')} ago`
}
