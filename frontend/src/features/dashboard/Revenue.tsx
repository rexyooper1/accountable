import type { Dashboard } from '../../api/types'
import { monthName } from '../../lib/dates'
import { money } from '../../lib/money'
import { changeOnLastMonth } from './change'
import { RevenueChart } from './charts'
import styles from './Revenue.module.css'

/** The leading figure's size in pixels: 40, or smaller when it's too long to fit the panel. */
const sizeFor = (figure: string) => Math.min(40, Math.floor(430 / figure.length))

/** The panel that leads the dashboard: the key figures beside revenue won per month. */
export function Revenue({ summary, months }: Pick<Dashboard, 'summary' | 'months'>) {
  const [first, last, beforeLast] = [months[0]!, months.at(-1)!, months.at(-2)!]
  const total = months.reduce((sum, { revenue }) => sum + Math.round(revenue * 100), 0) / 100
  const [firstYear, lastYear] = [first.month.slice(0, 4), last.month.slice(0, 4)]
  const range = `${monthName(first.month)}${firstYear === lastYear ? '' : ` ${firstYear}`} to ${monthName(last.month)} ${lastYear}`

  const won = money(summary.won_this_month)

  return (
    <section className={styles.panel} aria-label="Revenue">
      <div className={styles.figures}>
        <div>
          <h2>Revenue won this month</h2>
          <p className={`mono ${styles.big}`} style={{ fontSize: sizeFor(won) }}>
            {won}
          </p>
          <p className={styles.change}>
            {changeOnLastMonth(summary.won_this_month, summary.won_last_month, beforeLast.month)}
          </p>
        </div>
        <dl>
          <div>
            <dt>Open pipeline</dt>
            <dd className="mono">{money(summary.open_value)}</dd>
          </div>
          <div>
            <dt>Expected revenue</dt>
            <dd className="mono">{money(summary.expected_revenue)}</dd>
          </div>
          <div>
            <dt>Win rate, 12 months</dt>
            <dd className="mono">{summary.win_rate === null ? '–' : `${Math.round(summary.win_rate)}%`}</dd>
          </div>
          <div>
            <dt>Overdue follow-ups</dt>
            <dd className={`mono ${summary.overdue_follow_ups > 0 ? styles.alert : ''}`}>
              {summary.overdue_follow_ups}
            </dd>
          </div>
        </dl>
      </div>
      <div className={styles.chart}>
        <h2>Revenue won per month</h2>
        <p className={styles.range}>
          {range} · {money(total)} in total
        </p>
        <RevenueChart months={months} />
      </div>
    </section>
  )
}
