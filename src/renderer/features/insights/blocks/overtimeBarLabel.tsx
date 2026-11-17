/**
 * Value label of an overtime bar (Insights, "Overtime and flextime"): the
 * signed hours above a positive bar, below a negative one. The bars have a
 * panel of their own, so no line point can sit on a label.
 */
import type { Hc } from '@shared/types'
import styles from '../charts/Charts.module.css'

/** Height of a label's text in px (font-size xs plus a little air). */
const LABEL_H = 12

interface LabelProps {
  x?: number | string
  y?: number | string
  width?: number | string
  height?: number | string
  value?: unknown
}

export function overtimeBarLabel(signed: (hc: Hc) => string) {
  return function OvertimeBarLabel({ x, y, width, height, value }: LabelProps) {
    const hc = Number(value)
    if (!hc) return null
    const top = Math.min(Number(y), Number(y) + Number(height))
    const bottom = Math.max(Number(y), Number(y) + Number(height))
    return (
      <text
        x={Number(x) + Number(width) / 2}
        y={hc > 0 ? top - 5 : bottom + LABEL_H}
        textAnchor="middle"
        className={styles.barLabel}
      >
        {signed(hc)}
      </text>
    )
  }
}
