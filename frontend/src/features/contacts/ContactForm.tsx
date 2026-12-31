import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { useOrganizations, useSaveContact } from '../../api/hooks'
import type { Contact, Organization } from '../../api/types'
import { FormDialog, FormDialogLoading, Input, Select } from '../../components/FormDialog'
import { optionalEmail, optionalId, optionalText, requiredText } from '../../lib/fields'
import { STATUSES } from '../../lib/stages'

const schema = z.object({
  name: requiredText('Enter a name'),
  email: optionalEmail,
  phone: optionalText,
  job_title: optionalText,
  status: z.enum(['lead', 'qualified', 'customer']),
  organization_id: optionalId,
})

interface ContactFormProps {
  /** The contact to edit, or nothing to add one. */
  contact?: Contact
  /** The organization a new contact starts with. */
  organizationId?: number
  onClose: () => void
}

export function ContactForm(props: ContactFormProps) {
  const organizations = useOrganizations()
  // A select can only show a choice that's in its list, so the list comes first.
  if (!organizations.data) {
    return <FormDialogLoading title={titleFor(props.contact)} queries={[organizations]} onClose={props.onClose} />
  }
  return <LoadedContactForm {...props} organizations={organizations.data} />
}

const titleFor = (contact?: Contact) => (contact ? 'Edit contact' : 'Add contact')

function LoadedContactForm(props: ContactFormProps & { organizations: Organization[] }) {
  const { contact, organizationId, onClose, organizations } = props
  const save = useSaveContact(contact?.id)
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: contact?.name ?? '',
      email: contact?.email ?? '',
      phone: contact?.phone ?? '',
      job_title: contact?.job_title ?? '',
      status: contact?.status ?? 'lead',
      organization_id: String((contact ? contact.organization_id : organizationId) ?? ''),
    },
  })

  return (
    <FormDialog
      title={titleFor(contact)}
      submitLabel={contact ? 'Save' : 'Add contact'}
      form={form}
      onSubmit={async (values) => {
        await save.mutateAsync(values)
        toast(contact ? 'Contact saved' : 'Contact added')
      }}
      onClose={onClose}
    >
      <Input name="name" label="Name" />
      <Select name="organization_id" label="Organization" half>
        <option value="">No organization</option>
        {organizations.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </Select>
      <Input name="job_title" label="Job title" half />
      <Input name="email" label="Email" type="email" half />
      <Input name="phone" label="Phone" type="tel" half />
      <Select name="status" label="Status" half>
        {STATUSES.map(({ key, label }) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </Select>
    </FormDialog>
  )
}
