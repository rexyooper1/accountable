import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useDeals } from '../../api/hooks'
import type { Deal } from '../../api/types'
import { LateTag, StageBadge } from '../../components/Badges'
import { Button } from '../../components/Button'
import { ConfirmDelete } from '../../components/ConfirmDelete'
import { DataTable, type TableColumn } from '../../components/DataTable'
import { PageHeader } from '../../components/PageHeader'
import { RowActions } from '../../components/RowActions'
import { Loaded } from '../../components/States'
import { openTotals } from '../../lib/board'
import { formatDate } from '../../lib/dates'
import { money } from '../../lib/money'
import { stageLabel, stageOrder } from '../../lib/stages'
import { plural } from '../../lib/text'
import { DealForm } from './DealForm'
import styles from './DealsPage.module.css'

const columns: TableColumn<Deal>[] = [
  {
    id: 'name',
    width: 14.5,
    header: 'Name',
    value: (deal) => deal.name,
    cell: (deal) => (
      <Link to={`/deals/${deal.id}`} className="link">
        {deal.name}
      </Link>
    ),
  },
  { id: 'organization', width: 13, header: 'Organization', value: (deal) => deal.organization_name },
  { id: 'contact', width: 10.5, header: 'Main contact', value: (deal) => deal.contact_name },
  {
    id: 'stage',
    width: 12.2,
    header: 'Stage',
    // Sorts in the order of the pipeline, not by the alphabet.
    value: (deal) => stageOrder(deal.stage),
    searchText: (deal) => stageLabel(deal.stage),
    cell: (deal) => <StageBadge stage={deal.stage} />,
  },
  {
    id: 'value',
    width: 9,
    header: 'Value',
    align: 'right',
    value: (deal) => deal.value,
    cell: (deal) => <span className="mono">{money(deal.value)}</span>,
  },
  {
    id: 'probability',
    width: 9,
    header: 'Probability',
    align: 'right',
    value: (deal) => deal.probability,
    cell: (deal) => <span className="mono">{deal.probability}%</span>,
  },
  {
    id: 'expected',
    width: 9.3,
    header: 'Expected revenue',
    align: 'right',
    value: (deal) => deal.expected_revenue,
    cell: (deal) => <span className="mono">{money(deal.expected_revenue)}</span>,
  },
  {
    id: 'close-date',
    width: 15.5,
    header: 'Close date',
    align: 'right',
    value: (deal) => deal.close_date,
    searchText: (deal) => (deal.late ? 'late' : ''),
    cell: (deal) => (
      <span className={styles.closeDate}>
        {deal.late && <LateTag />}
        <span className={`mono ${deal.late ? styles.late : ''}`}>
          {deal.close_date && formatDate(deal.close_date)}
        </span>
      </span>
    ),
  },
]

export function DealsPage() {
  const deals = useDeals()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Deal>()
  const [deleting, setDeleting] = useState<Deal>()
  const open = deals.data && openTotals(deals.data)

  return (
    <>
      <PageHeader
        title="Deals"
        summary={
          open && `${plural(deals.data!.length, 'deal')}, ${open.count} open worth ${money(open.value)}`
        }
      >
        <Button icon={Plus} onClick={() => setAdding(true)}>
          Add deal
        </Button>
      </PageHeader>
      <Loaded query={deals}>
        {(rows) => (
          <DataTable
            label="Deals"
            columns={columns}
            rows={rows}
            onOpen={(deal) => navigate(`/deals/${deal.id}`)}
            actions={(deal) => (
              <RowActions name={deal.name} onEdit={() => setEditing(deal)} onDelete={() => setDeleting(deal)} />
            )}
            empty="No deals yet. Add one to get started."
          />
        )}
      </Loaded>
      {adding && <DealForm onClose={() => setAdding(false)} />}
      {editing && <DealForm deal={editing} onClose={() => setEditing(undefined)} />}
      {deleting && <ConfirmDelete kind="deals" record={deleting} onClose={() => setDeleting(undefined)} />}
    </>
  )
}
