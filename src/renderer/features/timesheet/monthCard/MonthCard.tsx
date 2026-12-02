/**
 * "Whole month" (owner's decisions 1b and 4a, 2026-12-02; sketch
 * docs/design/round-y/month-booking.html, variant B): one more card below the
 * week cards of a month. Collapsed it is one line like a week (MonthLine);
 * opened it shows one row per project with its hours in each week and the
 * month total, which can be typed (MonthGrid). The card stores nothing of its
 * own: it adds up the weeks, and a typed total is spread into their "Whole
 * week" hours (state/monthSpread.ts).
 */
import { cx } from '@renderer/ui'
import type { MonthModel } from '../month/useMonthModel'
import { toggleMonthCard, useMonthCardUi } from '../state/monthCardUi'
import weekStyles from '../week/WeekSection.module.css'
import { MonthCardHeader } from './MonthCardHeader'
import { MonthGrid } from './MonthGrid'
import { MonthLine } from './MonthLine'
import { useMonthCardModel } from './useMonthCardModel'

export interface MonthCardProps {
  model: MonthModel
  /** "2026-10": the month shown. */
  monthKey: string
}

export function MonthCard({ model, monthKey }: MonthCardProps) {
  const open = useMonthCardUi((s) => s.open[monthKey] === true)
  const card = useMonthCardModel(model, monthKey)
  if (model.segments.length === 0) return null
  const toggle = (): void => toggleMonthCard(monthKey)
  return (
    <section className={cx(weekStyles.week)} data-month-card={monthKey}>
      {open ? (
        <>
          <MonthCardHeader model={model} card={card} onToggle={toggle} />
          <MonthGrid model={model} card={card} monthKey={monthKey} />
        </>
      ) : (
        <MonthLine model={model} rowCount={card.rows.length} onToggle={toggle} />
      )}
    </section>
  )
}
