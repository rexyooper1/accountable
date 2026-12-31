import type { Dashboard } from '../../api/types'
import { Panel } from '../../components/Panel'
import { Empty } from '../../components/States'
import { Tip } from '../../components/Tip'
import { compactMoney, money } from '../../lib/money'
import { stageLabel } from '../../lib/stages'
import { plural } from '../../lib/text'
import styles from './Funnel.module.css'

export function Funnel({ steps }: { steps: Dashboard['funnel'] }) {
  const first = steps[0]?.value ?? 0
  return (
    <Panel title="Sales funnel" summary="Value reaching each stage, with share of New">
      {first === 0 ? (
        <Empty>No deals with a value yet.</Empty>
      ) : (
        <ol className={styles.funnel}>
          {steps.map(({ stage, count, value }) => (
            <Tip key={stage} text={`${stageLabel(stage)}: ${money(value)} from ${plural(count, 'deal')}`}>
              {/* Even the smallest step stays wide enough for its label. */}
              <li data-stage={stage} style={{ width: `${36 + (64 * value) / first}%` }}>
                <span>{stageLabel(stage)}</span>
                <span className="mono">
                  {compactMoney(value)}
                  <small>{Math.round((100 * value) / first)}%</small>
                </span>
              </li>
            </Tip>
          ))}
        </ol>
      )}
    </Panel>
  )
}
