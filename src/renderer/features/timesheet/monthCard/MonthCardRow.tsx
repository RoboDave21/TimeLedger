/**
 * A project row of the "Whole month" card: its label (colour dot, name,
 * receiver - RowLabel), its hours in each week of the month (day hours of
 * the week's own days plus Whole week; read-only, a click opens that week
 * and lights up the project's Whole week cell), the month total as the one
 * white input of the row (where a week row has Whole week) and the read-only
 * Total - built on the week's GridRow, so it looks exactly like a week row
 * (Total shows the month total again: the month has no hours besides its
 * weeks, so nothing else could stand there). While a total is typed the row reports the
 * preview (where the hours would go); a total that would need lowering hours
 * on days is refused with the reason. Enter / leaving the field spreads it
 * (state/monthSpread.ts). The label (MonthRowLabel) has the week rows'
 * "Change project" field and row menu; F2 in the Whole month field opens the search.
 */
import { useEffect, useMemo, useState } from 'react'
import { projectIdOfKey, resolveTarget } from '@shared/projects'
import { planMonthSpread, type MonthTargetHours } from '@shared/stats'
import type { Hc, IsoDate } from '@shared/types'
import { parseHoursInput } from '@shared/util'
import { HoursValue, PROJECT_OTHER_COLOR } from '@renderer/common'
import { useProjectsById } from '@renderer/data'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx, HoursInput, toast } from '@renderer/ui'
import { previewText } from '../logic/monthCardText'
import { rowLabelParts } from '../logic/rowLabel'
import type { MonthModel } from '../month/useMonthModel'
import { useMonthCardUi } from '../state/monthCardUi'
import { spreadMonthTotal } from '../state/monthSpread'
import { openRowSwap } from '../state/timesheetUi'
import { GridRow } from '../week/GridRow'
import grid from '../week/WeekGrid.module.css'
import cellStyles from '../week/HoursCell.module.css'
import { MonthRowLabel } from './MonthRowLabel'
import { MonthWeekCell } from './MonthWeekCell'
import type { MonthCardModel } from './useMonthCardModel'

/** A month total may be as large as the month (31 x 24 h). */
const MAX_MONTH_HC: Hc = 31 * 2400

export interface MonthCardRowProps {
  row: MonthTargetHours
  model: MonthModel
  card: MonthCardModel
  monthKey: string
  first: boolean
  /** The card's rows in their order (Change project, Remove row). */
  rowKeys: readonly string[]
  weekOf: (start: IsoDate) => number
  onPreview: (text: string | null) => void
}

export function MonthCardRow({
  row,
  model,
  card,
  monthKey,
  first,
  rowKeys,
  weekOf,
  onPreview
}: MonthCardRowProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const projectsById = useProjectsById()
  const target = resolveTarget(projectsById, row.key)
  const parts = rowLabelParts(
    target?.project,
    target?.subPosition,
    t('common.unknownProject'),
    model.from
  )
  const name = parts.subName ? `${parts.name} · ${parts.subName}` : parts.name
  const weeks = useMemo(() => card.spreadWeeksFor(row), [card, row])
  const planFor = (hc: Hc) => planMonthSpread(weeks, row.totalHc, hc)

  // The typed text: the preview, and the reason when the total is refused.
  const [draft, setDraft] = useState<string | null>(null)
  const [lastTyped, setLastTyped] = useState<Hc | null>(null)
  const typed = draft === null ? null : parseHoursInput(draft.trim(), MAX_MONTH_HC)
  useEffect(() => {
    if (typed !== null) setLastTyped(typed)
  }, [typed])
  const preview = typed === null ? null : previewText(lang, planFor(typed), weekOf)
  useEffect(() => onPreview(preview), [preview, onPreview])
  useEffect(() => () => onPreview(null), [onPreview])
  const refused = lastTyped === null ? null : planFor(lastTyped)
  const refusalReason =
    refused?.kind === 'tooLow' ? (previewText(lang, refused, weekOf) ?? undefined) : undefined

  const flash = useMonthCardUi(
    (s) => s.rowFlash?.monthKey === monthKey && s.rowFlash.key === row.key
  )

  const commit = (hc: Hc | null): void => {
    void spreadMonthTotal({
      key: row.key,
      name,
      monthName: fmt.monthName(Number(model.from.slice(5, 7))),
      weeks,
      currentHc: row.totalHc,
      nextHc: hc ?? 0,
      weekNumberOf: weekOf
    })
  }
  // "Fill the rest as week hours": the open weeks' rest into their Whole week,
  // the same as typing that total (only booked weeks have rest: it asks first).
  const fillAsWeek = (): void => {
    const rest = (open: boolean) =>
      weeks.reduce((sum, w) => (open && w.booked ? sum : sum + Math.max(0, w.restHc)), 0)
    const extra = rest(true) || rest(false)
    if (extra === 0) toast.info(t('rowMenu.nothingLeftMonth'))
    else commit(row.totalHc + extra)
  }

  const label = (
    <MonthRowLabel
      row={row}
      target={target}
      parts={parts}
      name={name}
      color={model.colors.get(projectIdOfKey(row.key)) ?? PROJECT_OTHER_COLOR}
      model={model}
      monthKey={monthKey}
      rowKeys={rowKeys}
      weekOf={weekOf}
      onFillAsWeek={fillAsWeek}
    />
  )
  // Built like a week row (GridRow): weeks where a week has its days, the month
  // total where a week has Whole week, then the read-only Total.
  return (
    <GridRow
      label={label}
      className={cx(grid.projectRow, first && grid.firstProject, flash && grid.flashRow)}
      week={
        <div role="gridcell" className={cx(grid.cell, grid.weekCol)}>
          <div className={cellStyles.wrap}>
            <HoursInput
              size="sm"
              trimZeros
              value={row.totalHc > 0 ? row.totalHc : null}
              maxHc={MAX_MONTH_HC}
              allowEmpty={false}
              acceptValue={(hc) => planFor(hc).kind !== 'tooLow'}
              explainRefusal
              refusalReason={refusalReason}
              onDraft={setDraft}
              onCommit={commit}
              onKeyDown={(e) => {
                if (e.key !== 'F2') return
                e.preventDefault()
                openRowSwap(monthKey, row.key)
              }}
              aria-label={t('monthCard.monthInput', { name })}
              data-month-input={row.key}
              className={cellStyles.input}
            />
          </div>
        </div>
      }
      total={row.totalHc > 0 && <HoursValue hc={row.totalHc} trimZeros dimZero={false} />}
      totalLabel={t('timesheet.row.total', { name })}
    >
      {model.segments.map((segment, i) => (
        <MonthWeekCell
          key={segment.range.from}
          segment={segment}
          targetKey={row.key}
          hc={row.segmentHc[i]}
          name={name}
          monthKey={monthKey}
        />
      ))}
    </GridRow>
  )
}
