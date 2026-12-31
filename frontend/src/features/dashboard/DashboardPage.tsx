import { FileText, Plus } from 'lucide-react'
import { useState } from 'react'
import { useDashboard } from '../../api/hooks'
import type { Dashboard } from '../../api/types'
import { Button } from '../../components/Button'
import { PageHeader } from '../../components/PageHeader'
import { Panel } from '../../components/Panel'
import { Loaded } from '../../components/States'
import { formatLongDate, today } from '../../lib/dates'
import { LogActivityAnywhereForm } from '../activities/ActivityForm'
import { DealForm } from '../deals/DealForm'
import { WonLostChart } from './charts'
import styles from './DashboardPage.module.css'
import { FollowUps } from './FollowUps'
import { Funnel } from './Funnel'
import { OpenPipeline } from './OpenPipeline'
import { RecentActivity } from './RecentActivity'
import { Revenue } from './Revenue'

export function DashboardPage() {
  const dashboard = useDashboard()
  const [dialog, setDialog] = useState<'activity' | 'deal'>()
  const close = () => setDialog(undefined)

  return (
    <>
      <PageHeader title="Dashboard" summary={formatLongDate(today())}>
        <Button variant="secondary" icon={FileText} onClick={() => setDialog('activity')}>
          Log activity
        </Button>
        <Button icon={Plus} onClick={() => setDialog('deal')}>
          Add deal
        </Button>
      </PageHeader>
      <Loaded query={dashboard}>{(figures) => <Figures {...figures} />}</Loaded>
      {dialog === 'activity' && <LogActivityAnywhereForm onClose={close} />}
      {dialog === 'deal' && <DealForm onClose={close} />}
    </>
  )
}

function Figures({ today, summary, months, stages, funnel, recent_activity, follow_ups }: Dashboard) {
  return (
    <div className={styles.figures}>
      <Revenue summary={summary} months={months} />
      <OpenPipeline summary={summary} stages={stages} />
      <div className={styles.halves}>
        <Funnel steps={funnel} />
        <Panel
          title="Deals won and lost"
          summary="Per month, by close date"
          aside={
            <div className={styles.legend}>
              <span data-stage="won">Won</span>
              <span data-stage="lost">Lost</span>
            </div>
          }
        >
          <WonLostChart months={months} />
        </Panel>
      </div>
      <div className={styles.lists}>
        <FollowUps followUps={follow_ups} today={today} />
        <RecentActivity entries={recent_activity} />
      </div>
    </div>
  )
}
