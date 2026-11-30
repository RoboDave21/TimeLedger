/**
 * "What was this day?" - one question with four answers: Worked, Vacation,
 * Sick, Flextime off ("Other absence" only while old data has it), and a last
 * segment "More" with a small menu for the rare whole days: Short-time work
 * (and Training, whole day, only while the day has one - it is no longer
 * chosen newly); when one is chosen the segment shows its name. The
 * chosen absence wears its kind's colour, the same as the day's column in the
 * week (Worked and Training stay white). Then the
 * content for the answer: clock times with the part-day absence and the
 * missing-hours note (Worked), or what the whole-day absence means with
 * "until" for several days. Switching a day with times to an absence shows
 * a short notice right below the choice (SwitchNotice; the chosen absence is
 * selected meanwhile, the times stay visible). Old data with a whole-day absence AND times
 * keeps the times visible with a note that explains the conflict.
 */
import { useRef } from 'react'
import { hasWorkEntries, type DayComputed } from '@shared/rules'
import type { DayEntry, IsoDate, Language } from '@shared/types'
import { translate, useLanguage, useT } from '@renderer/i18n'
import { cx, SegmentedControl, type SegmentMore } from '@renderer/ui'
import { dayChoiceOf, type DayChoice } from '../logic/dayChoice'
import { ABSENCE_KIND, absenceLabel, CHOOSABLE_ABSENCES, moreDayChoices } from '../logic/dayKinds'
import { kindClass } from '../week/kindTone'
import { cancelPendingAbsence, chooseDay } from '../state/dayChoice'
import { useTimesheetUi } from '../state/timesheetUi'
import { AbsenceRange } from './AbsenceRange'
import { DayTimesSection } from './DayTimesSection'
import { PartDayAbsence } from './PartDayAbsence'
import { SwitchNotice } from './SwitchNotice'
import { WholeDayAbsence } from './WholeDayAbsence'
import styles from './DayPanel.module.css'

function options(lang: Language, current: DayChoice): { value: DayChoice; label: string }[] {
  const old =
    current !== 'worked' &&
    !CHOOSABLE_ABSENCES.includes(current) &&
    !moreDayChoices(current).includes(current)
  const types = old ? [...CHOOSABLE_ABSENCES, current] : CHOOSABLE_ABSENCES
  return [
    { value: 'worked', label: translate(lang, 'day.kind.worked') },
    ...types.map((type) => ({ value: type, label: absenceLabel(lang, type) }))
  ]
}

/**
 * "More ▾": short-time work; a whole day of training ("Training, whole day" /
 * "Training") only while the day has one (no longer chosen newly).
 */
function moreChoices(lang: Language, current: DayChoice): SegmentMore<DayChoice> {
  return {
    label: translate(lang, 'day.kind.more'),
    options: moreDayChoices(current).map((type) => ({
      value: type,
      label:
        type === 'training' ? translate(lang, 'day.kind.moreTraining') : absenceLabel(lang, type),
      chosenLabel: absenceLabel(lang, type)
    }))
  }
}

/** Colour of the selected answer: a day off in its kind's colour, work (Worked, Training) none. */
function choiceClass(value: DayChoice): string | undefined {
  if (value === 'worked' || value === 'training') return undefined
  return cx(styles.kindChoice, kindClass(ABSENCE_KIND[value]))
}

export interface DayChoiceSectionProps {
  date: IsoDate
  entry: DayEntry | undefined
  day: DayComputed
  /** Focus the first start field (or "Add interval") when the panel opens. */
  focusTimes: boolean
}

export function DayChoiceSection({ date, entry, day, focusTimes }: DayChoiceSectionProps) {
  const lang = useLanguage()
  const t = useT()
  const choice = dayChoiceOf(entry)
  const pendingType = useTimesheetUi((s) =>
    s.pendingAbsence?.date === date ? s.pendingAbsence.type : null
  )
  const pending = pendingType && hasWorkEntries(entry, pendingType) ? pendingType : null
  const sectionRef = useRef<HTMLElement>(null)
  const focusChoice = (): void => {
    requestAnimationFrame(() =>
      sectionRef.current?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')?.focus()
    )
  }
  const title = t('day.kind.title')
  const times = (
    <DayTimesSection key={`times-${date}`} date={date} entry={entry} autoFocus={focusTimes} />
  )
  return (
    <>
      <section
        ref={sectionRef}
        className={styles.section}
        onKeyDown={(e) => {
          if (e.key !== 'Escape' || !pending || e.defaultPrevented) return
          e.preventDefault()
          cancelPendingAbsence()
        }}
      >
        <h4 className={styles.sectionTitle}>{title}</h4>
        <SegmentedControl<DayChoice>
          size="sm"
          aria-label={title}
          value={pending ?? choice}
          onChange={(v) => chooseDay(date, v)}
          className={styles.choice}
          selectedClassName={choiceClass(pending ?? choice)}
          options={options(lang, choice)}
          more={moreChoices(lang, choice)}
        />
        {pending && <SwitchNotice entry={entry} type={pending} onDone={focusChoice} />}
      </section>
      {choice === 'worked' ? (
        <>
          {times}
          <PartDayAbsence date={date} entry={entry} day={day} />
        </>
      ) : (
        <>
          <WholeDayAbsence date={date} entry={entry} day={day} type={choice} />
          {hasWorkEntries(entry, choice) && times}
          <AbsenceRange key={`${date}-${choice}`} date={date} type={choice} />
        </>
      )}
    </>
  )
}
