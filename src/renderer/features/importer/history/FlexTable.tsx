/**
 * The flextime table: one row per calendar year (opens to its months) with
 * start, days, payout, resets, other corrections, TimeLedger's end, SAP's
 * end (read-only tint) and the difference. Rows that differ from SAP get the
 * warning background. Always: start + days - payout + corrections = end.
 */
import { ChevronRight } from 'lucide-react'
import type { FlexChain, FlexChainMonth, FlexChainYear } from '@shared/stats'
import { goTo } from '@renderer/app/navStore'
import { useT } from '@renderer/i18n'
import { cx, Tooltip } from '@renderer/ui'
import { toggleHistoryYear, useCheckUi } from '../state/checkUi'
import { CorrectionCell, DiffCell, HoursCell, PayoutCell, SapCell, UnclearCells } from './FlexCells'
import { useMonthNames } from './useMonthNames'
import styles from './History.module.css'

type Column = 'year' | 'start' | 'days' | 'payout' | 'reset' | 'other' | 'end' | 'difference'

function Head() {
  const t = useT()
  const col = (key: Column, sub?: string) => (
    <th className={key === 'year' ? undefined : styles.num}>
      {t(`balanceHistory.flex.columns.${key}`)}
      {sub && <span className={styles.thSub}>{sub}</span>}
    </th>
  )
  return (
    <thead>
      <tr>
        {col('year')}
        {col('start')}
        {col('days', t('balanceHistory.flex.columns.daysSub'))}
        {col('payout')}
        {col('reset', t('balanceHistory.flex.columns.resetSub'))}
        {col('other', t('balanceHistory.flex.columns.otherSub'))}
        {col('end', t('balanceHistory.flex.columns.app'))}
        {col('end', t('balanceHistory.flex.columns.sap'))}
        {col('difference')}
      </tr>
    </thead>
  )
}

function MonthRow({ m }: { m: FlexChainMonth }) {
  const t = useT()
  const names = useMonthNames()
  const missing = m.sap === null
  return (
    <tr
      className={cx(
        styles.monthRow,
        missing && styles.missing,
        (!!m.diffHc || !!m.sapUnclear) && styles.differs
      )}
    >
      <td className={styles.monthName}>
        <Tooltip content={t('balanceHistory.flex.openMonthRow', { month: names.long(m.month) })}>
          <button
            type="button"
            className={styles.link}
            onClick={() => goTo('timesheet', { date: `${m.month}-01`, from: 'sapCheck' })}
          >
            {names.name(m.month)}
          </button>
        </Tooltip>
      </td>
      <HoursCell hc={m.startHc} />
      <HoursCell hc={m.daysHc} toned dashZero />
      <PayoutCell m={m} />
      <CorrectionCell hc={m.resetHc} list={m.resets} section="flextime" />
      <CorrectionCell hc={m.otherHc} list={m.others} section="flextime" />
      <HoursCell hc={m.endHc} />
      {missing ? (
        <td colSpan={2} className={cx(styles.sap, styles.missingText)}>
          {t('balanceHistory.noStatement')}
        </td>
      ) : m.sapUnclear ? (
        <UnclearCells unclear={m.sapUnclear} />
      ) : (
        <>
          <SapCell hc={m.sapEndHc} />
          <DiffCell diffHc={m.diffHc} />
        </>
      )}
    </tr>
  )
}

function YearRow({ y }: { y: FlexChainYear }) {
  const t = useT()
  const names = useMonthNames()
  const open = useCheckUi((s) => s.openYears.includes(y.year))
  const first = y.months[0]!.month
  const lastMonth = y.months.at(-1)!
  // SAP's year end only when SAP has the year's last month; else the months say it.
  const atEnd = y.last !== null && y.last.month === lastMonth.month ? y.last : null
  const unclear =
    y.unclearMonths === 0
      ? undefined
      : y.unclearMonths === 1
        ? t('balanceHistory.flex.monthUnclearOne')
        : t('balanceHistory.flex.monthsUnclear', { count: y.unclearMonths })
  // The year end's own difference first; else how many months differ; else unclear ones.
  const differ =
    atEnd && atEnd.diffHc
      ? undefined
      : y.differingMonths === 0
        ? unclear
        : y.differingMonths === 1
          ? t('balanceHistory.flex.monthDiffersOne')
          : t('balanceHistory.flex.monthsDiffer', { count: y.differingMonths })
  return (
    <>
      <tr className={cx((y.differingMonths > 0 || y.unclearMonths > 0) && styles.differs)}>
        <td className={styles.yearCell}>
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={open}
            aria-label={t(open ? 'balanceHistory.flex.collapse' : 'balanceHistory.flex.expand', {
              year: y.year
            })}
            onClick={() => toggleHistoryYear(y.year)}
          >
            <ChevronRight className={cx(styles.chevron, open && styles.chevronOpen)} aria-hidden />
            {y.year}
          </button>
          {!first.endsWith('-01') && (
            <span className={styles.edge}>
              {t('balanceHistory.from', { month: names.abbrev(first) })}
            </span>
          )}
          {!lastMonth.month.endsWith('-12') && (
            <span className={styles.edge}>
              {t('balanceHistory.until', { month: names.abbrev(lastMonth.month) })}
            </span>
          )}
        </td>
        <HoursCell hc={y.startHc} />
        <HoursCell hc={y.daysHc} toned dashZero />
        <HoursCell hc={-y.payoutHc} dashZero />
        <HoursCell hc={y.resetHc} signed dashZero />
        <HoursCell hc={y.otherHc} signed dashZero />
        <HoursCell hc={y.endHc} />
        <SapCell hc={atEnd?.sapEndHc ?? null} />
        <DiffCell diffHc={atEnd ? atEnd.diffHc : y.last ? 0 : null} text={differ} />
      </tr>
      {open && y.months.map((m) => <MonthRow key={m.month} m={m} />)}
    </>
  )
}

export function FlexTable({ chain }: { chain: FlexChain }) {
  return (
    <div className={styles.card}>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <Head />
          <tbody>
            {chain.years.map((y) => (
              <YearRow key={y.year} y={y} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
