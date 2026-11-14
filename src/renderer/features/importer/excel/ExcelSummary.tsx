/**
 * The compact summary of the workbook import: one line per topic (period,
 * projects, days, figures, holidays, profile, flextime start) with the choices
 * right where they matter.
 */
import type { LegacyImportOptions, LegacyImportPlan } from '@shared/importers'
import type { AppData, LegacyImportResult } from '@shared/types'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Checkbox, SegmentedControl } from '@renderer/ui'
import { profileFieldNames } from '../logic/excelSummary'
import { setExcelOptions } from '../state/importUi'
import { ExcelProjects } from './ExcelProjects'
import { SummaryRow } from './SummaryRow'
import styles from './Excel.module.css'

interface Props {
  data: AppData
  result: LegacyImportResult
  plan: LegacyImportPlan
  options: LegacyImportOptions
}

export function ExcelSummary({ data, result, plan, options }: Props) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const { firstDate: first, lastDate: last } = plan
  const holidayDates = plan.holidays.map((h) => `${fmt.dayAndMonth(h.date)} ${h.name}`).join(', ')
  const profileKeys = Object.keys(plan.profile) as (keyof typeof plan.profile)[]
  const start = result.flextimeStartBalanceHc
  const current = data.settings.flextime

  return (
    <dl className={styles.summary}>
      {first && last && (
        <SummaryRow label={t('importer.excel.rows.period')}>
          {first === last
            ? fmt.dayMonthYear(first)
            : `${fmt.dayMonthYear(first)} - ${fmt.dayMonthYear(last)}`}
        </SummaryRow>
      )}
      <ExcelProjects data={data} result={result} plan={plan} />
      <SummaryRow
        label={t('importer.excel.rows.days')}
        extra={
          plan.existingDays > 0 && (
            <SegmentedControl
              size="sm"
              aria-label={t('importer.excel.existingDaysLabel')}
              value={options.replaceExistingDays ? 'replace' : 'keep'}
              onChange={(v) => setExcelOptions({ replaceExistingDays: v === 'replace' })}
              options={[
                { value: 'keep', label: t('importer.excel.keepDays') },
                { value: 'replace', label: t('importer.excel.replaceDays') }
              ]}
            />
          )
        }
      >
        {t('importer.excel.daysValue', { new: plan.newDays, existing: plan.existingDays })}
      </SummaryRow>
      <SummaryRow label={t('importer.excel.rows.hours')}>
        {t('importer.excel.hoursValue', {
          hours: fmt.hours(plan.projectHc, { trimZeros: true }),
          vacation: plan.vacationDays,
          flextime: plan.flextimeDays
        })}
      </SummaryRow>
      <SummaryRow label={t('importer.excel.rows.holidays')} detail={holidayDates || undefined}>
        {plan.holidays.length > 0
          ? t('importer.excel.holidaysValue', { count: plan.holidays.length })
          : t('importer.excel.holidaysNone')}
      </SummaryRow>
      <SummaryRow
        label={t('importer.excel.rows.profile')}
        extra={
          plan.profileConflicts.length > 0 && (
            <Checkbox
              checked={options.replaceProfile}
              onChange={(on) => setExcelOptions({ replaceProfile: on })}
              label={t('importer.excel.replaceProfile', {
                fields: profileFieldNames(lang, plan.profileConflicts)
              })}
            />
          )
        }
      >
        {profileKeys.length > 0
          ? t('importer.excel.profileFills', { fields: profileFieldNames(lang, profileKeys) })
          : t('importer.excel.profileNothing')}
      </SummaryRow>
      <SummaryRow
        label={t('importer.excel.rows.flextime')}
        detail={t('importer.excel.flextimeCurrent', {
          hours: fmt.signedHours(current.startBalanceHc, { trimZeros: true }),
          date: fmt.dayMonthYear(current.startDate)
        })}
      >
        {start === undefined ? (
          t('importer.excel.flextimeNone')
        ) : (
          <Checkbox
            checked={options.applyFlextimeStart}
            onChange={(on) => setExcelOptions({ applyFlextimeStart: on })}
            label={t('importer.excel.flextimeSet', {
              hours: fmt.signedHours(start, { trimZeros: true }),
              date: fmt.dayMonthYear(result.flextimeStartDate ?? `${result.year}-01-01`)
            })}
          />
        )}
      </SummaryRow>
    </dl>
  )
}
