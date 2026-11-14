/**
 * "Overtime and flextime": the overtime earned in each bucket as bars (green
 * above zero, red below, with the signed value) and the running flextime
 * balance at the end of each bucket as a line over the same buckets. The
 * two are different numbers (the balance also moves with payouts and
 * corrections), which the legend and tooltip say in words.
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
import { BAR_LABEL_H, barLabelY } from '../charts/barLabel'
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
import type { InsightsModel } from '../logic/insightsModel'
import { Block } from '../parts/Block'
import styles from '../charts/Charts.module.css'

interface Row {
  key: string
  label: string
  title: string
  overtimeHc: Hc
  balanceHc: Hc
}

interface LabelProps {
  x?: number | string
  y?: number | string
  width?: number | string
  height?: number | string
  value?: unknown
  index?: number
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

  const tooltip = (props: { active?: boolean; payload?: readonly unknown[] }) => {
    const row = hoveredRow<Row>(props)
    if (!row) return null
    return (
      <ChartTooltip
        title={row.title}
        lines={[
          {
            key: 'ot',
            label: overtimeLabel,
            color: overtimeColor(row.overtimeHc),
            value: signed(row.overtimeHc)
          },
          { key: 'bal', label: balanceLabel, color: CHART.balance, value: signed(row.balanceHc) }
        ]}
      />
    )
  }

  // Value above a positive bar, below a negative one (clear of the line's point).
  const barLabel = ({ x, y, width, height, value, index }: LabelProps) => {
    const hc = Number(value)
    if (!hc) return null
    const top = Math.min(Number(y), Number(y) + Number(height))
    const bottom = Math.max(Number(y), Number(y) + Number(height))
    const balance = index === undefined ? undefined : rows[index]?.balanceHc
    const labelY =
      balance === undefined || bottom === top
        ? hc > 0
          ? top - 5
          : bottom + BAR_LABEL_H
        : barLabelY(top, bottom, hc, balance)
    return (
      <text
        x={Number(x) + Number(width) / 2}
        y={labelY}
        textAnchor="middle"
        className={styles.barLabel}
      >
        {signed(hc)}
      </text>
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
      <ChartFrame table={table}>
        <ComposedChart
          data={rows}
          margin={{ top: 18, right: 8, bottom: 4, left: 0 }}
          barCategoryGap="28%"
        >
          <CartesianGrid {...GRID} />
          <XAxis {...X_AXIS} dataKey="label" />
          <YAxis
            {...yAxisProps(
              fmt,
              rows.flatMap((r) => [r.overtimeHc, r.balanceHc])
            )}
          />
          <ReferenceLine y={0} stroke={CHART.axis} />
          <Tooltip content={tooltip} cursor={{ fill: CHART.cursor }} isAnimationActive={false} />
          <Bar maxBarSize={MAX_BAR_SIZE} dataKey="overtimeHc" isAnimationActive={false}>
            {rows.map((r) => (
              <Cell key={r.key} fill={overtimeColor(r.overtimeHc)} />
            ))}
            {rows.length <= MAX_LABELLED_BARS && (
              <LabelList dataKey="overtimeHc" content={barLabel} />
            )}
          </Bar>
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
      </ChartFrame>
      <ChartLegend
        entries={[
          { key: 'plus', label: `${overtimeLabel} +`, color: CHART.positive },
          { key: 'minus', label: `${overtimeLabel} −`, color: CHART.negative },
          { key: 'balance', label: balanceLabel, color: CHART.balance, kind: 'line' }
        ]}
      />
    </Block>
  )
}
