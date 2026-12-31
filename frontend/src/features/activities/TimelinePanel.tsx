import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useTimeline } from '../../api/hooks'
import type { Entry } from '../../api/types'
import { Button } from '../../components/Button'
import { ConfirmDeleteActivity } from '../../components/ConfirmDelete'
import { Panel } from '../../components/Panel'
import { Empty, Loaded } from '../../components/States'
import { Timeline } from '../../components/Timeline'
import { EditActivityForm, LogActivityForm } from './ActivityForm'

/** The timeline on a contact's or a deal's page, with everything needed to add to it and change it. */
export function TimelinePanel({ kind, id }: { kind: 'contacts' | 'deals'; id: number }) {
  const timeline = useTimeline(kind, id)
  const [logging, setLogging] = useState(false)
  const [editing, setEditing] = useState<Entry>()
  const [deleting, setDeleting] = useState<Entry>()

  return (
    <Panel
      title="Timeline"
      summary="Newest first"
      aside={
        <Button variant="secondary" icon={Plus} onClick={() => setLogging(true)}>
          Log activity
        </Button>
      }
    >
      <Loaded query={timeline}>
        {(entries) =>
          entries.length ? (
            <Timeline
              entries={entries}
              linked={kind === 'contacts' ? 'deals' : 'none'}
              change={{ onEdit: setEditing, onDelete: setDeleting }}
            />
          ) : (
            <Empty>Nothing logged yet. Log a note, call or email to get started.</Empty>
          )
        }
      </Loaded>
      {logging && (
        <LogActivityForm
          target={kind === 'contacts' ? { contact_id: id } : { deal_id: id }}
          onClose={() => setLogging(false)}
        />
      )}
      {editing && <EditActivityForm entry={editing} onClose={() => setEditing(undefined)} />}
      {deleting && (
        <ConfirmDeleteActivity
          record={{ id: deleting.id, name: deleting.description }}
          hasFollowUp={deleting.follow_up_date !== null}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </Panel>
  )
}
