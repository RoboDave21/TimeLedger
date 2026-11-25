/**
 * A small legend under a chart: a swatch (box for bars, line for lines,
 * circle / square for point markers) and a label per entry. Labels carry the meaning; colours only
 * repeat it.
 */
import { cx } from '@renderer/ui'
import { swatchStyle } from './ChartTooltip'
import styles from './Charts.module.css'

export interface LegendEntry {
  key: string
  label: string
  color: string
  /** Outline of a box swatch (the rest). */
  outline?: string
  /**
   * 'box' for bars (default), 'line' for lines and target markers, 'circle'
   * and 'square' for point markers (drawn as an outline in `color` on `fill`).
   */
  kind?: 'box' | 'line' | 'circle' | 'square'
  /** Inside of a point marker (default: the surface). */
  fill?: string
}

export function ChartLegend({ entries }: { entries: LegendEntry[] }) {
  return (
    <ul className={styles.legend} aria-hidden>
      {entries.map((e) => (
        <li key={e.key} className={styles.legendItem}>
          {e.kind === 'circle' || e.kind === 'square' ? (
            <span
              className={cx(styles.legendPoint, e.kind === 'circle' && styles.legendCircle)}
              style={{ borderColor: e.color, background: e.fill ?? 'var(--color-surface)' }}
            />
          ) : (
            <span
              className={cx(e.kind === 'line' ? styles.legendLine : styles.swatch)}
              style={swatchStyle(e.color, e.outline)}
            />
          )}
          {e.label}
        </li>
      ))}
    </ul>
  )
}
