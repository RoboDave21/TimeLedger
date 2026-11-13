/**
 * Settings > Vacation: yearly entitlement (also in days), carry-over per year,
 * HR corrections, and this year's account (entitlement, carry-over, taken,
 * planned, remaining).
 */
import { useMemo } from 'react'
import { yearOf } from '@shared/calendar'
import { HoursValue } from '@renderer/common'
import {
  updateVacationSettings,
  useAppStore,
  useSettings,
  useToday,
  useVacationSummary
} from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Field, HoursInput, StatTile } from '@renderer/ui'
import { AdjustmentList } from '../parts/AdjustmentList'
import { SettingsGroup, SettingsSection } from '../parts/SettingsSection'
import { daysTenths, vacationYears } from '../logic/vacationYears'
import blocks from '../parts/blocks.module.css'
import styles from '../parts/settings.module.css'

/** Largest entitlement or carry-over: 999 hours. */
const MAX_VACATION_HC = 99900

const hours = (hc: number) => <HoursValue hc={hc} trimZeros />

export function VacationSection() {
  const t = useT()
  const fmt = useFormat()
  const settings = useSettings()
  const data = useAppStore((s) => s.data)
  const today = useToday()
  const year = yearOf(today)
  const summary = useVacationSummary(year)
  const { vacation, targetHcByWeekday } = settings
  const { days, adjustments } = data
  const years = useMemo(() => vacationYears(data, year), [days, adjustments, settings, year])
  const dayHc = targetHcByWeekday[0]
  const tenths = daysTenths(vacation.entitlementHcPerYear, dayHc)

  const setCarryOver = (y: number, hc: number | null): void => {
    const next = { ...vacation.carryOverHcByYear }
    if (hc === null || hc === 0) delete next[String(y)]
    else next[String(y)] = hc
    updateVacationSettings({ carryOverHcByYear: next })
  }

  return (
    <SettingsSection title={t('settings.sections.vacation')} intro={t('settings.vacation.intro')}>
      <div className={blocks.summary}>
        <span className={styles.label}>{t('settings.vacation.summary', { year })}</span>
        <div className={blocks.tiles}>
          <StatTile
            label={t('settings.vacation.figures.entitlement')}
            value={hours(summary.entitlementHc)}
          />
          <StatTile
            label={t('settings.vacation.figures.carryOver')}
            value={hours(summary.carryOverHc)}
          />
          {summary.adjustmentHc !== 0 && (
            <StatTile
              label={t('settings.vacation.figures.corrections')}
              value={<HoursValue hc={summary.adjustmentHc} trimZeros showPlus />}
            />
          )}
          <StatTile
            label={t('settings.vacation.figures.taken')}
            value={hours(summary.takenHc)}
            sub={t('settings.vacation.takenTip')}
          />
          <StatTile
            label={t('settings.vacation.figures.planned')}
            value={hours(summary.plannedHc)}
            sub={t('settings.vacation.plannedTip')}
          />
          <StatTile
            label={t('settings.vacation.figures.remaining')}
            tone="info"
            value={<HoursValue hc={summary.remainingHc} trimZeros unit />}
          />
        </div>
      </div>
      <Field
        label={t('settings.vacation.entitlement')}
        hint={t('settings.vacation.entitlementHint')}
      >
        <span className={styles.inlineRow}>
          <HoursInput
            className={styles.hoursField}
            value={vacation.entitlementHcPerYear}
            trimZeros
            allowEmpty={false}
            maxHc={MAX_VACATION_HC}
            onCommit={(hc) => hc !== null && updateVacationSettings({ entitlementHcPerYear: hc })}
          />
          {tenths !== null && (
            <span className={styles.muted}>
              {t('settings.vacation.inDays', {
                days: fmt.hours(tenths * 10, { decimals: 1, trimZeros: true }),
                dayHours: fmt.hours(dayHc, { trimZeros: true })
              })}
            </span>
          )}
        </span>
      </Field>
      <SettingsGroup
        title={t('settings.vacation.carryOver')}
        hint={t('settings.vacation.carryOverHint')}
      >
        <div className={blocks.yearRows}>
          {years.map((y) => (
            <label key={y} className={blocks.yearRow}>
              <span className={blocks.yearLabel}>{y}</span>
              <HoursInput
                size="sm"
                className={styles.hoursField}
                value={vacation.carryOverHcByYear[String(y)] ?? 0}
                trimZeros
                allowNegative
                maxHc={MAX_VACATION_HC}
                aria-label={t('settings.vacation.carryOverOf', { year: y })}
                onCommit={(hc) => setCarryOver(y, hc)}
              />
            </label>
          ))}
        </div>
      </SettingsGroup>
      <SettingsGroup
        title={t('settings.vacation.corrections')}
        hint={t('settings.vacation.correctionsHint')}
      >
        <AdjustmentList kind="vacation" />
      </SettingsGroup>
    </SettingsSection>
  )
}
