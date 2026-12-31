import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useDeal } from '../../api/hooks'
import type { Deal } from '../../api/types'
import { LateTag, StageBadge } from '../../components/Badges'
import { ConfirmDelete } from '../../components/ConfirmDelete'
import { Details } from '../../components/Details'
import { Panel } from '../../components/Panel'
import { RecordPage } from '../../components/RecordPage'
import { Loaded } from '../../components/States'
import { formatDate } from '../../lib/dates'
import { money } from '../../lib/money'
import { isOpen } from '../../lib/stages'
import { useRecordId } from '../../lib/useRecordId'
import { TimelinePanel } from '../activities/TimelinePanel'
import { DealForm } from './DealForm'

export function DealPage() {
  const deal = useDeal(useRecordId())
  return <Loaded query={deal}>{(page) => <LoadedPage key={page.id} deal={page} />}</Loaded>
}

function LoadedPage({ deal }: { deal: Deal }) {
  const navigate = useNavigate()
  const [dialog, setDialog] = useState<'edit' | 'delete'>()
  const close = () => setDialog(undefined)

  return (
    <RecordPage
      title={deal.name}
      summary={
        <>
          <StageBadge stage={deal.stage} />
          {deal.late && <LateTag />}
        </>
      }
      list={{ to: '/deals', label: 'Deals' }}
      onEdit={() => setDialog('edit')}
      onDelete={() => setDialog('delete')}
      details={
        <Panel title="Details">
          <Details
            items={[
              ['Value', <span className="mono">{money(deal.value)}</span>],
              ['Probability of close', <span className="mono">{deal.probability}%</span>],
              ['Expected revenue', <span className="mono">{money(deal.expected_revenue)}</span>],
              [
                isOpen(deal.stage) ? 'Expected close date' : 'Close date',
                deal.close_date && <span className="mono">{formatDate(deal.close_date)}</span>,
              ],
              [
                'Organization',
                deal.organization_id ? (
                  <Link to={`/organizations/${deal.organization_id}`} className="link">
                    {deal.organization_name}
                  </Link>
                ) : (
                  'No organization'
                ),
              ],
              [
                'Main contact',
                deal.contact_id ? (
                  <Link to={`/contacts/${deal.contact_id}`} className="link">
                    {deal.contact_name}
                  </Link>
                ) : (
                  'No main contact'
                ),
              ],
            ]}
          />
        </Panel>
      }
    >
      <TimelinePanel kind="deals" id={deal.id} />
      {dialog === 'edit' && <DealForm deal={deal} onClose={close} />}
      {dialog === 'delete' && (
        <ConfirmDelete kind="deals" record={deal} onClose={close} onDeleted={() => navigate('/deals')} />
      )}
    </RecordPage>
  )
}
