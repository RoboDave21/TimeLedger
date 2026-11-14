/**
 * Quiet "Back to Booking" link in the top bar while the Timesheet was opened
 * through a link from another screen (`params.from`). It goes back to that
 * screen as it was left; it disappears once the user moves on via the
 * sidebar. See docs/features/app-shell.md (Navigation).
 */
import { ArrowLeft } from 'lucide-react'
import { goBackTo, useNav } from '@renderer/app/navStore'
import { useT } from '@renderer/i18n'
import styles from './TimesheetView.module.css'

export function BackLink() {
  const from = useNav((s) => s.params.from)
  const t = useT()
  if (!from) return null
  return (
    <button type="button" className={styles.backLink} onClick={() => goBackTo(from)}>
      <ArrowLeft size={14} aria-hidden />
      {t(`timesheet.backTo.${from}`)}
    </button>
  )
}
