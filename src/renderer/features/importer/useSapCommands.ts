/**
 * What the buttons of the SAP time statement check do: read a file (chosen,
 * dropped, or the example in the browser preview), check pasted text, and the fixes - each
 * one undo step, confirmed by a toast with "Undo". The statement itself is
 * kept only as parsed data in the screen's state, never saved.
 */
import {
  compareStatement,
  confirmedManualCredits,
  differingDays,
  parseSapStatement,
  sapStatementErrorCode,
  type CarryOverFix,
  type DayCheck,
  type KindChange,
  type MissingPayout,
  type PeriodCheck,
  type SapValue
} from '@shared/importers'
import { toIsoDate } from '@shared/calendar'
import { vacationYearStart } from '@shared/rules'
import type {
  AbsenceType,
  Hc,
  IsoDate,
  SapStatement,
  StatementTransfer,
  TimeInterval
} from '@shared/types'
import { useVacationYearLabel } from '@renderer/common'
import { goTo } from '@renderer/app/navStore'
import {
  cancelSapPayout,
  confirmManualCredits,
  ensureHolidayYears,
  errorMessage,
  getData,
  openDroppedSapStatement,
  pickSapStatement,
  removeDoubledCorrection,
  takeSapCarryOver,
  takeSapAbsences,
  takeSapKinds,
  takeSapStartValue,
  takeSapTimes,
  takeSapTransfer,
  takeSapValue,
  takeSapValues,
  undo,
  useAppStore
} from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { confirm, toast } from '@renderer/ui'
import { absenceKindName } from './logic/sapText'
import { setSap, useImportUi } from './state/importUi'

export interface SapCommands {
  /** The file dialog, or a dropped file (drag and drop) instead. */
  pickFile: (dropped?: File) => Promise<void>
  checkText: (text: string) => void
  reset: () => void
  takeTimes: (day: DayCheck) => void
  takeAllTimes: (days: { date: IsoDate; intervals: TimeInterval[] }[]) => void
  takeValue: (day: DayCheck) => void
  takeAllValues: (values: SapValue[]) => void
  takeKinds: (days: { date: IsoDate; changes: KindChange[] }[]) => void
  takeAbsences: (days: { date: IsoDate; type: AbsenceType }[]) => void
  takeTransfer: (transfer: StatementTransfer) => void
  cancelPayout: (missing: MissingPayout) => void
  removeCorrection: (id: string, date: IsoDate) => void
  takeStartValue: (periodFrom: IsoDate, sapHc: Hc) => Promise<void>
  adjustCarryOver: (fix: CarryOverFix, periodTo: IsoDate) => Promise<void>
  openDay: (date: IsoDate) => void
}

/**
 * Shows the checked statement; remembers which days differ right now (to show
 * them as fixed later). Days whose time credited by hand SAP credits the same
 * become SAP's value right away (one undo step) - the only change made without
 * a click, because no figure changes.
 */
function showStatement(statement: SapStatement, fileName: string | null): void {
  // Targets depend on the holidays: make sure the years of the statement have them.
  const years = statement.periods.flatMap((p) => [p.from, p.to].map((d) => Number(d.slice(0, 4))))
  ensureHolidayYears([...new Set(years)])
  const check = (): PeriodCheck[] =>
    compareStatement(getData(), statement, useAppStore.getState().today)
  let checks = check()
  const confirmed = confirmedManualCredits(checks)
  if (confirmed.length > 0 && confirmManualCredits(confirmed)) checks = check()
  setSap({
    status: 'ready',
    fileName,
    statement,
    initial: differingDays(checks),
    confirmed: confirmed.map((v) => v.date)
  })
}

export function useSapCommands(): SapCommands {
  const t = useT()
  const fmt = useFormat()
  const yearLabel = useVacationYearLabel()
  const undoAction = { label: t('importer.undo'), onClick: () => void undo() }
  const run = (fn: () => boolean, message: string): void => {
    try {
      if (fn()) toast.success(message, { action: undoAction })
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return {
    pickFile: async (dropped) => {
      const before = useImportUi.getState().sap
      setSap({ status: 'reading' })
      try {
        const file = dropped ? await openDroppedSapStatement(dropped) : await pickSapStatement()
        if (file) showStatement(file.statement, file.fileName)
        else setSap(before.status === 'reading' ? { status: 'idle' } : before)
      } catch (err) {
        const text = errorMessage(err)
        const code = sapStatementErrorCode(text)
        const message = code
          ? t(`sapCheck.errors.${code}`)
          : t('sapCheck.errors.other', { error: text })
        setSap({ status: 'error', message })
      }
    },

    checkText: (text) => showStatement(parseSapStatement(text), null),

    reset: () => setSap({ status: 'idle' }),

    takeTimes: (day) => {
      if (day.fix?.kind !== 'takeTimes') return
      const intervals = day.fix.intervals
      run(
        () => takeSapTimes([{ date: day.date, intervals }]),
        t('sapCheck.done.takeTimes', { day: fmt.dateShort(day.date) })
      )
    },

    takeAllTimes: (days) =>
      run(() => takeSapTimes(days), t('sapCheck.done.takeAllTimes', { count: days.length })),

    takeValue: (day) => {
      if (day.fix?.kind !== 'takeValue') return
      const { workedHc, coreTimeHc } = day.fix
      run(
        () => takeSapValue(day.date, workedHc, coreTimeHc),
        t('sapCheck.done.takeValue', { day: fmt.dateShort(day.date) })
      )
    },

    takeAllValues: (values) =>
      run(() => takeSapValues(values), t('sapCheck.done.takeAllValues', { count: values.length })),

    takeKinds: (days) =>
      run(
        () => takeSapKinds(days),
        days.length === 1
          ? t('sapCheck.done.takeKindsOne', { day: fmt.dateShort(days[0]!.date) })
          : t('sapCheck.done.takeKinds', { count: days.length })
      ),

    takeAbsences: (days) =>
      run(
        () => takeSapAbsences(days),
        days.length === 1
          ? t('sapCheck.done.takeAbsence', {
              day: fmt.dateShort(days[0]!.date),
              kind: t(`sapCheck.kinds.${absenceKindName(days[0]!.type)}`)
            })
          : t('sapCheck.done.takeAllAbsences', { count: days.length })
      ),

    takeTransfer: (transfer) =>
      run(
        () => takeSapTransfer(transfer) !== '',
        t('sapCheck.done.takeTransfer', {
          hours: fmt.signedHours(transfer.hc),
          day: fmt.dateShort(transfer.from)
        })
      ),

    cancelPayout: (missing) => {
      const month = fmt.monthYear(
        Number(missing.date.slice(0, 4)),
        Number(missing.date.slice(5, 7))
      )
      run(() => cancelSapPayout(missing), t('sapCheck.done.cancelPayout', { month }))
    },

    removeCorrection: (id, date) =>
      run(
        () => removeDoubledCorrection(id),
        t('sapCheck.done.removeCorrection', { day: fmt.dateShort(date) })
      ),

    takeStartValue: async (periodFrom, sapHc) => {
      const date = fmt.dayMonthYear(periodFrom)
      const hours = fmt.signedHours(sapHc)
      const ok = await confirm({
        title: t('sapCheck.balances.confirmTitle'),
        message: t('sapCheck.balances.confirmText', { date, hours }),
        confirmLabel: t('sapCheck.balances.takeStart')
      })
      if (ok)
        run(
          () => takeSapStartValue(periodFrom, sapHc),
          t('sapCheck.done.takeStartValue', { day: date, hours })
        )
    },

    adjustCarryOver: async (fix, periodTo) => {
      const year = yearLabel(fix.startYear)
      const start = vacationYearStart(getData().settings.vacation)
      const newHours = fmt.hours(fix.newHc)
      const ok = await confirm({
        title: t('sapCheck.balances.carryOverConfirmTitle'),
        message: t('sapCheck.balances.carryOverConfirmText', {
          year,
          old: fmt.hours(fix.oldHc),
          new: newHours,
          date: fmt.dayMonthYear(periodTo),
          sap: fmt.hours(fix.sapHc),
          start: fmt.dayAndMonth(toIsoDate(2025, start.month, start.day))
        }),
        confirmLabel: t('sapCheck.balances.adjustCarryOver')
      })
      if (ok)
        run(
          () => takeSapCarryOver(fix.startYear, fix.newHc),
          t('sapCheck.done.adjustCarryOver', { year, hours: newHours })
        )
    },

    openDay: (date) => goTo('timesheet', { date, from: 'sapCheck' })
  }
}
