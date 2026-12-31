import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useDeals } from '../../api/hooks'
import type { Deal, Stage } from '../../api/types'
import { Button } from '../../components/Button'
import { PageHeader } from '../../components/PageHeader'
import { Loaded } from '../../components/States'
import { openTotals, totals } from '../../lib/board'
import { compactMoney, money } from '../../lib/money'
import { isOpen, STAGES } from '../../lib/stages'
import { DealForm } from '../deals/DealForm'
import { Board } from './Board'
import styles from './PipelinePage.module.css'
import { useMoves } from './useMoves'

export function PipelinePage() {
  const deals = useDeals()
  const [addingTo, setAddingTo] = useState<Stage>()

  return (
    <>
      <PageHeader title="Pipeline" summary="Drag a card to change its stage or its place in a column">
        <Button icon={Plus} onClick={() => setAddingTo('new')}>
          Add deal
        </Button>
      </PageHeader>
      <Loaded query={deals}>{(saved) => <Pipeline saved={saved} onAdd={setAddingTo} />}</Loaded>
      {addingTo && <DealForm stage={addingTo} onClose={() => setAddingTo(undefined)} />}
    </>
  )
}

function Pipeline({ saved, onAdd }: { saved: Deal[]; onAdd: (stage: Stage) => void }) {
  const { deals, move } = useMoves(saved)
  return (
    <>
      <OpenPipeline deals={deals} />
      <Board deals={deals} onMove={(next) => void move(next)} onAdd={onAdd} />
    </>
  )
}

function OpenPipeline({ deals }: { deals: Deal[] }) {
  const { count, value, expected } = openTotals(deals)
  const stages = STAGES.filter(({ key }) => isOpen(key))
    .map((stage) => ({ ...stage, value: totals(deals.filter((deal) => deal.stage === stage.key)).value }))
    .filter((stage) => stage.value > 0)
  return (
    <section className={styles.overview} aria-label="Open pipeline">
      <dl>
        <div>
          <dt>Open deals</dt>
          <dd className="mono">{count}</dd>
        </div>
        <div>
          <dt>Open value</dt>
          <dd className="mono">{money(value)}</dd>
        </div>
        <div>
          <dt>Expected revenue</dt>
          <dd className="mono">{money(expected)}</dd>
        </div>
      </dl>
      <div className={styles.share}>
        {stages.map((stage) => (
          <div
            key={stage.key}
            data-stage={stage.key}
            style={{ flexGrow: stage.value }}
            title={`${stage.label}: ${money(stage.value)}`}
          >
            {stage.label}
            <span className="mono">{compactMoney(stage.value)}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
