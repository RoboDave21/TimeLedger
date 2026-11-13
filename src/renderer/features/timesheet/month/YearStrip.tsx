/**
 * The strip at the top of the timesheet: previous / next year, Today and the
 * twelve months of the year. Each month carries at most one quiet mark:
 * a check when everything on projects is booked in SAP, a small dot when it
 * has worked hours not booked yet. The tooltip gives the month's figures.
 */
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { monthName, monthShort, type YearMonth } from '@shared/calendar'
import { formatHc } from '@shared/util'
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

const hours = (hc: number) => formatHc(hc, { trimZeros: true, decimals: 1 })

function tooltip(year: number, s: MonthStatus): string {
  const title = `${monthName(s.month, 'en')} ${year}`
  const { workedHc, sharePct, bookedHc } = s.summary
  if (s.mark === 'none') return `${title}: no hours recorded`
  const share = sharePct === null ? '' : `, ${sharePct}% on projects`
  return `${title}: ${hours(workedHc)} h worked${share}, ${hours(bookedHc)} h booked`
}

export function YearStrip({ selected, current, onSelect, onToday }: YearStripProps) {
  const { year } = selected
  const marks = useYearMarks(year)
  return (
    <nav className={styles.strip} aria-label="Month">
      <div className={styles.year}>
        <IconButton
          icon={ChevronLeft}
          size="sm"
          label="Previous year"
          onClick={() => onSelect({ year: year - 1, month: selected.month })}
        />
        <span className={styles.yearText} aria-live="polite">
          {year}
        </span>
        <IconButton
          icon={ChevronRight}
          size="sm"
          label="Next year"
          onClick={() => onSelect({ year: year + 1, month: selected.month })}
        />
        <Button size="sm" variant="ghost" onClick={onToday}>
          Today
        </Button>
      </div>
      <div className={styles.months}>
        {marks.map((s) => {
          const isSelected = s.month === selected.month
          const isCurrent = year === current.year && s.month === current.month
          return (
            <Tooltip key={s.month} content={tooltip(year, s)} describe={false}>
              <button
                type="button"
                className={cx(
                  styles.month,
                  isSelected && styles.selected,
                  isCurrent && styles.current
                )}
                aria-pressed={isSelected}
                aria-current={isCurrent ? 'date' : undefined}
                aria-label={tooltip(year, s)}
                onClick={() => onSelect({ year, month: s.month })}
              >
                {monthShort(s.month)}
                <span className={styles.mark} aria-hidden>
                  {s.mark === 'booked' && <Check size={12} className={styles.booked} />}
                  {s.mark === 'open' && <span className={styles.dot} />}
                </span>
              </button>
            </Tooltip>
          )
        })}
      </div>
    </nav>
  )
}
