/**
 * Header of the opened "Whole month" card, like a week's header line:
 * chevron, "Whole month" and the month's range (the clickable part that
 * closes it), the over badge when some week is over-assigned; below one
 * quiet sentence how the card works - plus, when weeks are already booked in
 * SAP, which ones and where a new total goes instead ("KW 40 ist schon in SAP
 * gebucht – verteilt auf KW 41 – 44"; 3a).
 */
import { ChevronRight } from 'lucide-react'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { bookedNote } from '../logic/monthCardText'
import type { MonthModel } from '../month/useMonthModel'
import { OverBadge } from '../week/OverBadge'
import lineStyles from '../week/WeekLine.module.css'
import type { MonthCardModel } from './useMonthCardModel'
import styles from './MonthCard.module.css'

export interface MonthCardHeaderProps {
  model: MonthModel
  card: MonthCardModel
  onToggle: () => void
}

export function MonthCardHeader({ model, card, onToggle }: MonthCardHeaderProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const month = Number(model.from.slice(5, 7))
  const title = t('monthCard.title')
  const weekOf = (i: number): number => model.segments[i].isoWeek
  const booked = card.weeks.flatMap((w, i) => (w.booked ? [weekOf(i)] : []))
  const open = card.weeks.flatMap((w, i) => (w.booked ? [] : [weekOf(i)]))
  const note = bookedNote(lang, booked, open, fmt.monthName(month))
  return (
    <>
      <div className={cx(lineStyles.line, lineStyles.open)}>
        <button
          type="button"
          className={cx(lineStyles.cells, lineStyles.cellsTitle)}
          aria-expanded
          onClick={onToggle}
        >
          <ChevronRight size={16} className={lineStyles.chevron} aria-hidden />
          <span className={styles.lineTitle}>
            <span className={lineStyles.title}>{title}</span>
            <span className={lineStyles.range}>
              {fmt.dateRange(model.from, model.to, { year: false })}
            </span>
          </span>
        </button>
        <span className={lineStyles.headerMain}>
          {model.summary.overAssignedHc > 0 && (
            <OverBadge hc={model.summary.overAssignedHc} className={lineStyles.headerBadge} />
          )}
        </span>
      </div>
      <p className={styles.lead}>
        {t('monthCard.lead')}
        {note && <span className={styles.booked}> {note}</span>}
      </p>
    </>
  )
}
