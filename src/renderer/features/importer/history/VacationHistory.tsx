/**
 * Vacation over the years: one row per vacation year (Settings > Vacation
 * gives its start day) with carry-over, entitlement, corrections, taken,
 * TimeLedger's rest, SAP's rest and the difference; one sentence on top,
 * with "Adjust carry-over" for the first year that differs (the same fix
 * and confirm as in the statement check).
 */
import { useMemo, type ReactNode } from 'react'
import { carryOverFix } from '@shared/importers'
import {
  isCalendarVacationYear,
  MAX_VACATION_HC,
  vacationYearRange,
  vacationYearStart
} from '@shared/rules'
import { vacationChain } from '@shared/stats'
import { goTo } from '@renderer/app/navStore'
import { useAppStore } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Button, Tooltip } from '@renderer/ui'
import { useVacationYearLabel } from '@renderer/common'
import { differingYears, vacationYearShort } from '../logic/historyModel'
import { useSapCommands } from '../useSapCommands'
import { emphasized, SummaryLine } from './SummaryLine'
import { useMonthNames } from './useMonthNames'
import { VacationTable } from './VacationTable'
import styles from './History.module.css'

export function VacationHistory({ control }: { control: ReactNode }) {
  const t = useT()
  const fmt = useFormat()
  const names = useMonthNames()
  const yearLabel = useVacationYearLabel()
  const commands = useSapCommands()
  const data = useAppStore((s) => s.data)
  const today = useAppStore((s) => s.today)
  const years = useMemo(() => vacationChain(data, today), [data, today])
  const start = vacationYearStart(data.settings.vacation)
  const calendar = isCalendarVacationYear(start)
  const short = (startYear: number): string => vacationYearShort(startYear, calendar)

  const sample = vacationYearRange(2025, start)
  const head = (
    <div className={styles.head}>
      {control}
      <span className={styles.source}>
        {t('balanceHistory.vacation.source', {
          range: `${fmt.dayAndMonth(sample.from)} – ${fmt.dayAndMonth(sample.to)}`
        })}
        <button
          type="button"
          className={styles.link}
          onClick={() => goTo('settings', { section: 'vacation' })}
        >
          {t('balanceHistory.vacation.settingsLink')}
        </button>
      </span>
    </div>
  )
  if (years.length === 0)
    return (
      <>
        {head}
        <p className={styles.footnote}>{t('balanceHistory.vacation.none')}</p>
      </>
    )

  const differing = differingYears(years)
  const first = differing[0]
  let text = t('balanceHistory.vacation.allAgree')
  let action: ReactNode = null
  if (first) {
    const hours = fmt.hours(Math.abs(first.diffHc!), { unit: true })
    const gap = t(
      first.diffHc! > 0 ? 'balanceHistory.vacation.gapMore' : 'balanceHistory.vacation.gapLess',
      { hours }
    )
    text = t(
      differing.length === 1
        ? 'balanceHistory.vacation.oneDiff'
        : 'balanceHistory.vacation.manyDiffs',
      {
        year: emphasized(short(first.startYear)),
        month: names.name(first.sapMonth!),
        gap: emphasized(gap),
        count: differing.length
      }
    )
    const fix = carryOverFix(data, first.compareDate, first.sapRestHc, today)
    if (fix && Math.abs(fix.newHc) <= MAX_VACATION_HC)
      action = (
        <Tooltip
          content={t('sapCheck.balances.adjustCarryOverTip', { year: yearLabel(fix.startYear) })}
        >
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void commands.adjustCarryOver(fix, first.compareDate)}
          >
            {t('sapCheck.balances.adjustCarryOver')}
          </Button>
        </Tooltip>
      )
  }

  return (
    <>
      {head}
      <SummaryLine text={text} action={action} />
      <VacationTable years={years} label={short} />
      <p className={styles.footnote}>{t('balanceHistory.vacation.footnote')}</p>
    </>
  )
}
