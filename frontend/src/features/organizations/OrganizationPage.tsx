import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useOrganization } from '../../api/hooks'
import type { OrganizationPage as Page } from '../../api/types'
import { Button } from '../../components/Button'
import { ConfirmDelete } from '../../components/ConfirmDelete'
import { Details } from '../../components/Details'
import { ContactList, DealList } from '../../components/LinkedRecords'
import { Panel } from '../../components/Panel'
import { RecordPage } from '../../components/RecordPage'
import { Empty, Loaded } from '../../components/States'
import { websiteUrl } from '../../lib/links'
import { money } from '../../lib/money'
import { plural } from '../../lib/text'
import { useRecordId } from '../../lib/useRecordId'
import { ContactForm } from '../contacts/ContactForm'
import { DealForm } from '../deals/DealForm'
import { OrganizationForm } from './OrganizationForm'
import { OrganizationTimeline } from './OrganizationTimeline'

export function OrganizationPage() {
  const organization = useOrganization(useRecordId())
  return <Loaded query={organization}>{(page) => <LoadedPage key={page.id} organization={page} />}</Loaded>
}

function LoadedPage({ organization }: { organization: Page }) {
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<'edit' | 'delete' | 'contact' | 'deal'>()
  const close = () => setDialog(undefined)
  const { id, website, contacts, deals } = organization

  return (
    <RecordPage
      title={organization.name}
      summary={organization.industry}
      list={{ to: '/organizations', label: 'Organizations' }}
      onEdit={() => setDialog('edit')}
      onDelete={() => setDialog('delete')}
      details={
        <Panel title="Details">
          <Details
            items={[
              ['Industry', organization.industry],
              [
                'Website',
                website && (
                  <a href={websiteUrl(website)} target="_blank" rel="noreferrer" className="link">
                    {website}
                  </a>
                ),
              ],
              ['Open pipeline', <span className="mono">{money(organization.open_value)}</span>],
              ['Notes', organization.notes],
            ]}
          />
        </Panel>
      }
    >
      <Panel
        title="Contacts"
        summary={plural(contacts.length, 'contact')}
        aside={
          <Button variant="secondary" icon={Plus} onClick={() => setDialog('contact')}>
            Add contact
          </Button>
        }
      >
        {contacts.length ? <ContactList contacts={contacts} /> : <Empty>No contacts here yet.</Empty>}
      </Panel>
      <Panel
        title="Deals"
        summary={`${plural(deals.length, 'deal')}, ${organization.open_deal_count} open`}
        aside={
          <Button variant="secondary" icon={Plus} onClick={() => setDialog('deal')}>
            Add deal
          </Button>
        }
      >
        {deals.length ? <DealList deals={deals} /> : <Empty>No deals here yet.</Empty>}
      </Panel>
      <OrganizationTimeline id={id} />

      {dialog === 'edit' && <OrganizationForm organization={organization} onClose={close} />}
      {dialog === 'contact' && <ContactForm organizationId={id} onClose={close} />}
      {dialog === 'deal' && <DealForm organizationId={id} onClose={close} />}
      {dialog === 'delete' && (
        <ConfirmDelete
          kind="organizations"
          record={organization}
          onClose={close}
          onDeleted={() => navigate('/organizations')}
        />
      )}
    </RecordPage>
  )
}
