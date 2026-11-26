/**
 * Ranked horizontal bars as plain HTML (By category, the project side panel): name,
 * a bar that starts at zero, hours and share as text. Rows with `onClick`
 * are real buttons (keyboard, focus ring); names never get cut by an SVG.
 * Bars use the same colour helper as the charts.
 */
import type { ReactNode } from 'react'
import type { Hc } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { useFormat } from '@renderer/i18n'
import { cx, SplitBar } from '@renderer/ui'
import styles from './BarList.module.css'

export interface BarListItem {
  key: string
  label: ReactNode
  /** Full text of the label on hover, when it may be cut off. */
  title?: string
  hc: Hc
  sharePct: number | null
  color: string
  /** Accessible name of the row's button (with the numbers). */
  actionLabel?: string
  onClick?: () => void
  /** Shown as selected (e.g. the active category filter). */
  pressed?: boolean
  /** Neutral styling (the rest). */
  quiet?: boolean
}

export function BarList({ items, label }: { items: BarListItem[]; label: string }) {
  const fmt = useFormat()
  const max = Math.max(1, ...items.map((i) => i.hc))
  return (
    <ul className={styles.list} aria-label={label}>
      {items.map((item) => {
        const content = (
          <>
            <span className={cx(styles.label, item.quiet && styles.quiet)} title={item.title}>
              {item.label}
            </span>
            <SplitBar
              size="sm"
              total={max}
              segments={[{ key: item.key, value: item.hc, color: item.color }]}
              className={styles.bar}
            />
            <HoursValue hc={item.hc} trimZeros className={styles.hours} />
            <span className={cx(styles.share, 'num')}>
              {item.sharePct === null ? '' : fmt.percent(item.sharePct)}
            </span>
          </>
        )
        return (
          <li key={item.key}>
            {item.onClick ? (
              <button
                type="button"
                className={cx(styles.row, styles.button, item.pressed && styles.pressed)}
                onClick={item.onClick}
                aria-pressed={item.pressed}
                aria-label={item.actionLabel}
              >
                {content}
              </button>
            ) : (
              <div className={styles.row}>{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
