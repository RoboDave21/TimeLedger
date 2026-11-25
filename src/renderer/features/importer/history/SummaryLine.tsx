/**
 * The one sentence on top of a history view: whether everything agrees, or
 * where not (parts wrapped in EMPHASIS are shown bold), with an optional
 * button on the right ("Check October 2026", "Adjust carry-over").
 */
import type { ReactNode } from 'react'
import { Info } from 'lucide-react'
import styles from './History.module.css'

/** Wrap a part of a sentence in this mark (`${EMPHASIS}text${EMPHASIS}`) to show it bold. */
export const EMPHASIS = '\u0001'

export function emphasized(text: string): string {
  return `${EMPHASIS}${text}${EMPHASIS}`
}

export function SummaryLine({ text, action }: { text: string; action?: ReactNode }) {
  const parts = text.split(EMPHASIS)
  return (
    <div className={styles.summary}>
      <Info className={styles.summaryIcon} aria-hidden />
      <p className={styles.summaryText}>
        {parts.map((part, i) => (i % 2 === 1 ? <b key={i}>{part}</b> : part))}
      </p>
      {action}
    </div>
  )
}
