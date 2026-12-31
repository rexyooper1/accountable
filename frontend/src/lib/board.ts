import type { Deal, Stage } from '../api/types'
import { isLate, isOpen, usualProbability } from './stages'

export interface Move {
  id: number
  stage: Stage
  /** The place in the column, from 0 at the top, once the card is there. */
  index: number
}

export interface Totals {
  count: number
  value: number
  expected: number
}

/** A stage's deals, from the top. */
export function column(deals: Deal[], stage: Stage): Deal[] {
  return deals.filter((deal) => deal.stage === stage).sort((a, b) => a.position - b.position)
}

/**
 * The deals as they'll be after a move, worked out here so that the board can show it at once.
 * It follows the same rules as the backend's services/deals.py.
 */
export function applyMove(deals: Deal[], { id, stage, index }: Move, today: string): Deal[] {
  const before = deals.find((deal) => deal.id === id)
  if (!before) return deals

  const after = before.stage === stage ? before : changeStage(before, stage, today)
  const target = column(deals, stage).filter((deal) => deal.id !== id)
  target.splice(index, 0, after)
  const source = before.stage === stage ? [] : column(deals, before.stage).filter((deal) => deal.id !== id)

  const placed = new Map<number, Deal>()
  for (const cards of [source, target]) {
    cards.forEach((deal, position) => placed.set(deal.id, { ...deal, position }))
  }
  return deals.map((deal) => placed.get(deal.id) ?? deal)
}

function changeStage(deal: Deal, stage: Stage, today: string): Deal {
  const probability = usualProbability(stage)
  const wasOpen = isOpen(deal.stage)
  let { close_date, expected_close_date_before_close: remembered } = deal
  if (!isOpen(stage)) {
    if (wasOpen) remembered = close_date
    close_date = today
  } else if (!wasOpen) {
    close_date = remembered ?? close_date
    remembered = null
  }
  return {
    ...deal,
    stage,
    probability,
    expected_revenue: Math.round((cents(deal.value) * probability) / 100) / 100,
    close_date,
    expected_close_date_before_close: remembered,
    late: isLate({ stage, close_date }, today),
  }
}

/** Adds up in whole cents, so that no stray fractions creep in. */
export function totals(deals: Deal[]): Totals {
  let value = 0
  let expected = 0
  for (const deal of deals) {
    value += cents(deal.value)
    expected += cents(deal.value) * deal.probability
  }
  return { count: deals.length, value: value / 100, expected: Math.round(expected / 100) / 100 }
}

export const openTotals = (deals: Deal[]) => totals(deals.filter((deal) => isOpen(deal.stage)))

const cents = (value: number) => Math.round(value * 100)
