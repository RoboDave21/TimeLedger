/**
 * The strip at the top of the timesheet: previous / next year, Today and the
 * twelve months of the year. The month of today's week has its name in the
 * accent colour. Each month carries at most one quiet mark:
 * a check when everything on projects is booked in SAP, a small dot when it
 * has worked hours not booked yet. The tooltip gives the month's figures.
 */
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import type { YearMonth } from '@shared/calendar'
import { formatFor, translate, useFormat, useLanguage, useT } from '@renderer/i18n'
import type { Language } from '@shared/types'
import { Button, cx, IconButton, Tooltip } from '@renderer/ui'
import { useYearMarks, type MonthStatus } from './useYearMarks'
import styles from './YearStrip.module.css'

export interface YearStripProps {
  selected: YearMonth
  /** The month that owns this week (marked as "current"). */
  current: YearMonth
  onSelect: (ym: YearMonth) => void
  onToday: () => void
}

function tooltip(lang: Language, year: number, s: MonthStatus): string {
  const f = formatFor(lang)
  const month = f.monthYear(year, s.month)
  const { workedHc, sharePct, bookedHc } = s.summary
  if (s.mark === 'none') return translate(lang, 'timesheet.year.monthEmpty', { month })
  const hours = (hc: number) => f.hours(hc, { trimZeros: true, decimals: 1 })
  const params = { month, worked: hours(workedHc), booked: hours(bookedHc) }
  return sharePct === null
    ? translate(lang, 'timesheet.year.monthFigures', params)
    : translate(lang, 'timesheet.year.monthFiguresShare', { ...params, share: f.percent(sharePct) })
}

export function YearStrip({ selected, current, onSelect, onToday }: YearStripProps) {
  const { year } = selected
  const marks = useYearMarks(year)
  const lang = useLanguage()
  const t = useT()
  const fmt = useFormat()
  return (
    <nav className={styles.strip} aria-label={t('timesheet.year.label')}>
      <div className={styles.year}>
        <IconButton
          icon={ChevronLeft}
          size="sm"
          label={t('timesheet.year.previous')}
          onClick={() => onSelect({ year: year - 1, month: selected.month })}
        />
        <span className={styles.yearText} aria-live="polite">
          {year}
        </span>
        <IconButton
          icon={ChevronRight}
          size="sm"
          label={t('timesheet.year.next')}
          onClick={() => onSelect({ year: year + 1, month: selected.month })}
        />
        <Button size="sm" variant="ghost" onClick={onToday}>
          {t('common.today')}
        </Button>
      </div>
      <div className={styles.months}>
        {marks.map((s) => {
          const isSelected = s.month === selected.month
          const isCurrent = year === current.year && s.month === current.month
          const tip = isCurrent
            ? t('timesheet.year.currentMonth', { text: tooltip(lang, year, s) })
            : tooltip(lang, year, s)
          return (
            <Tooltip key={s.month} content={tip} describe={false}>
              <button
                type="button"
                className={cx(
                  styles.month,
                  isSelected && styles.selected,
                  isCurrent && styles.current
                )}
                aria-pressed={isSelected}
                aria-current={isCurrent ? 'date' : undefined}
                aria-label={tip}
                onClick={() => onSelect({ year, month: s.month })}
              >
                {fmt.monthShort(s.month)}
                {s.mark !== 'none' && (
                  <span className={styles.mark} aria-hidden>
                    {s.mark === 'booked' && <Check size={12} className={styles.booked} />}
                    {s.mark === 'open' && <span className={styles.dot} />}
                  </span>
                )}
              </button>
            </Tooltip>
          )
        })}
      </div>
    </nav>
  )
}
