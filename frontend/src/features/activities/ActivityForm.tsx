import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { useContacts, useDeals, useLogActivity, useSaveActivity } from '../../api/hooks'
import type { ActivityTarget, Contact, Deal, Entry } from '../../api/types'
import { FormDialog, FormDialogLoading, Input, Select, Textarea } from '../../components/FormDialog'
import { nowExactly, nowForInput } from '../../lib/dates'
import { optionalText, requiredText } from '../../lib/fields'

const fields = z.object({
  type: z.enum(['note', 'call', 'email']),
  description: requiredText('Enter a description'),
  occurred_at: requiredText('Enter a date and time'),
  follow_up_date: optionalText,
})

function ActivityFields() {
  return (
    <>
      <Select name="type" label="Type" half>
        <option value="note">Note</option>
        <option value="call">Call</option>
        <option value="email">Email</option>
      </Select>
      <Input name="occurred_at" label="Date and time" type="datetime-local" half />
      <Textarea name="description" label="Description" />
      <Input name="follow_up_date" label="Follow-up date" type="date" half />
    </>
  )
}

/** What a new activity starts with. */
const blank = () => ({ type: 'note' as const, description: '', occurred_at: nowForInput(), follow_up_date: '' })

/** Saves a new activity. A time left as "now" is saved to the second, so it sorts correctly. */
function useLog(startedAt: string) {
  const log = useLogActivity()
  return async (values: z.output<typeof fields>, target: ActivityTarget) => {
    const occurred_at = values.occurred_at === startedAt ? nowExactly() : values.occurred_at
    await log.mutateAsync({ ...values, occurred_at, ...target })
    toast('Activity logged')
  }
}

export function LogActivityForm({ target, onClose }: { target: ActivityTarget; onClose: () => void }) {
  const form = useForm({ resolver: zodResolver(fields), defaultValues: blank() })
  const log = useLog(form.formState.defaultValues!.occurred_at!)
  return (
    <FormDialog
      title="Log activity"
      submitLabel="Log activity"
      form={form}
      onSubmit={(values) => log(values, target)}
      onClose={onClose}
    >
      <ActivityFields />
    </FormDialog>
  )
}

export function EditActivityForm({ entry, onClose }: { entry: Entry; onClose: () => void }) {
  const save = useSaveActivity(entry.id)
  const form = useForm({
    resolver: zodResolver(fields),
    defaultValues: {
      // Stage changes have no edit button, so this is always a note, a call or an email.
      type: entry.type === 'stage_change' ? 'note' : entry.type,
      description: entry.description,
      occurred_at: entry.occurred_at.slice(0, 16),
      follow_up_date: entry.follow_up_date ?? '',
    },
  })
  return (
    <FormDialog
      title="Edit activity"
      submitLabel="Save"
      form={form}
      onSubmit={async (values) => {
        const untouched = values.occurred_at === entry.occurred_at.slice(0, 16)
        await save.mutateAsync(untouched ? { ...values, occurred_at: entry.occurred_at } : values)
        toast('Activity saved')
      }}
      onClose={onClose}
    >
      <ActivityFields />
    </FormDialog>
  )
}

/** For logging an activity from the dashboard, where the contact or deal is still to be chosen. */
export function LogActivityAnywhereForm({ onClose }: { onClose: () => void }) {
  const contacts = useContacts()
  const deals = useDeals()
  if (!contacts.data || !deals.data) {
    return <FormDialogLoading title="Log activity" queries={[contacts, deals]} onClose={onClose} />
  }
  return <LoadedAnywhereForm contacts={contacts.data} deals={deals.data} onClose={onClose} />
}

const withTarget = fields.extend({ about: requiredText('Choose a deal or a contact') })

function LoadedAnywhereForm(props: { contacts: Contact[]; deals: Deal[]; onClose: () => void }) {
  const form = useForm({ resolver: zodResolver(withTarget), defaultValues: { ...blank(), about: '' } })
  const log = useLog(form.formState.defaultValues!.occurred_at!)
  return (
    <FormDialog
      title="Log activity"
      submitLabel="Log activity"
      form={form}
      onSubmit={({ about, ...values }) => {
        const [kind, id] = about.split(':')
        return log(values, kind === 'deal' ? { deal_id: Number(id) } : { contact_id: Number(id) })
      }}
      onClose={props.onClose}
    >
      <Select name="about" label="Deal or contact">
        <option value="">Choose a deal or a contact</option>
        <optgroup label="Deals">
          {props.deals.map(({ id, name }) => (
            <option key={id} value={`deal:${id}`}>
              {name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Contacts">
          {props.contacts.map(({ id, name }) => (
            <option key={id} value={`contact:${id}`}>
              {name}
            </option>
          ))}
        </optgroup>
      </Select>
      <ActivityFields />
    </FormDialog>
  )
}
