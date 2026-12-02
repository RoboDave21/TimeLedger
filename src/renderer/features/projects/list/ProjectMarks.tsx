/**
 * Quiet marks next to a project: no SAP code yet (warning), and possible
 * duplicates (same code, or same name in the category; an info icon, so it
 * does not look like a copy button). Icon + tooltip for
 * the mouse, the same text hidden for screen readers.
 */
import { Info, TriangleAlert } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useT } from '@renderer/i18n'
import { Tooltip, cx } from '@renderer/ui'
import type { DuplicateHint } from '../logic/duplicateHints'
import styles from './ProjectList.module.css'
import { projectName } from '@shared/projects'

function Mark({
  icon: Icon,
  text,
  warning
}: {
  icon: LucideIcon
  text: string
  warning?: boolean
}) {
  return (
    <Tooltip content={text} describe={false}>
      <span className={cx(styles.mark, warning && styles.markWarning)}>
        <Icon size={13} aria-hidden />
        <span className="sr-only">{text}</span>
      </span>
    </Tooltip>
  )
}

export function MissingCodeMark() {
  const t = useT()
  return <Mark icon={TriangleAlert} text={t('projects.missingCode')} warning />
}

export function SameCodeMark({ hint }: { hint: DuplicateHint }) {
  const t = useT()
  if (hint.sameCode.length === 0) return null
  const names = hint.sameCode.map((p) => projectName(p)).join(', ')
  return <Mark icon={Info} text={t('projects.sameCode', { names })} />
}

export function SameNameMark({ hint }: { hint: DuplicateHint }) {
  const t = useT()
  if (hint.sameName.length === 0) return null
  return <Mark icon={Info} text={t('projects.sameName')} />
}
