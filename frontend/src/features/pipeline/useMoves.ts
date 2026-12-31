import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useMoveDeal } from '../../api/hooks'
import type { Deal } from '../../api/types'
import { applyMove, type Move } from '../../lib/board'
import { today } from '../../lib/dates'

/**
 * The saved deals with the moves still being saved applied on top, so the board changes at once.
 * A move that can't be saved is simply no longer applied, which puts its card back.
 */
export function useMoves(saved: Deal[]) {
  const [pending, setPending] = useState<Move[]>([])
  const { mutateAsync } = useMoveDeal()

  const deals = useMemo(
    () => pending.reduce((current, move) => applyMove(current, move, today()), saved),
    [saved, pending],
  )

  async function move(next: Move) {
    setPending((moves) => [...moves, next])
    try {
      await mutateAsync(next)
    } catch {
      const name = saved.find((deal) => deal.id === next.id)?.name
      toast.error(`${name} couldn't be moved, so it's back where it was.`)
    } finally {
      setPending((moves) => moves.filter((other) => other !== next))
    }
  }

  return { deals, move }
}
