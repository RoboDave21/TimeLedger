/**
 * Several days, directly below a whole-day absence (always visible): "from
 * Mon, 9 Nov until [date]" (preset to the open day), a preview "5 working
 * days · 38.50 h from the vacation account · then 105.00 h left" (the balance
 * only for vacation; replaced and skipped days named) and a button "Enter
 * vacation". Weekends and holidays are left out; days with clock times or
 * project hours are skipped and named, nothing is deleted there; another
 * absence is replaced. "Left" is the vacation year the days belong to (it
 * starts 1 September for the owner); a range across its start names both. One rule for preview and action (`planAbsenceRange`),
 * one undo step; the toast offers Undo.
 */
import { useMemo, useState } from 'react'
import { planAbsenceRange, vacationSummary, type AbsenceRangePlan } from '@shared/rules'
import type { AbsenceType, IsoDate } from '@shared/types'
import { useVacationYearLabel } from '@renderer/common'
import { setAbsenceRange, undo, useAppStore, useToday } from '@renderer/data'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Button, DateInput, toast } from '@renderer/ui'
import {
  absenceRangeProblem,
  latestUntil,
  MAX_ABSENCE_RANGE_DAYS,
  rangeDayList,
  rangeDayText
} from '../logic/absenceRange'
import { absenceLabel } from '../logic/dayKinds'
import styles from './DayPanel.module.css'

export interface AbsenceRangeProps {
  /** The open day: first day of the range. */
  date: IsoDate
  /** The whole-day absence of the open day. */
  type: AbsenceType
}

export function AbsenceRange({ date, type }: AbsenceRangeProps) {
  const [until, setUntil] = useState<IsoDate | null>(date)
  const data = useAppStore((s) => s.data)
  const today = useToday()
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const name = absenceLabel(lang, type)

  const problem = until ? absenceRangeProblem(date, until) : null
  const plan = useMemo(
    () =>
      until && until > date && !problem
        ? planAbsenceRange(data, { from: date, to: until }, type, today)
        : null,
    [data, date, until, type, today, problem]
  )
  const error =
    problem === 'before'
      ? t('day.absence.rangeBefore', { date: fmt.dateShort(date) })
      : problem === 'tooLong'
        ? t('day.absence.rangeTooLong', {
            days: MAX_ABSENCE_RANGE_DAYS,
            date: fmt.dateShort(latestUntil(date))
          })
        : null

  const apply = (): void => {
    if (!until || !plan || plan.days.length === 0) return
    const done = setAbsenceRange({ from: date, to: until }, type)
    const count = done.days.length
    const parts = [
      count === 1
        ? t('day.absence.rangeDoneOne', { type: name })
        : t('day.absence.rangeDone', { type: name, count })
    ]
    if (done.skipped.length > 0) {
      const days = rangeDayList(lang, done.skipped)
      parts.push(
        done.skipped.length === 1
          ? t('day.absence.rangeDoneSkippedOne', { days })
          : t('day.absence.rangeDoneSkipped', { count: done.skipped.length, days })
      )
    }
    toast.success(parts.join('. '), {
      action: { label: t('day.absence.undo'), onClick: () => void undo() }
    })
    setUntil(date)
  }

  const applyLabel =
    type === 'vacation'
      ? t('day.absence.applyVacation')
      : type === 'sick'
        ? t('day.absence.applySick')
        : type === 'flextime'
          ? t('day.absence.applyFlextime')
          : type === 'shortTime'
            ? t('day.absence.applyShortTime')
            : type === 'training'
              ? t('day.absence.applyTraining')
              : t('day.absence.applyOther', { type: name })

  return (
    <section className={styles.range}>
      <div className={styles.rangeLine}>
        <span>{t('day.absence.rangeFrom', { date: rangeDayText(lang, date, true) })}</span>
        <span>{t('day.absence.rangeUntil')}</span>
        <DateInput
          size="sm"
          value={until}
          min={date}
          max={latestUntil(date)}
          invalid={!!error}
          onChange={setUntil}
          aria-label={t('day.absence.rangeUntilLabel')}
          onKeyDown={(e) => {
            if (e.key === 'Enter') apply()
          }}
          className={styles.rangeDate}
        />
      </div>
      {error && <p className={styles.error}>{error}</p>}
      {!error && !plan && <p className={styles.hint}>{t('day.absence.rangeSameDay')}</p>}
      {plan && <RangePreview plan={plan} type={type} />}
      <div className={styles.sectionActions}>
        <Button size="sm" disabled={!plan || plan.days.length === 0} onClick={apply}>
          {applyLabel}
        </Button>
      </div>
    </section>
  )
}

interface RangePreviewProps {
  plan: AbsenceRangePlan
  type: AbsenceType
}

/**
 * "then 105.00 h left": per vacation year the range touches, what is left
 * there now minus what the range takes. Two years name the year.
 */
function remainingTexts(
  plan: AbsenceRangePlan,
  remainingOf: (startYear: number) => number,
  t: ReturnType<typeof useT>,
  fmt: ReturnType<typeof useFormat>,
  yearLabel: (startYear: number) => string
): string[] {
  const years = plan.vacationYears
  return years.map(({ startYear, deltaHc }) => {
    const hours = fmt.hours(remainingOf(startYear) - deltaHc)
    return years.length === 1
      ? t('day.absence.rangeRemaining', { hours })
      : t('day.absence.rangeRemainingYear', { hours, year: yearLabel(startYear) })
  })
}

/** "5 working days · 38.50 h from the vacation account · then 105.00 h left" and the notes below. */
function RangePreview({ plan, type }: RangePreviewProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const data = useAppStore((s) => s.data)
  const today = useToday()
  const yearLabel = useVacationYearLabel()
  const hours = fmt.hours(plan.hc)
  const parts = [
    plan.days.length === 1
      ? t('day.absence.rangeDaysOne')
      : t('day.absence.rangeDays', { count: plan.days.length }),
    type === 'vacation'
      ? t('day.absence.rangeHoursVacation', { hours })
      : type === 'flextime' || type === 'shortTime'
        ? t('day.absence.rangeHoursFlextime', { hours })
        : type === 'training'
          ? t('day.absence.rangeHoursTraining', { hours })
          : t('day.absence.rangeHours', { hours })
  ]
  if (type === 'vacation') {
    const remainingOf = (y: number): number => vacationSummary(data, y, today).remainingHc
    parts.push(...remainingTexts(plan, remainingOf, t, fmt, yearLabel))
  }
  return (
    <div className={styles.preview}>
      {plan.days.length > 0 ? (
        <p className={styles.previewMain}>{parts.join(' · ')}</p>
      ) : (
        <p className={styles.previewMain}>{t('day.absence.rangeNone')}</p>
      )}
      {plan.replaced.length > 0 && (
        <p className={styles.hint}>
          {plan.replaced.length === 1
            ? t('day.absence.rangeReplacedOne')
            : t('day.absence.rangeReplaced', { count: plan.replaced.length })}
        </p>
      )}
      {plan.skipped.length > 0 && (
        <p className={styles.hint}>
          {t('day.absence.rangeSkipped', { days: rangeDayList(lang, plan.skipped) })}
        </p>
      )}
    </div>
  )
}
