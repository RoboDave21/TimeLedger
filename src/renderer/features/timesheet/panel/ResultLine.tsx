/**
 * One line of the day panel's result: label left, value right. `deduct`
 * lines are subtracted (muted, "− 13 min"); a `sum` line has a rule above it
 * and bold text, so it reads as the result of the lines above; `sub` is a
 * small grey remark under the value ("credited by the rules"); `below` a
 * line of text under the whole line (the reason of SAP's value).
 */
import type { ReactNode } from 'react'
import { cx } from '@renderer/ui'
import styles from './DayResultSection.module.css'

export type ResultLineTone = 'plain' | 'deduct' | 'sum'

export interface ResultLineProps {
  label: ReactNode
  children: ReactNode
  tone?: ResultLineTone
  sub?: ReactNode
  below?: ReactNode
}

export function ResultLine({ label, children, tone = 'plain', sub, below }: ResultLineProps) {
  return (
    <div
      className={cx(styles.line, tone === 'deduct' && styles.deduct, tone === 'sum' && styles.sum)}
    >
      <span className={styles.label}>{label}</span>
      <span className={styles.value}>{children}</span>
      {sub && <span className={styles.sub}>{sub}</span>}
      {below && <span className={styles.below}>{below}</span>}
    </div>
  )
}

/** "− 13 min", "− 8.00 h": a subtracted value (the sign is read as "minus"). */
export function Minus({ children, label }: { children: ReactNode; label: string }) {
  return (
    <>
      <span aria-hidden>{'− '}</span>
      <span className="sr-only">{label} </span>
      {children}
    </>
  )
}
