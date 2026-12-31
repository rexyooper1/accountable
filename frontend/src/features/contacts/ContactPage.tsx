import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useContact } from '../../api/hooks'
import type { ContactPage as Page } from '../../api/types'
import { StatusBadge } from '../../components/Badges'
import { Button } from '../../components/Button'
import { ConfirmDelete } from '../../components/ConfirmDelete'
import { Details } from '../../components/Details'
import { DealList } from '../../components/LinkedRecords'
import { Panel } from '../../components/Panel'
import { RecordPage } from '../../components/RecordPage'
import { Empty, Loaded } from '../../components/States'
import { plural } from '../../lib/text'
import { useRecordId } from '../../lib/useRecordId'
import { TimelinePanel } from '../activities/TimelinePanel'
import { DealForm } from '../deals/DealForm'
import { ContactForm } from './ContactForm'

export function ContactPage() {
  const contact = useContact(useRecordId())
  return <Loaded query={contact}>{(page) => <LoadedPage key={page.id} contact={page} />}</Loaded>
}

function LoadedPage({ contact }: { contact: Page }) {
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<'edit' | 'delete' | 'deal'>()
  const close = () => setDialog(undefined)
  const { id, organization_id, organization_name, email, phone, deals } = contact

  return (
    <RecordPage
      title={contact.name}
      summary={[contact.job_title, organization_name].filter(Boolean).join(', ')}
      list={{ to: '/contacts', label: 'Contacts' }}
      onEdit={() => setDialog('edit')}
      onDelete={() => setDialog('delete')}
      details={
        <Panel title="Details">
          <Details
            items={[
              ['Status', <StatusBadge status={contact.status} />],
              [
                'Organization',
                organization_id ? (
                  <Link to={`/organizations/${organization_id}`} className="link">
                    {organization_name}
                  </Link>
                ) : (
                  'No organization'
                ),
              ],
              ['Job title', contact.job_title],
              [
                'Email',
                email && (
                  <a href={`mailto:${email}`} className="link">
                    {email}
                  </a>
                ),
              ],
              ['Phone', phone && <span className="mono">{phone}</span>],
            ]}
          />
        </Panel>
      }
    >
      <Panel
        title="Deals"
        summary={`${plural(deals.length, 'deal')} as main contact`}
        aside={
          <Button variant="secondary" icon={Plus} onClick={() => setDialog('deal')}>
            Add deal
          </Button>
        }
      >
        {deals.length ? <DealList deals={deals} /> : <Empty>No deals with them yet.</Empty>}
      </Panel>
      <TimelinePanel kind="contacts" id={id} />

      {dialog === 'edit' && <ContactForm contact={contact} onClose={close} />}
      {dialog === 'deal' && <DealForm organizationId={organization_id} contactId={id} onClose={close} />}
      {dialog === 'delete' && (
        <ConfirmDelete
          kind="contacts"
          record={contact}
          onClose={close}
          onDeleted={() => navigate('/contacts')}
        />
      )}
    </RecordPage>
  )
}
