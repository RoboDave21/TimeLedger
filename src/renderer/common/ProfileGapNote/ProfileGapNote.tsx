/**
 * A quiet note when profile fields that end up in the SAP booking are still
 * empty (e.g. the last name of the booking text: the text would start with
 * ":"). Shows nothing when the profile is complete. Booking stays possible.
 * `onOpenProfile` adds a small button that leads to Settings > Profile.
 */
import { TriangleAlert } from 'lucide-react'
import { missingProfileFields } from '@shared/booking'
import { useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, cx } from '@renderer/ui'
import styles from './ProfileGapNote.module.css'

export interface ProfileGapNoteProps {
  onOpenProfile?: () => void
  className?: string
}

export function ProfileGapNote({ onOpenProfile, className }: ProfileGapNoteProps) {
  const t = useT()
  const missing = missingProfileFields(useSettings())
  if (missing.length === 0) return null
  const fields = missing.map((f) => t(`settings.profile.${f}`)).join(', ')
  return (
    <p className={cx(styles.note, className)}>
      <TriangleAlert size={14} aria-hidden className={styles.icon} />
      <span>{t('ui.profileGap.text', { fields })}</span>
      {onOpenProfile && (
        <Button size="sm" variant="ghost" className={styles.action} onClick={onOpenProfile}>
          {t('ui.profileGap.open')}
        </Button>
      )}
    </p>
  )
}
