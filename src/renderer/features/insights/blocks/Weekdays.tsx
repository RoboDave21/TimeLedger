/**
 * "Weekdays": the average worked hours per weekday on normal working days
 * (bars, value on top) against the target of that weekday (the same quiet
 * line as in "Hours over time"). Shows the typical week.
 */
import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import type { Hc } from '@shared/types'
import { useFormat, useT } from '@renderer/i18n'
import { ChartFrame } from '../charts/ChartFrame'
import { ChartLegend } from '../charts/ChartLegend'
import { ChartTooltip, hoveredRow } from '../charts/ChartTooltip'
import { CHART, GRID, MAX_BAR_SIZE, X_AXIS, yAxisProps } from '../charts/chartTheme'
import { makeTargetMarker, TARGET_MARKER_Z, topOf, type MarkedRow } from '../charts/TargetMarker'
import type { InsightsModel } from '../logic/insightsModel'
import { Block } from '../parts/Block'

interface Row extends MarkedRow {
  key: number
  label: string
  title: string
  days: number
}

export function Weekdays({ model }: { model: InsightsModel }) {
  const t = useT()
  const fmt = useFormat()
  const hours = (hc: Hc): string => fmt.hours(hc, { trimZeros: true })
  const rows = useMemo<Row[]>(
    () =>
      model.weekdays.map((w) => ({
        key: w.weekday,
        label: fmt.weekdayShort(w.weekday),
        title: fmt.weekdayLong(w.weekday),
        totalHc: w.averageHc,
        targetHc: w.scheduleHc,
        topHc: topOf(w.averageHc, w.scheduleHc),
        days: w.days
      })),
    [model.weekdays, fmt]
  )
  const marker = useMemo(
    () => makeTargetMarker((r) => fmt.hours(r.totalHc, { trimZeros: true })),
    [fmt]
  )
  const averageLabel = t('insights.weekdays.average')
  const targetLabel = t('insights.weekdays.target')

  const tooltip = (props: { active?: boolean; payload?: readonly unknown[] }) => {
    const row = hoveredRow<Row>(props)
    if (!row) return null
    return (
      <ChartTooltip
        title={row.title}
        lines={[
          { key: 'avg', label: averageLabel, color: CHART.worked, value: hours(row.totalHc) },
          { key: 'target', label: targetLabel, color: CHART.target, value: hours(row.targetHc) },
          {
            key: 'days',
            label:
              row.days > 0
                ? t('insights.weekdays.days', { count: String(row.days) })
                : t('insights.weekdays.noDays'),
            value: ''
          }
        ]}
      />
    )
  }

  const table = {
    caption: t('insights.weekdays.tableCaption'),
    headers: [t('insights.weekdays.title'), averageLabel, targetLabel, t('insights.table.days')],
    rows: rows.map((r) => [r.title, hours(r.totalHc), hours(r.targetHc), String(r.days)])
  }

  return (
    <Block
      title={t('insights.weekdays.title')}
      subtitle={t('insights.weekdays.subtitle')}
      info={t('insights.weekdays.info')}
    >
      <ChartFrame table={table} height={210}>
        <BarChart
          data={rows}
          margin={{ top: 20, right: 8, bottom: 0, left: 0 }}
          barCategoryGap="30%"
        >
          <CartesianGrid {...GRID} />
          <XAxis {...X_AXIS} dataKey="label" />
          <XAxis xAxisId="marker" dataKey="label" hide />
          <YAxis
            {...yAxisProps(
              fmt,
              rows.map((r) => r.topHc)
            )}
          />
          <Tooltip content={tooltip} cursor={{ fill: CHART.cursor }} isAnimationActive={false} />
          <Bar
            maxBarSize={MAX_BAR_SIZE}
            dataKey="totalHc"
            fill={CHART.worked}
            isAnimationActive={false}
          />
          <Bar
            maxBarSize={MAX_BAR_SIZE}
            xAxisId="marker"
            dataKey="topHc"
            shape={marker}
            zIndex={TARGET_MARKER_Z}
            isAnimationActive={false}
            activeBar={false}
          />
        </BarChart>
      </ChartFrame>
      <ChartLegend
        entries={[
          { key: 'avg', label: averageLabel, color: CHART.worked },
          { key: 'target', label: targetLabel, color: CHART.target, kind: 'line' }
        ]}
      />
    </Block>
  )
}
