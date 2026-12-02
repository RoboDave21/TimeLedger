/**
 * The label of a row of the "Whole month" card, with the same behaviour as a
 * week row (owner's rule, round Z): the name is the "Change project" field
 * (click, Enter / F2 on it, F2 in the Month field, the row menu) - the row's
 * hours of every week of the month move - and the shared row menu (RowMenu):
 * change project, edit project, fill the rest as week hours (the month's open
 * rest into the weeks' Whole week, like typing that total), clear the month's
 * hours and remove the row. "Fill the rest of every day" is left out: the
 * card works only through Whole week (owner's decision 1b).
 */
import { bookedIndex } from '@shared/booking'
import { addDays } from '@shared/calendar'
import { planRowAcross, type ResolvedTarget } from '@shared/projects'
import type { MonthTargetHours } from '@shared/stats'
import { clearRowHours, getData } from '@renderer/data'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { monthSwapFooter } from '../logic/monthRowSwapText'
import type { WeekNumberOf } from '../logic/monthCardText'
import type { RowLabelParts } from '../logic/rowLabel'
import type { MonthModel } from '../month/useMonthModel'
import { addMonthRow } from '../state/monthCardUi'
import { removeMonthRow } from '../state/rowRemove'
import { changeMonthRowProject, rowTargetName } from '../state/rowSwap'
import { openRowSwap } from '../state/timesheetUi'
import { RowLabel } from '../week/RowLabel'
import { RowMenu } from '../week/RowMenu'
import { RowProjectSwap } from '../week/RowProjectSwap'
import { RowTitle } from '../week/RowTitle'

export interface MonthRowLabelProps {
  row: MonthTargetHours
  target: ResolvedTarget | undefined
  parts: RowLabelParts
  /** "Plant Alpha · Design" */
  name: string
  color: string
  model: MonthModel
  monthKey: string
  /** The card's rows in their order. */
  rowKeys: readonly string[]
  weekOf: WeekNumberOf
  /** "Fill the rest as week hours" for the month (state/monthSpread.ts). */
  onFillAsWeek: () => void
}

export function MonthRowLabel(p: MonthRowLabelProps) {
  const { row, model, monthKey } = p
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const project = p.target?.project
  const footerFor = (to: string | null): string => {
    const data = getData()
    const plan = planRowAcross(data, model.segments, row.key, to, bookedIndex(data.bookings))
    const names = { from: rowTargetName(row.key), to: to ? rowTargetName(to) : null }
    return monthSwapFooter(lang, plan, names, p.weekOf)
  }

  return (
    <>
      <RowProjectSwap
        scope={monthKey}
        recentBefore={addDays(model.to, 1)}
        id={row.key}
        name={p.name}
        title={<RowTitle target={p.target} parts={p.parts} />}
        rowIds={p.rowKeys}
        inRowsNote={t('rowMenu.inMonth')}
        footerFor={footerFor}
        onPick={(to) => void changeMonthRowProject(monthKey, model.segments, row.key, to, p.weekOf)}
      >
        <RowLabel parts={p.parts} color={p.color} muted={project?.status === 'archived'} />
      </RowProjectSwap>
      <RowMenu
        name={p.name}
        projectId={project?.id}
        onChangeProject={() => openRowSwap(monthKey, row.key)}
        onFillAsWeek={p.onFillAsWeek}
        onClear={() => {
          // Like a week's "Clear row": the emptied row stays (until it is removed).
          addMonthRow(monthKey, row.key)
          clearRowHours(model.segments, row.key, 'clearRow')
        }}
        clearDisabled={row.totalHc === 0}
        onRemove={() =>
          void removeMonthRow(
            monthKey,
            model.segments,
            row.key,
            p.name,
            { kind: 'month', label: fmt.monthName(Number(model.from.slice(5, 7))) },
            p.rowKeys
          )
        }
      />
    </>
  )
}
