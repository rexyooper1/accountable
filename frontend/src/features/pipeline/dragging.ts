import {
  closestCenter,
  type CollisionDetection,
  type DroppableContainer,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import type { Deal, Stage } from '../../api/types'
import { column } from '../../lib/board'
import { STAGES } from '../../lib/stages'

// On the board, cards are identified by their deal's id and columns by their stage.

export const isColumn = (id: UniqueIdentifier): id is Stage => STAGES.some(({ key }) => key === id)

const stageOf = (deals: Deal[], id: UniqueIdentifier) =>
  isColumn(id) ? id : deals.find((deal) => deal.id === id)?.stage

/**
 * Finds what a dragged card is over: first the column, by how far across the board it is, then its
 * place in that column. Going by the column first means that a card can be dropped below the last
 * card of a short column, and that it never flickers between two columns.
 *
 * With a mouse the pointer decides, not the middle of the card: open cards are much taller than
 * closed ones, so the middle can be a long way from where the person is pointing. The place is
 * passed on as `data.index`.
 */
export function collisionsFor(deals: Deal[]): CollisionDetection {
  return (args) => {
    const { active, droppableContainers, droppableRects, collisionRect, pointerCoordinates } = args
    const x = pointerCoordinates?.x ?? collisionRect.left + collisionRect.width / 2
    const distance = ({ id }: DroppableContainer) => {
      const rect = droppableRects.get(id)
      return rect ? Math.max(rect.left - x, x - rect.right, 0) : Infinity
    }
    const [nearest] = droppableContainers
      .filter(({ id }) => isColumn(id))
      .sort((a, b) => distance(a) - distance(b))
    if (!nearest || !isColumn(nearest.id)) return []

    // In a long column, only the cards drawn so far.
    const drawn = new Set(droppableContainers.map(({ id }) => id))
    const ids = column(deals, nearest.id).flatMap((deal) => (drawn.has(deal.id) ? deal.id : []))
    if (ids.length === 0) return [{ id: nearest.id }]
    if (!pointerCoordinates) {
      const cards = droppableContainers.filter(({ id }) => ids.includes(Number(id)))
      return closestCenter({ ...args, droppableContainers: cards })
    }
    const isAbove = (id: number) => {
      const rect = droppableRects.get(id)
      return rect !== undefined && rect.top + rect.height / 2 < pointerCoordinates.y
    }
    const index = ids.filter((id) => id !== active.id && isAbove(id)).length
    return [{ id: ids[Math.min(index, ids.length - 1)]!, data: { index } }]
  }
}

/**
 * Moves a card picked up with the keyboard: up and down its column, or left and right across.
 * dnd-kit keeps using the function it had when the card was picked up, so this asks for the deals
 * as they are at each step.
 */
export function keyboardStepsFor(currentDeals: () => Deal[]): KeyboardCoordinateGetter {
  return (event, { context: { active, over, droppableRects } }) => {
    const deals = currentDeals()
    const stage = active && stageOf(deals, active.id)
    if (!stage) return
    const ids = column(deals, stage).map((deal) => deal.id)
    const place = ids.indexOf(Number(over && !isColumn(over.id) ? over.id : active.id))

    let target: UniqueIdentifier | undefined
    if (event.code === 'ArrowUp') target = ids[place - 1]
    if (event.code === 'ArrowDown') target = ids[place + 1]
    if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
      const step = event.code === 'ArrowLeft' ? -1 : 1
      const next = STAGES[STAGES.findIndex(({ key }) => key === stage) + step]?.key
      const cards = next ? column(deals, next) : []
      target = cards[Math.min(place, cards.length - 1)]?.id ?? next
    }

    const rect = target !== undefined && droppableRects.get(target)
    if (!rect) return
    event.preventDefault()
    return { x: rect.left, y: rect.top }
  }
}
