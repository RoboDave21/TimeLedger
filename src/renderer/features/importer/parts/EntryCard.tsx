/**
 * The entry card of an import (GFOS, SAP time statements, SAP bookings, the
 * project list, the old workbook) and of Prüfen › SAP time statement: the same
 * layout everywhere - icon left, title, then the card's own content (text with
 * `entry.text`, notes with `entry.note`, buttons in `entry.actions`, from
 * EntryCard.module.css).
 */
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import styles from './EntryCard.module.css'

export interface EntryCardProps {
  icon: LucideIcon
  /** Id of the title, the card's accessible name. */
  titleId: string
  title: string
  children: ReactNode
}

export function EntryCard({ icon: Icon, titleId, title, children }: EntryCardProps) {
  return (
    <section className={styles.entry} aria-labelledby={titleId}>
      <Icon className={styles.icon} aria-hidden />
      <div className={styles.body}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {children}
      </div>
    </section>
  )
}
