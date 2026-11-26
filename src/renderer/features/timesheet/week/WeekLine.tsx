/**
 * A collapsed week: one line with chevron, "Week 40", the working-day range,
 * "this week" for the current week, a split bar of the worked hours by
 * project (with the filled over-assignment badge when more is on projects
 * than worked), the week's booked state in SAP ("✓ Booked", "◐ Partly
 * booked", amber "Changed"; BookingState - shortened to its icon, then
 * without "this week" when the line is too full: useFit; with the day panel
 * open only the icon right after the range), then
 * the figures as plain numbers (worked, overtime, share on projects; names
 * in tooltips). A week with single whole vacation days (also planned ones in
 * a week still without times) adds a small blue badge ("2 days vacation"). A
 * week that is all off (vacation, sick, holidays, ...) shows a band in the
 * colour of its most frequent kind where the bar would be ("Vacation · 5
 * days"; also when week-level hours were assigned to it, which then shows as
 * over-assigned); a week without times says so in one quiet text instead.
 * The whole line is a button that expands it.
 */
import { useRef } from 'react'
import { ChevronRight } from 'lucide-react'
import { PROJECT_OTHER_COLOR } from '@renderer/common'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx, SplitBar } from '@renderer/ui'
import { offKindTone } from '../logic/kindTones'
import { segmentRangeLabel, weekTitle } from '../logic/weekLabel'
import type { WeekSummary } from '../logic/weekSummary'
import { BookingState, bookingWord } from './BookingState'
import { KindBadge } from './DayKindBadges'
import { toneClass } from './kindTone'
import { OverBadge } from './OverBadge'
import type { WeekModel } from './useWeekModel'
import { useFit, tooFull } from './useFit'
import { WeekFigures } from './WeekFigures'
import styles from './WeekLine.module.css'

export interface WeekLineProps {
  model: WeekModel
  colors: ReadonlyMap<string, string>
  /** The week contains today. */
  current: boolean
  onToggle: () => void
}

/** "Vacation, Holiday" + "5 days" of an off week, "2 days vacation" of any other week. */
function useDayTexts(summary: WeekSummary) {
  const t = useT()
  const off = summary.off
  const names = off?.kinds.map((k) => t(`days.${k}`)).join(', ') ?? ''
  const count = !off
    ? ''
    : off.days === 1
      ? t('timesheet.week.offDaysOne')
      : t('timesheet.week.offDays', { count: off.days })
  const n = summary.vacationDays
  const vacation =
    off || n === 0
      ? null
      : n === 1
        ? t('timesheet.week.vacationDaysOne')
        : t('timesheet.week.vacationDays', { count: n })
  return { off, names, count, vacation, spoken: off ? `${names} · ${count}` : vacation }
}

export function WeekLine({ model, colors, current, onToggle }: WeekLineProps) {
  const { monday, start, summary } = model
  const lang = useLanguage()
  const t = useT()
  const fmt = useFormat()
  const title = weekTitle(lang, monday)
  const range = segmentRangeLabel(lang, model.segment, model.saturdayHasData, model.sundayHasData)
  const hasHours = summary.workedHc > 0 || summary.assignedHc > 0
  const { off, names, count, vacation, spoken } = useDayTexts(summary)
  const base = hasHours
    ? t('timesheet.week.lineLabelShare', {
        week: title,
        range,
        share: fmt.percent(summary.sharePct ?? 0)
      })
    : t('timesheet.week.lineLabel', { week: title, range })
  const state = bookingWord(t, summary.booking)
  const label = [base, spoken, state].filter(Boolean).join(', ')
  const barCell = useRef<HTMLSpanElement>(null)
  // 1. the state's word becomes its icon, 2. "this week" goes.
  useFit(barCell, 2, (el) => tooFull(el, `.${styles.bar}, .${styles.band}`))
  const stateProps = { status: summary.booking, details: model.booking, start } as const
  return (
    <div className={styles.line} data-week={start}>
      <button
        type="button"
        className={cx(styles.cells, styles.cellsAll)}
        aria-expanded={false}
        onClick={onToggle}
        aria-label={current ? `${label}, ${t('timesheet.week.thisWeek')}` : label}
      >
        <ChevronRight size={16} className={styles.chevron} aria-hidden />
        <span className={styles.title}>{title}</span>
        <span className={styles.range}>
          {range}
          <BookingState {...stateProps} form="icon" className={styles.rangeState} />
        </span>
        <span ref={barCell} className={styles.barCell}>
          {current && <span className={styles.thisWeek}>{t('timesheet.week.thisWeek')}</span>}
          {hasHours && !off && (
            <SplitBar
              className={styles.bar}
              total={summary.workedHc}
              segments={summary.byProject.map((p) => ({
                key: p.projectId,
                value: p.totalHc,
                color: colors.get(p.projectId) ?? PROJECT_OTHER_COLOR
              }))}
            />
          )}
          {vacation && <KindBadge kind="vacation">{vacation}</KindBadge>}
          {off && (
            <span className={cx(styles.band, toneClass(offKindTone(off.main)))}>
              <span className={styles.bandNames}>{names}</span>
              <span className={styles.bandCount}>· {count}</span>
            </span>
          )}
          {summary.overAssignedHc > 0 && <OverBadge hc={summary.overAssignedHc} />}
          <BookingState {...stateProps} form="line" className={styles.lineState} />
        </span>
        {hasHours ? (
          <WeekFigures summary={summary} />
        ) : off ? (
          <span className={styles.offDash}>–</span>
        ) : (
          <span className={styles.empty}>{t('timesheet.week.noTimes')}</span>
        )}
      </button>
    </div>
  )
}
