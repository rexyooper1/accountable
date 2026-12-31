import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import type { Dashboard } from '../../api/types'
import { monthAndYear, monthName } from '../../lib/dates'
import { compactMoney, money } from '../../lib/money'
import styles from './charts.module.css'

type Months = Dashboard['months']

// Recharts draws in SVG, where these are passed as attributes, so the brand's tokens work as they are.
const axis = {
  tickLine: false,
  axisLine: false,
  tick: { fill: 'var(--muted)', fontFamily: 'var(--mono)', fontSize: 10.5 },
}
const grid = <CartesianGrid vertical={false} stroke="var(--line)" />
const ANIMATION = 450

/** Revenue won per month, as a line with a soft fill under it. */
export function RevenueChart({ months }: { months: Months }) {
  return (
    <ResponsiveContainer width="100%" height={268}>
      <AreaChart data={months} margin={{ top: 14, right: 14, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="revenue-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--sea)" stopOpacity={0.28} />
            <stop offset="1" stopColor="var(--sea)" stopOpacity={0} />
          </linearGradient>
        </defs>
        {grid}
        <XAxis dataKey="month" tickFormatter={monthName} interval={0} height={28} tickMargin={8} {...axis} />
        <YAxis tickFormatter={compactMoney} width={52} {...axis} />
        <Tooltip
          cursor={{ stroke: 'var(--control)' }}
          content={(props) => <ChartTip {...props} describe={(value) => ['Revenue won', money(value)]} />}
        />
        <Area
          dataKey="revenue"
          type="linear"
          stroke="var(--sea)"
          strokeWidth={2.5}
          fill="url(#revenue-fill)"
          dot={({ key, cx, cy, index }) => {
            // This month stands out, filled in.
            const isLast = index === months.length - 1
            return (
              <circle
                key={key}
                cx={cx}
                cy={cy}
                r={isLast ? 5 : 3.5}
                fill={isLast ? 'var(--sea)' : '#fff'}
                stroke="var(--sea)"
                strokeWidth={2}
              />
            )
          }}
          activeDot={{ r: 5, fill: 'var(--sea)', stroke: '#fff', strokeWidth: 2 }}
          animationDuration={ANIMATION}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

/** Deals won and deals lost per month, side by side. */
export function WonLostChart({ months }: { months: Months }) {
  return (
    <ResponsiveContainer width="100%" height={218}>
      <BarChart data={months} margin={{ top: 14, right: 8, bottom: 0, left: 0 }} barGap={3}>
        {grid}
        <XAxis dataKey="month" tickFormatter={monthName} interval={0} height={28} tickMargin={8} {...axis} />
        <YAxis allowDecimals={false} tickCount={4} width={30} {...axis} />
        <Tooltip
          cursor={{ fill: 'var(--soft)' }}
          content={(props) => (
            <ChartTip {...props} describe={(value, key) => [key === 'won' ? 'Won' : 'Lost', String(value)]} />
          )}
        />
        <Bar dataKey="won" fill="var(--midnight)" radius={3} barSize={11} animationDuration={ANIMATION} />
        <Bar dataKey="lost" fill="var(--raspberry)" radius={3} barSize={11} animationDuration={ANIMATION} />
      </BarChart>
    </ResponsiveContainer>
  )
}

interface ChartTipProps extends Pick<TooltipContentProps, 'active' | 'label' | 'payload'> {
  /** The name and the exact figure to show for a value. */
  describe: (value: number, key: string) => [name: string, figure: string]
}

function ChartTip({ active, label, payload, describe }: ChartTipProps) {
  if (!active || !payload?.length) return null
  return (
    <div className={styles.tip}>
      <b>{monthAndYear(String(label))}</b>
      {payload.map((item) => {
        const [name, figure] = describe(Number(item.value), String(item.dataKey))
        return (
          <p key={name}>
            <i style={{ background: item.color }} />
            {name}
            <span className="mono">{figure}</span>
          </p>
        )
      })}
    </div>
  )
}
