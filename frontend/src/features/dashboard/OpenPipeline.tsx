import { Link } from 'react-router'
import type { Dashboard } from '../../api/types'
import { Panel } from '../../components/Panel'
import { Tip } from '../../components/Tip'
import { money } from '../../lib/money'
import { stageLabel } from '../../lib/stages'
import { plural } from '../../lib/text'
import styles from './OpenPipeline.module.css'

/** Open value by stage: one stacked bar above a tile per stage. */
export function OpenPipeline({ summary, stages }: Pick<Dashboard, 'summary' | 'stages'>) {
  const share = (value: number) => (summary.open_value ? Math.round((100 * value) / summary.open_value) : 0)
  return (
    <Panel
      title="Open pipeline"
      summary={`${plural(summary.open_count, 'deal')} · ${money(summary.open_value)} open · ${money(summary.expected_revenue)} expected`}
      aside={
        <Link to="/pipeline" className="link">
          Open the board
        </Link>
      }
    >
      <div className={styles.bar}>
        {stages
          .filter(({ value }) => value > 0)
          .map(({ stage, value }) => (
            <Tip key={stage} text={`${stageLabel(stage)}: ${money(value)}, ${share(value)}% of open value`}>
              <div data-stage={stage} style={{ flexGrow: value }} />
            </Tip>
          ))}
      </div>
      <ul className={styles.stages}>
        {stages.map(({ stage, count, value, expected_revenue }) => (
          <li key={stage} data-stage={stage}>
            <h3>
              {stageLabel(stage)}
              <span className="mono">{plural(count, 'deal')}</span>
            </h3>
            <p className={`mono ${styles.value}`}>{money(value)}</p>
            <p className={`mono ${styles.expected}`}>{money(expected_revenue)} expected</p>
            <p className={styles.shareText}>{share(value)}% of open value</p>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
