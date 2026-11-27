/**
 * The notice in the day panel when a day with clock times or project hours
 * is switched to a whole-day absence - right below "What was this day?",
 * no dialog: one sentence on what will be deleted, "Delete times" (danger,
 * compact) and "Cancel", and one quiet line pointing to the kind of a time
 * line for part of a day. Focus moves to "Cancel" (the safe answer); Escape
 * cancels; afterwards the focus goes back to the day's choice (`onDone`).
 */
import { Fragment, useEffect, useId, useRef } from 'react'
import type { AbsenceType, DayEntry } from '@shared/types'
import { useLanguage, useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { switchSentence, workEntriesOf } from '../logic/dayChoice'
import { absenceLabel } from '../logic/dayKinds'
import { cancelPendingAbsence, confirmPendingAbsence } from '../state/dayChoice'
import styles from './SwitchNotice.module.css'

export interface SwitchNoticeProps {
  entry: DayEntry | undefined
  type: AbsenceType
  /** Called after either answer, to put the focus back on the day's choice. */
  onDone: () => void
}

export function SwitchNotice({ entry, type, onDone }: SwitchNoticeProps) {
  const lang = useLanguage()
  const t = useT()
  const cancelRef = useRef<HTMLButtonElement>(null)
  const textId = useId()
  const work = workEntriesOf(lang, entry, type)
  const name = absenceLabel(lang, type)

  useEffect(() => {
    cancelRef.current?.focus()
  }, [type])

  const answer = (confirmed: boolean): void => {
    if (confirmed) confirmPendingAbsence()
    else cancelPendingAbsence()
    onDone()
  }

  return (
    <div
      role="group"
      aria-label={t('day.absence.switchLabel', { type: name })}
      aria-describedby={textId}
      className={styles.notice}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return
        e.preventDefault()
        answer(false)
      }}
    >
      <p id={textId} className={styles.text}>
        <KeepRanges text={switchSentence(lang, type, work)} times={work.times} />
      </p>
      <div className={styles.actions}>
        <Button variant="danger" size="sm" onClick={() => answer(true)}>
          {work.times
            ? t('day.absence.deleteTimes')
            : work.projectHc === 0 && work.takenHc !== null
              ? t('day.absence.deleteTaken')
              : t('day.absence.deleteProjects')}
        </Button>
        <Button ref={cancelRef} size="sm" onClick={() => answer(false)}>
          {t('common.cancel')}
        </Button>
      </div>
      {/* Part of a day exists as a kind of a time line for all but short-time work. */}
      {type !== 'shortTime' && (
        <p className={styles.help}>{t('day.absence.switchPart', { type: name })}</p>
      )}
    </div>
  )
}

/** The sentence with each clock range ("08:15-12:00") kept on one line. */
function KeepRanges({ text, times }: { text: string; times: string | null }) {
  const at = times ? text.indexOf(times) : -1
  if (!times || at < 0) return <>{text}</>
  const ranges = times.split(', ')
  return (
    <>
      {text.slice(0, at)}
      {ranges.map((range, i) => (
        <Fragment key={i}>
          {i > 0 && ', '}
          <span className={styles.range}>{range}</span>
        </Fragment>
      ))}
      {text.slice(at + times.length)}
    </>
  )
}
