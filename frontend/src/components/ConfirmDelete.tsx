import { AlertDialog } from 'radix-ui'
import { toast } from 'sonner'
import { messageOf } from '../api/client'
import { useDelete, useDeleteImpact, type DeletableKind, type RecordKind } from '../api/hooks'
import { deleteMessage } from '../lib/deleteMessage'
import { Button } from './Button'
import styles from './FormDialog.module.css'

interface ConfirmDeleteProps {
  record: { id: number; name: string }
  onClose: () => void
  /** Called as soon as the record is gone, such as to leave its page. */
  onDeleted?: () => void
}

/** Asks before deleting a record, saying what will happen to the records linked to it. */
export function ConfirmDelete({ kind, ...rest }: ConfirmDeleteProps & { kind: RecordKind }) {
  const impact = useDeleteImpact(kind, rest.record.id)
  return (
    <DeleteDialog
      {...rest}
      kind={kind}
      question={`Delete ${rest.record.name}?`}
      // Deleting waits until the person can read what it will do.
      consequence={
        impact.data
          ? deleteMessage(kind, impact.data)
          : impact.isError
            ? messageOf(impact.error)
            : 'Checking what is linked to it'
      }
      ready={impact.isSuccess}
    />
  )
}

export function ConfirmDeleteActivity(props: ConfirmDeleteProps & { hasFollowUp: boolean }) {
  const { hasFollowUp, ...rest } = props
  return (
    <DeleteDialog
      {...rest}
      kind="activities"
      question="Delete this activity?"
      consequence={
        hasFollowUp
          ? `"${rest.record.name}" and its follow-up will be removed.`
          : `"${rest.record.name}" will be removed from the timeline.`
      }
      ready
    />
  )
}

interface DeleteDialogProps extends ConfirmDeleteProps {
  kind: DeletableKind
  question: string
  consequence: string
  ready: boolean
}

function DeleteDialog({ kind, record, question, consequence, ready, onClose, onDeleted }: DeleteDialogProps) {
  const remove = useDelete(kind, record.id, () => {
    onDeleted?.()
    onClose()
    toast(kind === 'activities' ? 'Activity deleted' : `${record.name} deleted`)
  })

  return (
    <AlertDialog.Root open onOpenChange={(open) => !open && onClose()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={styles.overlay} />
        <AlertDialog.Content className={`${styles.dialog} ${styles.narrow}`}>
          <AlertDialog.Title>{question}</AlertDialog.Title>
          <AlertDialog.Description className={styles.consequence}>{consequence}</AlertDialog.Description>
          {remove.isError && (
            <p className={styles.problem} role="alert">
              {messageOf(remove.error)}
            </p>
          )}
          <footer className={styles.footer}>
            <AlertDialog.Cancel asChild>
              <Button variant="secondary">Cancel</Button>
            </AlertDialog.Cancel>
            <Button variant="danger" disabled={!ready || remove.isPending} onClick={() => remove.mutate()}>
              Delete
            </Button>
          </footer>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
