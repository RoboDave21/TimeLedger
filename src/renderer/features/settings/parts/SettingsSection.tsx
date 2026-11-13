/**
 * Frame of one settings section: heading, a short plain-language intro and
 * the content; `SettingsGroup` is a titled block inside a section.
 */
import type { ReactNode } from 'react'
import styles from './settings.module.css'

export interface SettingsSectionProps {
  title: string
  intro?: ReactNode
  /** Controls on the right of the heading (e.g. "Reset to defaults"). */
  actions?: ReactNode
  children: ReactNode
}

export function SettingsSection({ title, intro, actions, children }: SettingsSectionProps) {
  return (
    <section className={styles.section}>
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h2 className={styles.title}>{title}</h2>
          {intro != null && <div className={styles.intro}>{intro}</div>}
        </div>
        {actions != null && <div className={styles.headerActions}>{actions}</div>}
      </header>
      {children}
    </section>
  )
}

export interface SettingsGroupProps {
  title?: string
  hint?: ReactNode
  children: ReactNode
}

export function SettingsGroup({ title, hint, children }: SettingsGroupProps) {
  return (
    <div className={styles.group}>
      {(title || hint) && (
        <div className={styles.groupHead}>
          {title && <h3 className={styles.groupTitle}>{title}</h3>}
          {hint && <p className={styles.groupHint}>{hint}</p>}
        </div>
      )}
      {children}
    </div>
  )
}
