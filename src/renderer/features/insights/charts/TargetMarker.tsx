/**
 * Bar shape that draws a quiet target line across a bar and, optionally,
 * the bar's total as a label above it. It is used by an invisible overlay
 * bar whose value is max(total, target) on a hidden second x-axis, so it
 * has exactly the position and width of the visible (stacked) bar and its
 * height gives the scale: pixels per hour = height / value.
 *
 * Layering: Recharts 3 draws every bar into one shared layer in the order the
 * bars were *mounted*, not the order they are written. A category that only
 * appears after a period change mounts later and was then drawn over the
 * line. The overlay bar therefore gets its own layer above all bars
 * (`TARGET_MARKER_Z`), and the line has a thin halo in the card colour so it
 * stays readable on a dark or a light bar in both themes.
 */
import { DefaultZIndexes } from 'recharts'
import type { Hc } from '@shared/types'
import { CHART } from './chartTheme'
import styles from './Charts.module.css'

/** What a data row needs for the marker. */
export interface MarkedRow {
  /** max(totalHc, targetHc): the overlay bar's value. */
  topHc: Hc
  totalHc: Hc
  targetHc: Hc
}

/** Layer of the overlay bar: above every bar, below hover highlights and labels. */
export const TARGET_MARKER_Z = DefaultZIndexes.bar + 50

/** The overlay bar's value of a row. */
export function topOf(totalHc: Hc, targetHc: Hc): Hc {
  return Math.max(totalHc, targetHc, 0)
}

interface ShapeProps {
  x?: number
  y?: number
  width?: number
  height?: number
  payload?: MarkedRow
}

export function makeTargetMarker(labelOf: ((row: MarkedRow) => string) | null) {
  return function TargetMarker({ x = 0, y = 0, width = 0, height = 0, payload }: ShapeProps) {
    if (!payload || payload.topHc <= 0 || height <= 0) return <g />
    const baseline = y + height
    const perHc = height / payload.topHc
    const targetY = baseline - payload.targetHc * perHc
    const totalY = baseline - payload.totalHc * perHc
    return (
      <g>
        {payload.targetHc > 0 && (
          <>
            <line
              x1={x - 3}
              x2={x + width + 3}
              y1={targetY}
              y2={targetY}
              stroke={CHART.targetHalo}
              strokeWidth={4}
              strokeLinecap="round"
            />
            <line
              x1={x - 3}
              x2={x + width + 3}
              y1={targetY}
              y2={targetY}
              stroke={CHART.target}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </>
        )}
        {labelOf && payload.totalHc > 0 && (
          <text
            x={x + width / 2}
            y={Math.min(totalY, targetY) - 6}
            textAnchor="middle"
            className={styles.barLabel}
          >
            {labelOf(payload)}
          </text>
        )}
      </g>
    )
  }
}
