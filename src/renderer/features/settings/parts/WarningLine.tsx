/** A quiet warning below a field: amber icon, muted text. Does not block saving. */
import type { ReactNode } from 'react'
import { TriangleAlert } from 'lucide-react'
import styles from './WarningLine.module.css'

export function WarningLine({ children }: { children: ReactNode }) {
  return (
    <p className={styles.line} role="status">
      <TriangleAlert size={14} aria-hidden className={styles.icon} />
      <span>{children}</span>
    </p>
  )
}
