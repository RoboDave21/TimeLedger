/**
 * The hover panel of every chart: a title (the bucket) and labelled lines,
 * each with an optional colour swatch, so a value is never identified by
 * colour alone. Charts pass their own lines built from the hovered data row.
 */
import type { CSSProperties, ReactNode } from 'react'
import { cx } from '@renderer/ui'
import styles from './Charts.module.css'

export interface TooltipLine {
  key: string
  label: string
  value: ReactNode
  color?: string
  /** Outline of the swatch (the rest's outlined style). */
  outline?: string
  /** Separator above and medium weight (a total). */
  strong?: boolean
}

export function ChartTooltip({ title, lines }: { title: string; lines: TooltipLine[] }) {
  return (
    <div className={styles.tooltip}>
      <div className={styles.tooltipTitle}>{title}</div>
      {lines.map((l) => (
        <div key={l.key} className={cx(styles.tooltipLine, l.strong && styles.tooltipStrong)}>
          <span className={styles.swatch} style={swatchStyle(l.color, l.outline)} />
          <span className={styles.tooltipLabel}>{l.label}</span>
          <span className={cx(styles.tooltipValue, 'num')}>{l.value}</span>
        </div>
      ))}
    </div>
  )
}

/** Background (and optional outline) of a colour swatch. */
export function swatchStyle(color?: string, outline?: string): CSSProperties | undefined {
  if (!color) return undefined
  return { background: color, boxShadow: outline ? `inset 0 0 0 1px ${outline}` : undefined }
}

/**
 * The data row under the mouse, from recharts' tooltip props (the same row
 * object the chart was given), or null when nothing is hovered.
 */
export function hoveredRow<T>(props: { active?: boolean; payload?: readonly unknown[] }): T | null {
  const first = props.payload?.[0] as { payload?: T } | undefined
  return props.active && first?.payload ? first.payload : null
}
