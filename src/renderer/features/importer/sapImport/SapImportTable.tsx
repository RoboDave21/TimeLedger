/**
 * The year table of the preview: one row per year with its 12-month strip,
 * a total row, and the legend of the strip's forms below. Read-only, so the
 * cells carry the read-only tint.
 */
import type { SapImportPreview } from '@shared/importers'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { absenceDayCount, agreementPercent, stripKindsUsed } from '../logic/sapImportModel'
import { comparedText, skippedTotalText } from '../logic/sapImportText'
import { StripCell } from './MonthStrip'
import { SapImportYear } from './SapImportYear'
import styles from './SapImport.module.css'

const DASH = '–'
const count = (n: number): string => (n === 0 ? DASH : String(n))

export function SapImportTable({ preview }: { preview: SapImportPreview }) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const totals = preview.totals
  const allMonths = preview.years.flatMap((y) => y.months)
  const percent = agreementPercent(totals)
  const n = totals.ruleDiffDays
  // A column of dashes says nothing: left out when no day is already in TimeLedger.
  const showExisting = totals.existingDays > 0
  const rulesTotal =
    percent === null
      ? comparedText(lang, totals) || DASH
      : [
          t('sapImport.rules.totalAgree', { percent: fmt.percent(percent) }),
          ...(n > 0
            ? [n === 1 ? t('sapImport.rules.differOne') : t('sapImport.rules.differ', { count: n })]
            : [])
        ].join(' · ')

  return (
    <>
      <div className={styles.card}>
        <div className={styles.scroll}>
          <table className={styles.table} aria-label={t('sapImport.tableLabel')}>
            <thead>
              <tr>
                <th scope="col">{t('sapImport.columns.year')}</th>
                <th scope="col">{t('sapImport.columns.months')}</th>
                <th scope="col" className={styles.num}>
                  {t('sapImport.columns.times')}
                </th>
                <th scope="col" className={styles.num}>
                  {t('sapImport.columns.absent')}
                </th>
                {showExisting && (
                  <th scope="col" className={styles.num}>
                    {t('sapImport.columns.existing')}
                  </th>
                )}
                <th scope="col" className={styles.textCol}>
                  {t('sapImport.columns.skipped')}
                </th>
                <th scope="col" className={styles.textCol}>
                  {t('sapImport.columns.rules')}
                </th>
              </tr>
            </thead>
            <tbody>
              {preview.years.map((y) => (
                <SapImportYear
                  key={y.year}
                  year={y}
                  allMonths={allMonths}
                  entitlementHc={preview.vacation.entitlementHc}
                  showExisting={showExisting}
                />
              ))}
              <tr className={styles.totalRow}>
                <td colSpan={2}>{t('sapImport.total')}</td>
                <td className={styles.num}>{count(totals.timesDays)}</td>
                <td className={styles.num}>{count(absenceDayCount(totals))}</td>
                {showExisting && <td className={styles.num}>{count(totals.existingDays)}</td>}
                <td>{skippedTotalText(lang, totals, preview.missingMonths.length)}</td>
                <td>{rulesTotal}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <ul className={styles.legend} aria-label={t('sapImport.strip.legend')}>
        {stripKindsUsed(preview).map((kind) => (
          <li key={kind} className={styles.legendItem}>
            <StripCell kind={kind} />
            {t(`sapImport.strip.${kind}`)}
          </li>
        ))}
      </ul>
    </>
  )
}
