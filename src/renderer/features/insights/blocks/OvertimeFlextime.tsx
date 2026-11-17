/**
 * "Overtime and flextime": two panels over the same columns (buckets). On
 * top the running flextime balance at the end of each bucket as a line, with
 * its own axis scaled to the balance; below the overtime earned in each
 * bucket as bars (green above zero, red below, with the signed value), with
 * their own axis, so 6 h in a week fills a real part of the panel instead of
 * a sliver under a 200 h balance. The two are different numbers (the balance
 * also moves with payouts and corrections), which the legend and tooltip say
 * in words. Hovering either panel marks the same column in both (`syncId`).
 */
import { useMemo } from 'react'
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'
import type { Hc } from '@shared/types'
import { useFormat, useT } from '@renderer/i18n'
import { ChartFrame } from '../charts/ChartFrame'
import { ChartLegend } from '../charts/ChartLegend'
import { ChartTooltip, hoveredRow } from '../charts/ChartTooltip'
import {
  bucketLabel,
  bucketTitle,
  CHART,
  GRID,
  MAX_BAR_SIZE,
  MAX_LABELLED_BARS,
  overtimeColor,
  spansYears,
  X_AXIS,
  yAxisProps
} from '../charts/chartTheme'
import { type AxisScale, hourTicks, rangeTicks } from '../charts/ticks'
import type { InsightsModel } from '../logic/insightsModel'
import { Block } from '../parts/Block'
import { overtimeBarLabel } from './overtimeBarLabel'

/** Panel heights in px (top: balance line, bottom: bars incl. the x axis). Tune here. */
const LINE_PANEL_H = 144
const BAR_PANEL_H = 132
/** Room above a positive bar for its label, and below a negative one (px). */
const LABEL_ROOM = 16
/** The bar panel's x axis (recharts' default height). */
const X_AXIS_H = 30
/** Both panels use the same side margins and axis width, so their columns line up. */
const SIDE = { left: 0, right: 8 }
const SYNC_ID = 'insights-overtime-flextime'

interface Row {
  key: string
  label: string
  title: string
  overtimeHc: Hc
  balanceHc: Hc
}

export function OvertimeFlextime({ model }: { model: InsightsModel }) {
  const t = useT()
  const fmt = useFormat()
  const { buckets, bucketKind } = model
  const rows = useMemo<Row[]>(() => {
    const withYear = spansYears(buckets)
    return buckets.map((b) => ({
      key: b.key,
      label: bucketLabel(fmt, b, withYear),
      title: bucketTitle(fmt, b),
      overtimeHc: b.summary.overtimeHc,
      balanceHc: b.flextimeEndHc
    }))
  }, [buckets, fmt])

  const signed = (hc: Hc): string => fmt.signedHours(hc, { trimZeros: true })
  const overtimeLabel = t('insights.overtime.overtime')
  const balanceLabel = t('insights.overtime.balance')
  const labelled = rows.length <= MAX_LABELLED_BARS

  const balances = rows.map((r) => r.balanceHc)
  const overtimes = rows.map((r) => r.overtimeHc)
  const barScale = barAxis(overtimes, labelled)

  const tooltip = (props: { active?: boolean; payload?: readonly unknown[] }) => {
    const row = hoveredRow<Row>(props)
    if (!row) return null
    return (
      <ChartTooltip
        title={row.title}
        lines={[
          { key: 'bal', label: balanceLabel, color: CHART.balance, value: signed(row.balanceHc) },
          {
            key: 'ot',
            label: overtimeLabel,
            color: overtimeColor(row.overtimeHc),
            value: signed(row.overtimeHc)
          }
        ]}
      />
    )
  }

  const table = {
    caption: t('insights.overtime.tableCaption', { bucket: t(`insights.bucket.${bucketKind}`) }),
    headers: [t(`insights.bucket.${bucketKind}Header`), overtimeLabel, balanceLabel],
    rows: rows.map((r) => [r.title, signed(r.overtimeHc), signed(r.balanceHc)])
  }

  return (
    <Block
      title={t('insights.overtime.title')}
      lead={t(
        bucketKind === 'week'
          ? 'insights.overtime.subtitleWeeks'
          : 'insights.overtime.subtitleMonths'
      )}
    >
      <ChartFrame table={table} heights={[LINE_PANEL_H, BAR_PANEL_H]}>
        <ComposedChart
          data={rows}
          syncId={SYNC_ID}
          margin={{ top: 10, bottom: 14, ...SIDE }}
          barCategoryGap="28%"
        >
          <CartesianGrid {...GRID} />
          <XAxis dataKey="label" scale="band" hide />
          <YAxis {...yAxisProps(fmt, balances, rangeTicks(balances))} />
          <ReferenceLine y={0} stroke={CHART.axis} />
          <Tooltip content={tooltip} cursor={{ fill: CHART.cursor }} isAnimationActive={false} />
          <Line
            dataKey="balanceHc"
            type="linear"
            stroke={CHART.balance}
            strokeWidth={2}
            dot={{ r: 2.5, fill: CHART.balance, strokeWidth: 0 }}
            activeDot={{ r: 4 }}
            isAnimationActive={false}
          />
        </ComposedChart>
        <ComposedChart
          data={rows}
          syncId={SYNC_ID}
          margin={{ top: LABEL_ROOM, bottom: 0, ...SIDE }}
          barCategoryGap="28%"
        >
          <CartesianGrid {...GRID} />
          <XAxis {...X_AXIS} dataKey="label" height={X_AXIS_H} />
          <YAxis {...yAxisProps(fmt, overtimes, barScale)} />
          <ReferenceLine y={0} stroke={CHART.axis} />
          <Tooltip content={() => null} cursor={{ fill: CHART.cursor }} isAnimationActive={false} />
          <Bar maxBarSize={MAX_BAR_SIZE} dataKey="overtimeHc" isAnimationActive={false}>
            {rows.map((r) => (
              <Cell key={r.key} fill={overtimeColor(r.overtimeHc)} />
            ))}
            {labelled && <LabelList dataKey="overtimeHc" content={overtimeBarLabel(signed)} />}
          </Bar>
        </ComposedChart>
      </ChartFrame>
      <ChartLegend
        entries={[
          { key: 'balance', label: balanceLabel, color: CHART.balance, kind: 'line' },
          { key: 'plus', label: `${overtimeLabel} +`, color: CHART.positive },
          { key: 'minus', label: `${overtimeLabel} −`, color: CHART.negative }
        ]}
      />
    </Block>
  )
}

/**
 * The bars' axis: round hours with zero (at most 4 steps, the panel is low),
 * plus room below the lowest tick for the label under a negative bar.
 */
function barAxis(overtimes: readonly Hc[], labelled: boolean): AxisScale {
  const scale = hourTicks(overtimes, 4)
  if (!labelled || Math.min(0, ...overtimes) >= 0) return scale
  const plotPx = BAR_PANEL_H - LABEL_ROOM - X_AXIS_H
  const [low, high] = scale.domain
  const pad = ((high - low) * LABEL_ROOM) / (plotPx - LABEL_ROOM)
  return { ...scale, domain: [low - pad, high] }
}
