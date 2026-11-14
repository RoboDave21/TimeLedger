/**
 * "Several days..." under the absence choice of the day panel: sets the same
 * whole-day absence from the open day until a chosen day in one step (a
 * vacation week). Weekends and holidays are skipped, clock times and project
 * hours of those days stay (`setAbsenceRange`, one undo step). Folded away by
 * default so the one-day case stays as simple as before; a toast says how many
 * days were set and offers Undo.
 */
import { useState } from 'react'
import { addDays, weekdayIndex } from '@shared/calendar'
import type { AbsenceType, IsoDate } from '@shared/types'
import { setAbsenceRange, undo } from '@renderer/data'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Button, DateInput, Field, toast } from '@renderer/ui'
import { absenceRangeProblem, latestUntil, MAX_ABSENCE_RANGE_DAYS } from '../logic/absenceRange'
import { absenceLabel } from '../logic/dayKinds'
import styles from './DayPanel.module.css'

export interface AbsenceRangeProps {
  /** The open day: first day of the range. */
  date: IsoDate
  /** The whole-day absence chosen for it. */
  type: AbsenceType
}

/** Friday of the open day's week when that is still ahead (a typical vacation week), else none. */
function suggestedUntil(date: IsoDate): IsoDate | null {
  const weekday = weekdayIndex(date)
  return weekday < 4 ? addDays(date, 4 - weekday) : null
}

export function AbsenceRange({ date, type }: AbsenceRangeProps) {
  const [open, setOpen] = useState(false)
  const [until, setUntil] = useState<IsoDate | null>(() => suggestedUntil(date))
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()

  if (!open) {
    return (
      <div>
        <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
          {t('day.absence.severalDays')}
        </Button>
      </div>
    )
  }

  const problem = until ? absenceRangeProblem(date, until) : null
  const error =
    problem === 'before'
      ? t('day.absence.rangeBefore', { date: fmt.dateShort(date) })
      : problem === 'tooLong'
        ? t('day.absence.rangeTooLong', {
            days: MAX_ABSENCE_RANGE_DAYS,
            date: fmt.dateShort(latestUntil(date))
          })
        : undefined

  const apply = (): void => {
    if (!until || problem) return
    const count = setAbsenceRange({ from: date, to: until }, { type })
    const name = absenceLabel(lang, type)
    if (count === 0) toast.info(t('day.absence.rangeNone'))
    else {
      const text =
        count === 1
          ? t('day.absence.rangeDoneOne', { type: name })
          : t('day.absence.rangeDone', { type: name, count })
      toast.success(text, { action: { label: t('day.absence.undo'), onClick: () => void undo() } })
      setOpen(false)
    }
  }

  return (
    <div className={styles.range}>
      <Field
        label={t('day.absence.until')}
        error={error}
        hint={t('day.absence.rangeHint', { date: fmt.dateShort(date) })}
      >
        <DateInput
          size="sm"
          value={until}
          min={date}
          max={latestUntil(date)}
          onChange={setUntil}
          onKeyDown={(e) => {
            if (e.key === 'Enter') apply()
          }}
          className={styles.rangeDate}
        />
      </Field>
      <div className={styles.sectionActions}>
        <Button size="sm" disabled={!until || problem !== null} onClick={apply}>
          {t('day.absence.apply')}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
          {t('common.cancel')}
        </Button>
      </div>
    </div>
  )
}
