import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useContacts } from '../../api/hooks'
import type { Contact, ContactStatus } from '../../api/types'
import { StatusBadge } from '../../components/Badges'
import { Button } from '../../components/Button'
import { ConfirmDelete } from '../../components/ConfirmDelete'
import { DataTable, type TableColumn } from '../../components/DataTable'
import { PageHeader } from '../../components/PageHeader'
import { RowActions } from '../../components/RowActions'
import { Loaded } from '../../components/States'
import { STATUSES } from '../../lib/stages'
import { plural } from '../../lib/text'
import { ContactForm } from './ContactForm'
import styles from './ContactsPage.module.css'

const columns: TableColumn<Contact>[] = [
  {
    id: 'name',
    width: 15,
    header: 'Name',
    value: (contact) => contact.name,
    cell: (contact) => (
      <Link to={`/contacts/${contact.id}`} className="link">
        {contact.name}
      </Link>
    ),
  },
  {
    id: 'status',
    width: 11.5,
    header: 'Status',
    // Sorts from lead to customer, not by the alphabet.
    value: (contact) => STATUSES.findIndex(({ key }) => key === contact.status),
    searchText: (contact) => contact.status,
    cell: (contact) => <StatusBadge status={contact.status} />,
  },
  { id: 'organization', width: 18, header: 'Organization', value: (contact) => contact.organization_name },
  { id: 'job-title', width: 17, header: 'Job title', value: (contact) => contact.job_title },
  { id: 'email', width: 18, header: 'Email', value: (contact) => contact.email },
  {
    id: 'phone',
    width: 13,
    header: 'Phone',
    value: (contact) => contact.phone,
    cell: (contact) => <span className="mono">{contact.phone}</span>,
  },
]

const FILTERS: { key: ContactStatus | 'all'; label: string }[] = [{ key: 'all', label: 'All' }, ...STATUSES]

export function ContactsPage() {
  const contacts = useContacts()
  const navigate = useNavigate()
  const [status, setStatus] = useState<ContactStatus | 'all'>('all')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Contact>()
  const [deleting, setDeleting] = useState<Contact>()

  const all = contacts.data
  const rows = useMemo(
    () => (status === 'all' ? all : all?.filter((contact) => contact.status === status)),
    [all, status],
  )

  return (
    <>
      <PageHeader title="Contacts" summary={all && plural(all.length, 'contact')}>
        <Button icon={Plus} onClick={() => setAdding(true)}>
          Add contact
        </Button>
      </PageHeader>
      <Loaded query={contacts}>
        {(everyone) => (
          <DataTable
            label="Contacts"
            columns={columns}
            rows={rows ?? everyone}
            onOpen={(contact) => navigate(`/contacts/${contact.id}`)}
            actions={(contact) => (
              <RowActions
                name={contact.name}
                onEdit={() => setEditing(contact)}
                onDelete={() => setDeleting(contact)}
              />
            )}
            empty={
              everyone.length ? 'No contacts with this status.' : 'No contacts yet. Add one to get started.'
            }
            filters={
              <div className={styles.filter} role="group" aria-label="Status">
                {FILTERS.map(({ key, label }) => (
                  <button key={key} type="button" aria-pressed={status === key} onClick={() => setStatus(key)}>
                    {label}
                  </button>
                ))}
              </div>
            }
          />
        )}
      </Loaded>
      {adding && <ContactForm onClose={() => setAdding(false)} />}
      {editing && <ContactForm contact={editing} onClose={() => setEditing(undefined)} />}
      {deleting && <ConfirmDelete kind="contacts" record={deleting} onClose={() => setDeleting(undefined)} />}
    </>
  )
}
