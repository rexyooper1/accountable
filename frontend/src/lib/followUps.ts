import type { Entry } from '../api/types'

/**
 * The dashboard's follow-ups, with the ones ticked since it was opened kept in their place.
 * The server stops sending a follow-up once it's done, but it stays on screen so that a tick
 * made by mistake can be undone.
 */
export function withTicked(followUps: Entry[], ticked: ReadonlyMap<number, Entry>): Entry[] {
  const waiting = followUps.filter((entry) => !ticked.has(entry.id))
  return [...waiting, ...ticked.values()].sort(
    (a, b) => a.follow_up_date!.localeCompare(b.follow_up_date!) || a.id - b.id,
  )
}
