/**
 * The quiet line of a project that is one SAP project with another in a
 * second spelling (AG100123 / MAG100123, @shared/projects mergePairs.ts):
 * "Same number as MAG100123 · Merge…". The merge icon (not a copy icon) and
 * the tooltip say what it is; the button opens the merge dialog. Shown in
 * the project list's row (the button is no Tab stop there - the row menu
 * has "Merge with …" for the keyboard) and in the project dialog.
 */
import { Merge } from 'lucide-react'
import type { MouseEvent } from 'react'
import type { Project } from '@shared/types'
import { useT } from '@renderer/i18n'
import { Tooltip, cx } from '@renderer/ui'
import styles from './MergeHint.module.css'

export interface MergeHintProps {
  /** The projects it can be merged with (the first one is named). */
  partners: readonly Project[]
  onMerge: (partner: Project) => void
  /** The button is a Tab stop (in a dialog; not in a list row). */
  tabbable?: boolean
  className?: string
}

export function MergeHint({ partners, onMerge, tabbable = false, className }: MergeHintProps) {
  const t = useT()
  const partner = partners[0]
  if (!partner) return null
  const click = (e: MouseEvent): void => {
    e.stopPropagation()
    onMerge(partner)
  }
  return (
    <span className={cx(styles.line, className)}>
      <Tooltip content={t('projects.merge.hintTip', { code: partner.code })}>
        <span className={styles.text}>
          <Merge size={13} aria-hidden className={styles.icon} />
          <span className={styles.label}>{t('projects.merge.hint', { code: partner.code })}</span>
        </span>
      </Tooltip>
      <button
        type="button"
        className={styles.action}
        tabIndex={tabbable ? 0 : -1}
        aria-haspopup="dialog"
        onClick={click}
      >
        {t('projects.merge.button')}
      </button>
    </span>
  )
}
