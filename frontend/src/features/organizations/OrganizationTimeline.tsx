import { useTimeline } from '../../api/hooks'
import { Panel } from '../../components/Panel'
import { Empty, Loaded } from '../../components/States'
import { Timeline } from '../../components/Timeline'

/** Everything logged on an organization's contacts and deals. It's added to and changed on their own pages. */
export function OrganizationTimeline({ id }: { id: number }) {
  return (
    <Panel title="Timeline" summary="From its contacts and deals, newest first">
      <Loaded query={useTimeline('organizations', id)}>
        {(entries) =>
          entries.length ? (
            <Timeline entries={entries} linked="all" />
          ) : (
            <Empty>Nothing logged yet. Activities logged on its contacts and deals show here.</Empty>
          )
        }
      </Loaded>
    </Panel>
  )
}
