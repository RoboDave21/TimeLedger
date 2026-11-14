/**
 * Settings > Vacation: the current vacation year's account (entitlement,
 * carry-over, taken, planned, remaining), the yearly entitlement (also in
 * days), the day the vacation year starts, carry-over per vacation year and HR
 * corrections.
 */
import { useId, useMemo } from 'react'
import { MAX_VACATION_HC } from '@shared/rules'
import { HoursValue, useVacationYearLabel } from '@renderer/common'
import {
  updateVacationSettings,
  useAppStore,
  useSettings,
  useVacationSummary
} from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { HoursInput, StatTile } from '@renderer/ui'
import { AdjustmentList } from '../parts/AdjustmentList'
import { SettingsGroup, SettingsSection } from '../parts/SettingsSection'
import { daysTenths, vacationYears } from '../logic/vacationYears'
import { YearStartField } from './vacation/YearStartField'
import blocks from '../parts/blocks.module.css'
import styles from '../parts/settings.module.css'

/** Tile values: hours with their unit, formatted like the top-bar Vacation chip. */
const hours = (hc: number) => <HoursValue hc={hc} unit dimZero={false} />

export function VacationSection() {
  const t = useT()
  const fmt = useFormat()
  const settings = useSettings()
  const data = useAppStore((s) => s.data)
  const summary = useVacationSummary()
  const yearLabel = useVacationYearLabel()
  const year = summary.startYear
  const { vacation, targetHcByWeekday } = settings
  const { days, adjustments } = data
  const years = useMemo(() => vacationYears(data, year), [days, adjustments, settings, year])
  const dayHc = targetHcByWeekday[0]
  const entitlementId = useId()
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
        <span className={styles.label}>
          {t('settings.vacation.summary', { year: yearLabel(year) })}
        </span>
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
              value={<HoursValue hc={summary.adjustmentHc} showPlus unit dimZero={false} />}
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
            value={hours(summary.remainingHc)}
          />
        </div>
      </div>
      <div className={styles.stack}>
        {/* Not a Field: the "= 22.6 days" text sits next to the input, so the label is wired by hand. */}
        <label htmlFor={entitlementId} className={styles.label}>
          {t('settings.vacation.entitlement')}
        </label>
        <span className={styles.inlineRow}>
          <HoursInput
            explainRefusal
            id={entitlementId}
            aria-describedby={`${entitlementId}-hint`}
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
        <span id={`${entitlementId}-hint`} className={styles.subtle}>
          {t('settings.vacation.entitlementHint')}
        </span>
      </div>
      <YearStartField />
      <SettingsGroup
        title={t('settings.vacation.carryOver')}
        hint={t('settings.vacation.carryOverHint')}
      >
        <div className={blocks.yearRows}>
          {years.map((y) => (
            <label key={y} className={blocks.yearRow}>
              <span className={blocks.yearLabel}>{yearLabel(y)}</span>
              <HoursInput
                explainRefusal
                size="sm"
                className={styles.hoursField}
                value={vacation.carryOverHcByYear[String(y)] ?? 0}
                trimZeros
                allowNegative
                maxHc={MAX_VACATION_HC}
                aria-label={t('settings.vacation.carryOverOf', { year: yearLabel(y) })}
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
