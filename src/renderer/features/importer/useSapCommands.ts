/**
 * What the buttons of the SAP time statement check do: read a file (or the
 * example in the browser preview), check pasted text, and the fixes - each
 * one undo step, confirmed by a toast with "Undo". The statement itself is
 * kept only as parsed data in the screen's state, never saved.
 */
import {
  compareStatement,
  differingDays,
  parseSapStatement,
  sapStatementErrorCode,
  type DayCheck,
  type MissingPayout,
  type PeriodCheck
} from '@shared/importers'
import type { Hc, IsoDate, SapStatement, StatementTransfer, TimeInterval } from '@shared/types'
import { goTo } from '@renderer/app/navStore'
import {
  cancelSapPayout,
  ensureHolidayYears,
  errorMessage,
  getData,
  pickSapStatement,
  removeDoubledCorrection,
  takeSapStartValue,
  takeSapTimes,
  takeSapTransfer,
  takeSapValue,
  undo,
  useAppStore
} from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { confirm, toast } from '@renderer/ui'
import { setSap, useImportUi } from './state/importUi'

export interface SapCommands {
  pickFile: () => Promise<void>
  checkText: (text: string) => void
  reset: () => void
  takeTimes: (day: DayCheck) => void
  takeAllTimes: (days: { date: IsoDate; intervals: TimeInterval[] }[]) => void
  takeValue: (day: DayCheck) => void
  takeTransfer: (transfer: StatementTransfer) => void
  cancelPayout: (missing: MissingPayout) => void
  removeCorrection: (id: string, date: IsoDate) => void
  takeStartValue: (periodFrom: IsoDate, sapHc: Hc) => Promise<void>
  openDay: (date: IsoDate) => void
}

/** Shows the checked statement; remembers which days differ right now (to show them as fixed later). */
function showStatement(statement: SapStatement, fileName: string | null): void {
  // Targets depend on the holidays: make sure the years of the statement have them.
  const years = statement.periods.flatMap((p) => [p.from, p.to].map((d) => Number(d.slice(0, 4))))
  ensureHolidayYears([...new Set(years)])
  const checks: PeriodCheck[] = compareStatement(getData(), statement, useAppStore.getState().today)
  setSap({ status: 'ready', fileName, statement, initial: differingDays(checks) })
}

export function useSapCommands(): SapCommands {
  const t = useT()
  const fmt = useFormat()
  const undoAction = { label: t('importer.undo'), onClick: () => void undo() }
  const run = (fn: () => boolean, message: string): void => {
    try {
      if (fn()) toast.success(message, { action: undoAction })
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return {
    pickFile: async () => {
      const before = useImportUi.getState().sap
      setSap({ status: 'reading' })
      try {
        const file = await pickSapStatement()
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
      const workedHc = day.fix.workedHc
      run(
        () => takeSapValue(day.date, workedHc),
        t('sapCheck.done.takeValue', { day: fmt.dateShort(day.date) })
      )
    },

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
      run(
        () => cancelSapPayout(missing, t('sapCheck.transfers.cancelNote', { month })) !== '',
        t('sapCheck.done.cancelPayout', { month, hours: fmt.signedHours(missing.hc) })
      )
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

    openDay: (date) => goTo('timesheet', { date })
  }
}
