/**
 * The header rows of the opened "Whole month" card - the same row as a
 * week's (DayHeaderRow): five line tracks shared by every cell (subgrid), on
 * the read-only tint, the line names right-aligned in the label column
 * (HeadCaptions: Worked, Overtime, On projects). Then one MonthWeekHead per
 * week segment (where a week has its days), the input column "Whole month"
 * (where a week has "Whole week"; tooltip: how typing a total works) and
 * "Total" with the month's worked hours (large), overtime and share - the
 * very cells of a week (InputColHead, TotalHead).
 */
import { useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import type { MonthModel } from '../month/useMonthModel'
import { HeadCaptions } from '../week/DayHeaderRow'
import { InputColHead, TotalHead } from '../week/WeekHeadFigures'
import grid from '../week/WeekGrid.module.css'
import styles from '../week/DayHeaderRow.module.css'
import { MonthWeekHead } from './MonthWeekHead'

export function MonthHeadRow({ model, monthKey }: { model: MonthModel; monthKey: string }) {
  const t = useT()
  const tip = t('monthCard.monthColTip')
  return (
    <div role="row" className={cx(grid.row, styles.headRow)}>
      <HeadCaptions />
      {model.segmentSummaries.map((s) => (
        <MonthWeekHead
          key={s.segment.range.from}
          summary={s}
          colors={model.colors}
          monthKey={monthKey}
        />
      ))}
      <InputColHead
        name={t('monthCard.monthCol')}
        tip={tip}
        label={t('monthCard.monthColLabel', { tip })}
      />
      <TotalHead figures={model.summary} />
    </div>
  )
}
