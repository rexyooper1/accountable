import { Check } from 'lucide-react'
import { Checkbox } from 'radix-ui'
import { toast } from 'sonner'
import { messageOf } from '../api/client'
import { useMarkDone } from '../api/hooks'
import type { Entry } from '../api/types'
import styles from './FollowUpCheck.module.css'

interface FollowUpCheckProps {
  entry: Entry
  /** Called with the entry as it now looks: ticked, unticked, or put back if saving failed. */
  onTick?: (entry: Entry) => void
}

export function FollowUpCheck({ entry, onTick }: FollowUpCheckProps) {
  const markDone = useMarkDone()
  // The tick shows at once, and goes back if it couldn't be saved.
  const done = markDone.isPending ? markDone.variables.done : entry.done

  return (
    <Checkbox.Root
      className={styles.tick}
      aria-label={`Mark done: ${entry.description}`}
      checked={done}
      disabled={markDone.isPending}
      onCheckedChange={(checked) => {
        onTick?.({ ...entry, done: checked === true })
        markDone.mutate(
          { id: entry.id, done: checked === true },
          {
            onError: (error) => {
              onTick?.(entry)
              toast.error(messageOf(error))
            },
          },
        )
      }}
    >
      <Checkbox.Indicator asChild>
        <Check size={13} strokeWidth={3} aria-hidden />
      </Checkbox.Indicator>
    </Checkbox.Root>
  )
}
