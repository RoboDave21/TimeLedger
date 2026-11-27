/**
 * The flextime balance at each month end over all months SAP has balances
 * for: TimeLedger as the flextime line, SAP's month end as a small circle on
 * it, a month that differs as a square in the warning tone, a month without
 * statement as a gap ("Feb missing"), a reset labelled "to 40 h". Built from
 * the Insights chart pieces (rules: docs/DESIGN.md, "Charts").
 */
import { useMemo } from 'react'
import { CartesianGrid, ComposedChart, Line, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts'
import type { FlexChain, FlexChainMonth } from '@shared/stats'
import type { Hc } from '@shared/types'
import { useFormat, useT } from '@renderer/i18n'
import { ChartFrame } from '@renderer/features/insights/charts/ChartFrame'
import { ChartLegend } from '@renderer/features/insights/charts/ChartLegend'
import { ChartTooltip, hoveredRow } from '@renderer/features/insights/charts/ChartTooltip'
import { CHART, GRID, X_AXIS, yAxisProps } from '@renderer/features/insights/charts/chartTheme'
import { rangeTicks } from '@renderer/features/insights/charts/ticks'
import { useMonthNames } from './useMonthNames'
import styles from './History.module.css'

const HEIGHT = 190
/** Up to this many months every month gets a tick; beyond, only each January (the year). */
const MONTH_TICKS = 18
const WARN = { fill: 'var(--color-warning-bg)', stroke: 'var(--color-warning-fg)' }
/** Where the "Feb missing" label sits on the gap of a month without statement. */
const MISSING_LABEL_AT = 'insideBottom' as const
const POINT = { fill: 'var(--color-surface)', stroke: 'var(--color-text)' }

interface Row {
  key: string
  m: FlexChainMonth
  /** TimeLedger's month end; null in a month without statement (the line has a gap). */
  app: Hc | null
  sap: Hc | null
}

interface PointProps {
  cx?: number
  cy?: number
  index?: number
  payload?: Row
}

function SapPoint({ cx, cy, payload }: PointProps) {
  if (cx === undefined || cy === undefined || !payload || payload.sap === null) return <g />
  if (payload.m.diffHc)
    return <rect x={cx - 4} y={cy - 4} width={8} height={8} {...WARN} strokeWidth={1.3} />
  return <circle cx={cx} cy={cy} r={3} {...POINT} strokeWidth={1.3} />
}

export function FlexChart({ chain }: { chain: FlexChain }) {
  const t = useT()
  const fmt = useFormat()
  const names = useMonthNames()
  const rows = useMemo<Row[]>(
    () =>
      chain.months.map((m) => ({
        key: m.month,
        m,
        app: m.sap === null ? null : m.endHc,
        sap: m.sapEndHc
      })),
    [chain]
  )
  const values = rows.flatMap((r) => [r.app, r.sap].filter((v): v is Hc => v !== null))
  const longRange = rows.length > MONTH_TICKS
  const ticks = longRange ? rows.filter((r) => r.key.endsWith('-01')).map((r) => r.key) : undefined
  const spansYears = chain.first.slice(0, 4) !== chain.last.slice(0, 4)
  const tickText = (key: string): string =>
    longRange
      ? key.slice(0, 4)
      : spansYears
        ? `${names.abbrev(key)} ${key.slice(2, 4)}`
        : names.abbrev(key)
  const hours = (hc: Hc): string => fmt.hours(hc, { unit: true })
  // An unclear month (SAP's month end and next opening disagree) has no SAP point.
  const sapText = (r: Row): string =>
    r.m.sapUnclear
      ? t('balanceHistory.flex.unclear')
      : r.sap === null
        ? t('balanceHistory.noStatement')
        : hours(r.sap)

  const tooltip = (props: { active?: boolean; payload?: readonly unknown[] }) => {
    const row = hoveredRow<Row>(props)
    if (!row) return null
    const lines = [
      {
        key: 'app',
        label: t('balanceHistory.flex.columns.app'),
        color: CHART.balance,
        value: hours(row.m.endHc)
      },
      {
        key: 'sap',
        label: t('balanceHistory.flex.chart.sap'),
        value: sapText(row)
      }
    ]
    if (row.m.diffHc)
      lines.push({
        key: 'diff',
        label: t('balanceHistory.flex.chart.difference'),
        value: fmt.signedHours(row.m.diffHc, { unit: true })
      })
    return <ChartTooltip title={names.long(row.key)} lines={lines} />
  }

  const resetLabel = (p: { x?: number | string; y?: number | string; index?: number }) => {
    const row = p.index === undefined ? undefined : rows[p.index]
    if (!row || row.m.resetHc === 0 || p.x === undefined || p.y === undefined) return <g />
    return (
      <text x={Number(p.x)} y={Number(p.y) + 16} textAnchor="middle" className={styles.chartLabel}>
        {t('balanceHistory.flex.chart.reset')}
      </text>
    )
  }

  const table = {
    caption: t('balanceHistory.flex.chart.caption'),
    headers: [
      t('balanceHistory.flex.chart.month'),
      t('balanceHistory.flex.columns.app'),
      t('balanceHistory.flex.chart.sap')
    ],
    rows: rows.map((r) => [names.long(r.key), hours(r.m.endHc), sapText(r)])
  }

  return (
    <div className={styles.chartCard}>
      <ChartLegend
        entries={[
          {
            key: 'app',
            label: t('balanceHistory.flex.chart.app'),
            color: CHART.balance,
            kind: 'line'
          },
          {
            key: 'sap',
            label: t('balanceHistory.flex.chart.sap'),
            color: POINT.stroke,
            kind: 'circle'
          },
          {
            key: 'diff',
            label: t('balanceHistory.flex.chart.differs'),
            color: WARN.stroke,
            fill: WARN.fill,
            kind: 'square'
          }
        ]}
      />
      <ChartFrame table={table} height={HEIGHT}>
        <ComposedChart data={rows} margin={{ top: 12, bottom: 4, left: 0, right: 12 }}>
          <CartesianGrid {...GRID} />
          <XAxis
            {...X_AXIS}
            dataKey="key"
            ticks={ticks}
            interval={longRange ? 0 : 'preserveStartEnd'}
            tickFormatter={tickText}
          />
          <YAxis {...yAxisProps(fmt, values, rangeTicks(values, 5))} />
          <Tooltip content={tooltip} cursor={{ stroke: CHART.cursor }} isAnimationActive={false} />
          {rows
            .filter((r) => r.m.sap === null)
            .map((r) => (
              <ReferenceLine
                key={r.key}
                x={r.key}
                stroke="none"
                label={{
                  value: t('balanceHistory.flex.chart.missing', { month: names.abbrev(r.key) }),
                  position: MISSING_LABEL_AT,
                  className: styles.chartLabel
                }}
              />
            ))}
          <Line
            dataKey="app"
            type="linear"
            stroke={CHART.balance}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 3.5 }}
            connectNulls={false}
            label={resetLabel}
            isAnimationActive={false}
          />
          <Line
            dataKey="sap"
            stroke="none"
            dot={(p: unknown) => {
              const props = p as PointProps & { key?: string }
              return <SapPoint key={props.key} {...props} />
            }}
            activeDot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ChartFrame>
    </div>
  )
}
