/**
 * "What was this day?" - one question with four answers: Worked, Vacation,
 * Sick, Flextime off ("Other absence" only while old data has it). Then the
 * content for the answer: clock times with the part-day absence and the
 * missing-hours note (Worked), or what the whole-day absence means with
 * "until" for several days. Switching a day with times to an absence asks
 * first (state/dayChoice.tsx). Old data with a whole-day absence AND times
 * keeps the times visible with a note that explains the conflict.
 */
import { hasWorkEntries, type DayComputed } from '@shared/rules'
import type { DayEntry, IsoDate, Language } from '@shared/types'
import { translate, useLanguage, useT } from '@renderer/i18n'
import { SegmentedControl } from '@renderer/ui'
import { dayChoiceOf, type DayChoice } from '../logic/dayChoice'
import { absenceLabel, CHOOSABLE_ABSENCES } from '../logic/dayKinds'
import { chooseDay } from '../state/dayChoice'
import { AbsenceRange } from './AbsenceRange'
import { DayTimesSection } from './DayTimesSection'
import { PartDayAbsence } from './PartDayAbsence'
import { WholeDayAbsence } from './WholeDayAbsence'
import styles from './DayPanel.module.css'

function options(lang: Language, current: DayChoice): { value: DayChoice; label: string }[] {
  const types =
    current !== 'worked' && !CHOOSABLE_ABSENCES.includes(current)
      ? [...CHOOSABLE_ABSENCES, current]
      : CHOOSABLE_ABSENCES
  return [
    { value: 'worked', label: translate(lang, 'day.kind.worked') },
    ...types.map((type) => ({ value: type, label: absenceLabel(lang, type) }))
  ]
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
  const title = t('day.kind.title')
  const times = (
    <DayTimesSection key={`times-${date}`} date={date} entry={entry} autoFocus={focusTimes} />
  )
  return (
    <>
      <section className={styles.section}>
        <h4 className={styles.sectionTitle}>{title}</h4>
        <SegmentedControl<DayChoice>
          size="sm"
          aria-label={title}
          value={choice}
          onChange={(v) => void chooseDay(date, v)}
          options={options(lang, choice)}
        />
      </section>
      {choice === 'worked' ? (
        <>
          {times}
          <PartDayAbsence date={date} entry={entry} day={day} />
        </>
      ) : (
        <>
          <WholeDayAbsence date={date} entry={entry} day={day} type={choice} />
          {hasWorkEntries(entry) && times}
          <AbsenceRange key={`${date}-${choice}`} date={date} type={choice} />
        </>
      )}
    </>
  )
}
