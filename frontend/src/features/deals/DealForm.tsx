import { zodResolver } from '@hookform/resolvers/zod'
import { useRef } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { useContacts, useOrganizations, useSaveDeal } from '../../api/hooks'
import type { Contact, Deal, Organization, Stage } from '../../api/types'
import { FormDialog, FormDialogLoading, Input, Select } from '../../components/FormDialog'
import { today } from '../../lib/dates'
import { dollars, optionalDate, optionalId, optionalPercentage, requiredId, requiredText } from '../../lib/fields'
import { isOpen, STAGES, usualProbability } from '../../lib/stages'
import { closeDateFor, groupContacts } from './dealFields'

const schema = z.object({
  name: requiredText('Enter a name'),
  organization_id: requiredId('Choose an organization'),
  contact_id: optionalId,
  stage: z.enum(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']),
  value: dollars,
  probability: optionalPercentage,
  close_date: optionalDate,
})

interface DealFormProps {
  /** The deal to edit, or nothing to add one. */
  deal?: Deal
  /** What a new deal starts with. */
  stage?: Stage
  organizationId?: number | null
  contactId?: number
  onClose: () => void
}

export function DealForm(props: DealFormProps) {
  const organizations = useOrganizations()
  const contacts = useContacts()
  // A select can only show a choice that's in its list, so the lists come first.
  if (!organizations.data || !contacts.data) {
    return (
      <FormDialogLoading title={titleFor(props.deal)} queries={[organizations, contacts]} onClose={props.onClose} />
    )
  }
  return <LoadedDealForm {...props} organizations={organizations.data} contacts={contacts.data} />
}

const titleFor = (deal?: Deal) => (deal ? 'Edit deal' : 'Add deal')

function LoadedDealForm(props: DealFormProps & { organizations: Organization[]; contacts: Contact[] }) {
  const { deal, onClose, organizations, contacts } = props
  const save = useSaveDeal(deal?.id)
  const firstStage = deal?.stage ?? props.stage ?? 'new'
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: deal?.name ?? '',
      organization_id: String((deal ? deal.organization_id : props.organizationId) ?? ''),
      contact_id: String((deal ? deal.contact_id : props.contactId) ?? ''),
      stage: firstStage as Stage,
      value: deal ? String(deal.value) : '',
      probability: String(deal?.probability ?? usualProbability(firstStage)),
      close_date: deal?.close_date ?? (isOpen(firstStage) ? '' : today()),
    },
  })

  const stage = form.watch('stage')
  const organizationId = Number(form.watch('organization_id')) || null
  const { theirs, others } = groupContacts(contacts, organizationId)

  const previousStage = useRef<Stage>(firstStage)
  function fillInForStage(next: Stage) {
    const { stage: _, ...entered } = form.getValues()
    const probability = next === deal?.stage ? deal.probability : usualProbability(next)
    form.setValue('probability', String(probability), { shouldValidate: form.formState.isSubmitted })
    form.setValue(
      'close_date',
      closeDateFor({ from: previousStage.current, to: next, entered: entered.close_date, deal, today: today() }),
    )
    previousStage.current = next
  }

  return (
    <FormDialog
      title={titleFor(deal)}
      submitLabel={deal ? 'Save' : 'Add deal'}
      form={form}
      onSubmit={async (values) => {
        await save.mutateAsync(values)
        toast(deal ? 'Deal saved' : 'Deal added')
      }}
      onClose={onClose}
    >
      <Input name="name" label="Name" />
      <Select name="organization_id" label="Organization" half>
        <option value="">Choose an organization</option>
        {organizations.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </Select>
      <Select name="contact_id" label="Main contact" half>
        <option value="">No main contact</option>
        {theirs.length > 0 && (
          <optgroup label={`At ${organizations.find(({ id }) => id === organizationId)?.name}`}>
            {theirs.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </optgroup>
        )}
        {others.length > 0 && (
          <optgroup label={theirs.length > 0 ? 'Everyone else' : 'Everyone'}>
            {others.map(({ id, name, organization_name }) => (
              <option key={id} value={id}>
                {organization_name ? `${name} (${organization_name})` : name}
              </option>
            ))}
          </optgroup>
        )}
      </Select>
      <Select name="stage" label="Stage" half onChange={(next) => fillInForStage(next as Stage)}>
        {STAGES.map(({ key, label }) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </Select>
      <Input name="probability" label="Probability (%)" inputMode="numeric" half />
      <Input name="value" label="Value (USD)" inputMode="decimal" placeholder="12,500" half />
      <Input name="close_date" label={isOpen(stage) ? 'Expected close date' : 'Actual close date'} type="date" half />
    </FormDialog>
  )
}
