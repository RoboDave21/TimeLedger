/**
 * The vacation table: one row per vacation year. Always: carry-over +
 * entitlement + corrections - taken = rest. SAP's rest has the read-only
 * tint; a year that differs gets the warning background.
 */
import type { VacationChainYear } from '@shared/stats'
import { useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { CorrectionCell, DiffCell, HoursCell, SapCell } from './FlexCells'
import { useMonthNames } from './useMonthNames'
import styles from './History.module.css'

type Column = 'year' | 'carryOver' | 'entitlement' | 'corrections' | 'taken' | 'rest' | 'difference'

function Head() {
  const t = useT()
  const col = (key: Column, sub?: string) => (
    <th className={key === 'year' ? undefined : styles.num}>
      {t(`balanceHistory.vacation.columns.${key}`)}
      {sub && <span className={styles.thSub}>{sub}</span>}
    </th>
  )
  return (
    <thead>
      <tr>
        {col('year')}
        {col('carryOver')}
        {col('entitlement')}
        {col('corrections')}
        {col('taken')}
        {col('rest', t('balanceHistory.vacation.columns.app'))}
        {col('rest', t('balanceHistory.vacation.columns.sap'))}
        {col('difference')}
      </tr>
    </thead>
  )
}

function YearRow({ y, label }: { y: VacationChainYear; label: string }) {
  const t = useT()
  const names = useMonthNames()
  const complete = y.compareDate === y.to
  return (
    <tr className={cx(!!y.diffHc && styles.differs)}>
      <td className={styles.yearCell}>
        {label}
        {y.sapFrom && (
          <span className={styles.edge}>
            {t('balanceHistory.from', { month: names.short(y.sapFrom) })}
          </span>
        )}
        {y.sapMonth && !complete && (
          <span className={styles.edge}>
            {t(y.running ? 'balanceHistory.vacation.running' : 'balanceHistory.until', {
              month: names.abbrev(y.sapMonth)
            })}
          </span>
        )}
      </td>
      <HoursCell hc={y.carryOverHc} dashZero />
      <HoursCell hc={y.entitlementHc} />
      <CorrectionCell hc={y.adjustmentHc} list={y.adjustments} section="vacation" />
      <HoursCell hc={y.takenHc} />
      <HoursCell hc={y.restHc} />
      <SapCell hc={y.sapRestHc} />
      <DiffCell diffHc={y.diffHc} />
    </tr>
  )
}

export function VacationTable({
  years,
  label
}: {
  years: VacationChainYear[]
  label: (startYear: number) => string
}) {
  return (
    <div className={styles.card}>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <Head />
          <tbody>
            {years.map((y) => (
              <YearRow key={y.startYear} y={y} label={label(y.startYear)} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
