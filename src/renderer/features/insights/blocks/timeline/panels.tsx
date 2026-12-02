/**
 * The three stacked panels of "Verlauf" (Insights), as recharts elements
 * over the same columns: worked hours stacked by category with the rest and
 * the target line on top, the overtime per bucket (green / red bars with the
 * signed value) and the flextime balance at each bucket's end (line, its
 * value written at the last point). Every panel has the same side margins,
 * value-axis width and bar gap, so a month stands in the same column in all
 * three; hovering one marks the column in all (`syncId`). Only the top panel
 * shows the tooltip (with every value). Functions, not components:
 * `ChartFrame` puts each element straight into a ResponsiveContainer.
 */
import type { ReactElement, ReactNode } from 'react'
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
  YAxis,
  type DotItemDotProps
} from 'recharts'
import type { Hc } from '@shared/types'
import type { Format } from '@renderer/i18n'
import {
  CHART,
  GRID,
  MAX_BAR_SIZE,
  overtimeColor,
  X_AXIS,
  yAxisProps
} from '../../charts/chartTheme'
import styles from '../../charts/Charts.module.css'
import { makeTargetMarker, TARGET_MARKER_Z, type MarkedRow } from '../../charts/TargetMarker'
import { type AxisScale, hourTicks, rangeTicks } from '../../charts/ticks'
import { overtimeBarLabel } from '../overtimeBarLabel'

/** Panel heights in px (the last one includes the x axis). Tune here. */
export const PANEL_HEIGHTS = [210, 104, 116]
/** Room above a positive bar for its label, and below a negative one (px). */
const LABEL_ROOM = 16
const X_AXIS_H = 26
/** Same margins and gap in every panel, so the columns line up. */
const SIDE = { left: 0, right: 12 }
/** Below the overtime bars: half a tick label, so the lowest one ("0") is not cut. */
const BAR_FOOT = 6
const BAR_GAP = '24%'
const SYNC_ID = 'insights-timeline'

export interface TimelineRow extends MarkedRow {
  key: string
  label: string
  title: string
  restHc: Hc
  byCategory: Record<string, Hc>
  /** This column's categories, largest first (bottom) to smallest (top): `largestFirst`. */
  stack: string[]
  overtimeHc: Hc
  balanceHc: Hc
}

export interface Series {
  id: string
  name: string
  color: string
}

type TooltipContent = (props: { active?: boolean; payload?: readonly unknown[] }) => ReactNode

export function hoursPanel(
  rows: TimelineRow[],
  series: Series[],
  fmt: Format,
  labelled: boolean,
  tooltip: TooltipContent
): ReactElement {
  const marker = makeTargetMarker(
    labelled ? (r) => fmt.hours(r.totalHc, { trimZeros: true }) : null
  )
  // Every column is sorted on its own (largest at the bottom), so the bars are
  // layers by rank, not by category; each cell takes its category's colour.
  const colorOf = new Map(series.map((s) => [s.id, s.color]))
  const layers = Math.max(0, ...rows.map((r) => r.stack.length))
  return (
    <ComposedChart
      // Recharts stacks bars in the order they were *added*, not in JSX order:
      // a layer added later (another period with more categories) would land on
      // top of the rest. A new key per layer count builds the chart afresh.
      key={`layers-${layers}`}
      data={rows}
      syncId={SYNC_ID}
      margin={{ top: 20, bottom: 4, ...SIDE }}
      barCategoryGap={BAR_GAP}
    >
      <CartesianGrid {...GRID} />
      <XAxis dataKey="label" hide />
      <XAxis xAxisId="marker" dataKey="label" hide />
      <YAxis
        {...yAxisProps(
          fmt,
          rows.map((r) => r.topHc)
        )}
      />
      <Tooltip content={tooltip} cursor={{ fill: CHART.cursor }} isAnimationActive={false} />
      {/* Layer i = each column's i-th largest category, coloured per column. */}
      {Array.from({ length: layers }, (_, i) => (
        <Bar
          maxBarSize={MAX_BAR_SIZE}
          key={`layer-${i}`}
          dataKey={(r: TimelineRow) => {
            const id = r.stack[i]
            return id === undefined ? 0 : (r.byCategory[id] ?? 0)
          }}
          stackId="worked"
          isAnimationActive={false}
        >
          {rows.map((r) => (
            <Cell key={r.key} fill={colorOf.get(r.stack[i] ?? '') ?? 'transparent'} />
          ))}
        </Bar>
      ))}
      <Bar
        maxBarSize={MAX_BAR_SIZE}
        dataKey="restHc"
        stackId="worked"
        fill={CHART.rest}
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
    </ComposedChart>
  )
}

export function overtimePanel(rows: TimelineRow[], fmt: Format, labelled: boolean): ReactElement {
  const overtimes = rows.map((r) => r.overtimeHc)
  const signed = (hc: Hc): string => fmt.signedHours(hc, { trimZeros: true })
  return (
    <ComposedChart
      data={rows}
      syncId={SYNC_ID}
      margin={{ top: LABEL_ROOM, bottom: BAR_FOOT, ...SIDE }}
      barCategoryGap={BAR_GAP}
    >
      <CartesianGrid {...GRID} />
      <XAxis dataKey="label" hide />
      <YAxis {...yAxisProps(fmt, overtimes, barAxis(overtimes, labelled))} />
      <ReferenceLine y={0} stroke={CHART.axis} />
      <Tooltip content={() => null} cursor={{ fill: CHART.cursor }} isAnimationActive={false} />
      <Bar maxBarSize={MAX_BAR_SIZE} dataKey="overtimeHc" isAnimationActive={false}>
        {rows.map((r) => (
          <Cell key={r.key} fill={overtimeColor(r.overtimeHc)} />
        ))}
        {labelled && <LabelList dataKey="overtimeHc" content={overtimeBarLabel(signed)} />}
      </Bar>
    </ComposedChart>
  )
}

export function balancePanel(rows: TimelineRow[], fmt: Format): ReactElement {
  const balances = rows.map((r) => r.balanceHc)
  const last = rows.length - 1
  const dot = ({ cx, cy, index }: DotItemDotProps): ReactElement => (
    <g key={index}>
      <circle cx={cx} cy={cy} r={2.5} fill={CHART.balance} />
      {index === last && cx != null && cy != null && (
        <text x={Number(cx) - 6} y={Number(cy) - 8} textAnchor="end" className={styles.endLabel}>
          {fmt.signedHours(rows[last].balanceHc, { trimZeros: true, unit: true })}
        </text>
      )}
    </g>
  )
  return (
    <ComposedChart
      data={rows}
      syncId={SYNC_ID}
      margin={{ top: 18, bottom: 0, ...SIDE }}
      barCategoryGap={BAR_GAP}
    >
      <CartesianGrid {...GRID} />
      <XAxis {...X_AXIS} dataKey="label" scale="band" height={X_AXIS_H} />
      <YAxis {...yAxisProps(fmt, balances, rangeTicks(balances, 3))} />
      <ReferenceLine y={0} stroke={CHART.axis} />
      <Tooltip content={() => null} cursor={{ fill: CHART.cursor }} isAnimationActive={false} />
      <Line
        dataKey="balanceHc"
        type="linear"
        stroke={CHART.balance}
        strokeWidth={2}
        dot={dot}
        activeDot={{ r: 4 }}
        isAnimationActive={false}
      />
    </ComposedChart>
  )
}

/**
 * The bars' axis: round hours with zero (at most 4 steps, the panel is low),
 * plus room below the lowest tick for the label under a negative bar.
 */
function barAxis(overtimes: readonly Hc[], labelled: boolean): AxisScale {
  const scale = hourTicks(overtimes, 4)
  if (!labelled || Math.min(0, ...overtimes) >= 0) return scale
  const plotPx = PANEL_HEIGHTS[1] - LABEL_ROOM - BAR_FOOT
  const [low, high] = scale.domain
  const pad = ((high - low) * LABEL_ROOM) / (plotPx - LABEL_ROOM)
  return { ...scale, domain: [low - pad, high] }
}
