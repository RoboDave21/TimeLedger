import { cx } from '../internal/cx'
import styles from './SplitBar.module.css'

export interface SplitBarSegment {
  key: string
  /** Any unit (e.g. Hc); only the ratio to `total` matters. */
  value: number
  /** CSS colour: a token ('var(--color-project-other)') or a stored hex colour. */
  color: string
}

export interface SplitBarProps {
  segments: readonly SplitBarSegment[]
  /** The full bar (default: sum of the segments). The part not covered shows the track. */
  total?: number
  /** 'xs' 4 px (inside table headers), 'sm' 6 px (default), 'md' 8 px. */
  size?: 'xs' | 'sm' | 'md'
  /** Thin vertical line at this fraction (0..1), e.g. a goal. */
  marker?: number
  /** Accessible description; without it the bar is decorative (aria-hidden). */
  label?: string
  className?: string
}

/**
 * A horizontal bar split into coloured parts (how hours divide among projects,
 * a progress share). Purely visual: always give the numbers as text nearby,
 * colour alone carries no meaning. Segments wider than the total are scaled down.
 */
export function SplitBar({
  segments,
  total,
  size = 'sm',
  marker,
  label,
  className
}: SplitBarProps) {
  const sum = segments.reduce((a, s) => a + Math.max(0, s.value), 0)
  const base = Math.max(total ?? sum, sum)
  return (
    <div
      className={cx(styles.track, styles[size], className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <span className={styles.clip}>
        {base > 0 &&
          segments.map((s) =>
            s.value > 0 ? (
              <span
                key={s.key}
                className={styles.segment}
                style={{ width: `${(s.value * 100) / base}%`, background: s.color }}
              />
            ) : null
          )}
      </span>
      {marker !== undefined && (
        <span
          className={styles.marker}
          style={{ left: `${Math.min(1, Math.max(0, marker)) * 100}%` }}
        />
      )}
    </div>
  )
}
