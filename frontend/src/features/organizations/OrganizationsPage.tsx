import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useOrganizations } from '../../api/hooks'
import type { Organization } from '../../api/types'
import { Button } from '../../components/Button'
import { ConfirmDelete } from '../../components/ConfirmDelete'
import { DataTable, type TableColumn } from '../../components/DataTable'
import { PageHeader } from '../../components/PageHeader'
import { RowActions } from '../../components/RowActions'
import { Loaded } from '../../components/States'
import { money } from '../../lib/money'
import { plural } from '../../lib/text'
import { OrganizationForm } from './OrganizationForm'

const columns: TableColumn<Organization>[] = [
  {
    id: 'name',
    width: 22,
    header: 'Name',
    value: (org) => org.name,
    cell: (org) => (
      <Link to={`/organizations/${org.id}`} className="link">
        {org.name}
      </Link>
    ),
  },
  { id: 'industry', width: 17, header: 'Industry', value: (org) => org.industry },
  { id: 'website', width: 21, header: 'Website', value: (org) => org.website },
  {
    id: 'contacts',
    width: 10,
    header: 'Contacts',
    align: 'right',
    value: (org) => org.contact_count,
    cell: (org) => <span className="mono">{org.contact_count}</span>,
  },
  {
    id: 'open-deals',
    width: 10.5,
    header: 'Open deals',
    align: 'right',
    value: (org) => org.open_deal_count,
    cell: (org) => <span className="mono">{org.open_deal_count}</span>,
  },
  {
    id: 'open-value',
    width: 12.5,
    header: 'Open pipeline',
    align: 'right',
    value: (org) => org.open_value,
    cell: (org) => <span className="mono">{money(org.open_value)}</span>,
  },
]

export function OrganizationsPage() {
  const organizations = useOrganizations()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Organization>()
  const [deleting, setDeleting] = useState<Organization>()

  return (
    <>
      <PageHeader
        title="Organizations"
        summary={organizations.data && plural(organizations.data.length, 'organization')}
      >
        <Button icon={Plus} onClick={() => setAdding(true)}>
          Add organization
        </Button>
      </PageHeader>
      <Loaded query={organizations}>
        {(rows) => (
          <DataTable
            label="Organizations"
            columns={columns}
            rows={rows}
            onOpen={(org) => navigate(`/organizations/${org.id}`)}
            actions={(org) => (
              <RowActions name={org.name} onEdit={() => setEditing(org)} onDelete={() => setDeleting(org)} />
            )}
            empty="No organizations yet. Add one to get started."
          />
        )}
      </Loaded>
      {adding && <OrganizationForm onClose={() => setAdding(false)} />}
      {editing && <OrganizationForm organization={editing} onClose={() => setEditing(undefined)} />}
      {deleting && (
        <ConfirmDelete kind="organizations" record={deleting} onClose={() => setDeleting(undefined)} />
      )}
    </>
  )
}
