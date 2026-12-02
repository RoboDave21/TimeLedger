/**
 * The receiver of a booking line as SAP spelled it in the period (AG100123
 * for March 2025, MAG100123 today, see `Project.spellings`): a spelling other
 * than today's gets a tooltip "Spelling until March 2025 – today MAG100123".
 * `SpellingPart`: when a period spans the change the project has two lines,
 * named "· until 31 Mar" / "· from 1 Apr".
 */
import { fullReceiver, spellingsOf } from '@shared/projects'
import type { BookingLine } from '@shared/types'
import { monthText, untilMonth } from '@renderer/common'
import { useProjectsById } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Tooltip } from '@renderer/ui'
import styles from './BookingTable.module.css'

/** The project and sub-position of a line, if they still exist. */
function useTarget(line: BookingLine) {
  const project = useProjectsById().get(line.projectId)
  const sub = project?.subPositions?.find((s) => s.id === line.subPositionId)
  return { project, sub }
}

export function ReceiverCell({ line, value }: { line: BookingLine; value: string }) {
  const t = useT()
  const fmt = useFormat()
  const { project, sub } = useTarget(line)
  if (!project) return <>{value}</>
  const today = fullReceiver(project, sub)
  if (today === line.receiver) return <>{value}</>
  const list = spellingsOf(project)
  const index = list.findIndex((s) => fullReceiver(project, sub, s.code) === line.receiver)
  const until = index >= 0 ? untilMonth(list, index) : undefined
  if (!until) return <>{value}</>
  return (
    <Tooltip
      content={t('spellings.receiverTip', { month: monthText(fmt, until, 'long'), code: today })}
    >
      <span className={styles.oldSpelling}>{value}</span>
    </Tooltip>
  )
}

export function SpellingPart({ line }: { line: BookingLine }) {
  const t = useT()
  const fmt = useFormat()
  const { project, sub } = useTarget(line)
  const range = line.spellingRange
  if (!range) return null
  const current = project ? fullReceiver(project, sub) === line.receiver : false
  const text = current
    ? t('spellings.fromDate', { date: fmt.dayAndMonth(range.from) })
    : t('spellings.untilDate', { date: fmt.dayAndMonth(range.to) })
  return <span className={styles.subName}> · {text}</span>
}
