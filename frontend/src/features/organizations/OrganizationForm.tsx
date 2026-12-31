import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { useSaveOrganization } from '../../api/hooks'
import type { Organization } from '../../api/types'
import { FormDialog, Input, Textarea } from '../../components/FormDialog'
import { optionalText, requiredText } from '../../lib/fields'

const schema = z.object({
  name: requiredText('Enter a name'),
  website: optionalText,
  industry: optionalText,
  notes: optionalText,
})

interface OrganizationFormProps {
  /** The organization to edit, or nothing to add one. */
  organization?: Organization
  onClose: () => void
}

export function OrganizationForm({ organization, onClose }: OrganizationFormProps) {
  const save = useSaveOrganization(organization?.id)
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: organization?.name ?? '',
      website: organization?.website ?? '',
      industry: organization?.industry ?? '',
      notes: organization?.notes ?? '',
    },
  })

  return (
    <FormDialog
      title={organization ? 'Edit organization' : 'Add organization'}
      submitLabel={organization ? 'Save' : 'Add organization'}
      form={form}
      onSubmit={async (values) => {
        await save.mutateAsync(values)
        toast(organization ? 'Organization saved' : 'Organization added')
      }}
      onClose={onClose}
    >
      <Input name="name" label="Name" />
      <Input name="industry" label="Industry" half />
      <Input name="website" label="Website" half />
      <Textarea name="notes" label="Notes" />
    </FormDialog>
  )
}
