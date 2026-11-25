/**
 * One year of the preview table: the year row (strip, counts, what was
 * skipped, how the rules calculate), the list of days SAP calculated
 * differently ("show"), and - when opened - one row per month with the
 * flextime step at the month boundary in words.
 */
import { ChevronRight } from 'lucide-react'
import type { MonthPreview, YearPreview } from '@shared/importers'
import { sapReasonShort } from '@renderer/common/SapDifference/sapDiffText'
import { goTo } from '@renderer/app/navStore'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { absenceDayCount, missingMonthsOf } from '../logic/sapImportModel'
import {
  comparedText,
  missingMonthText,
  monthNameOf,
  monthStepText,
  rulesText,
  skippedCellText
} from '../logic/sapImportText'
import { toggleSapImportDiffs, toggleSapImportYear, useSapImportUi } from '../state/sapImportUi'
import { MonthStrip } from './MonthStrip'
import styles from './SapImport.module.css'

interface Props {
  year: YearPreview
  /** Every month of all years, in order (a missing month names the next one). */
  allMonths: MonthPreview[]
  entitlementHc: number
  /** The "Already in TimeLedger" column is shown (left out when no day is). */
  showExisting: boolean
}

const DASH = '–'
const count = (n: number): string => (n === 0 ? DASH : String(n))

/** "alle gleich" / "3 Tage anders [zeigen]" and "verglichen: ... [in Prüfen ansehen]". */
function RulesCell({ counts, year }: { counts: YearPreview | MonthPreview; year?: string }) {
  const t = useT()
  const lang = useLanguage()
  const open = useSapImportUi((s) => (year ? s.diffYears.includes(year) : false))
  const rules = rulesText(lang, counts)
  const compared = comparedText(lang, counts)
  const single = !year && counts.ruleDiffDays === 1 ? (counts as MonthPreview).ruleDiffs[0] : null
  if (!rules && !compared) return <>{DASH}</>
  return (
    <>
      {rules && (
        <span>
          {rules}
          {single && (
            <span className={styles.subtle}>
              {' · '}
              {sapReasonShort(lang, single.reason, single.sapHc - single.rulesHc)}
            </span>
          )}
          {year && counts.ruleDiffDays > 0 && (
            <>
              {' '}
              <button
                type="button"
                className={styles.link}
                aria-expanded={open}
                onClick={() => toggleSapImportDiffs(year)}
              >
                {open ? t('sapImport.rules.hide') : t('sapImport.rules.show')}
              </button>
            </>
          )}
        </span>
      )}
      {rules && compared && <br />}
      {compared && (
        <span className={styles.muted}>
          {compared}
          {counts.existingDiffer > 0 && (
            <>
              {' '}
              <button type="button" className={styles.link} onClick={() => goTo('check')}>
                {t('sapImport.rules.inCheck')}
              </button>
            </>
          )}
        </span>
      )}
    </>
  )
}

interface MonthProps {
  m: MonthPreview
  next?: MonthPreview
  entitlementHc: number
  showExisting: boolean
}

function MonthRow({ m, next, entitlementHc, showExisting }: MonthProps) {
  const t = useT()
  const lang = useLanguage()
  const name = monthNameOf(lang, m.month)
  if (m.state === 'missing')
    return (
      <tr className={styles.monthRow}>
        <td className={styles.monthName}>{name}</td>
        <td colSpan={showExisting ? 6 : 5} className={styles.missingText}>
          {missingMonthText(lang, m, next)}
        </td>
      </tr>
    )
  const step = monthStepText(lang, m, entitlementHc)
  return (
    <tr className={styles.monthRow}>
      <td className={styles.monthName}>{name}</td>
      <td className={styles.muted}>
        {step || DASH}
        {m.duplicate && <div className={styles.subtle}>{t('sapImport.month.duplicate')}</div>}
      </td>
      <td className={styles.num}>{count(m.timesDays)}</td>
      <td className={styles.num}>{count(absenceDayCount(m))}</td>
      {showExisting && <td className={styles.num}>{count(m.existingDays)}</td>}
      <td>{skippedCellText(lang, m, [])}</td>
      <td>
        <RulesCell counts={m} />
      </td>
    </tr>
  )
}

export function SapImportYear({ year, allMonths, entitlementHc, showExisting }: Props) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const open = useSapImportUi((s) => s.openYears.includes(year.year))
  const diffsOpen = useSapImportUi((s) => s.diffYears.includes(year.year))
  const diffs = year.months.flatMap((m) => m.ruleDiffs)
  const nextOf = (m: MonthPreview) => allMonths[allMonths.indexOf(m) + 1]

  return (
    <>
      <tr>
        <td className={styles.yearCell}>
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={open}
            aria-label={t(open ? 'sapImport.collapse' : 'sapImport.expand', { year: year.year })}
            onClick={() => toggleSapImportYear(year.year)}
          >
            <ChevronRight className={cx(styles.chevron, open && styles.chevronOpen)} aria-hidden />
            {year.year}
          </button>
        </td>
        <td>
          <MonthStrip year={year} />
        </td>
        <td className={styles.num}>{count(year.timesDays)}</td>
        <td className={styles.num}>{count(absenceDayCount(year))}</td>
        {showExisting && <td className={styles.num}>{count(year.existingDays)}</td>}
        <td>{skippedCellText(lang, year, missingMonthsOf(year))}</td>
        <td>
          <RulesCell counts={year} year={year.year} />
        </td>
      </tr>
      {diffsOpen && diffs.length > 0 && (
        <tr className={styles.monthRow}>
          <td />
          <td colSpan={showExisting ? 6 : 5}>
            <ul
              className={styles.diffList}
              aria-label={t('sapImport.rules.listLabel', { year: year.year })}
            >
              {diffs.map((d) => (
                <li key={d.date}>
                  <span className={styles.diffDay}>{fmt.dateShort(d.date)}</span>
                  {sapReasonShort(lang, d.reason, d.sapHc - d.rulesHc)}
                  {' · '}
                  <span className="num">
                    {fmt.signedHours(d.sapHc - d.rulesHc, { unit: true })}
                  </span>
                  {!d.taken && (
                    <span className={styles.subtle}> · {t('sapImport.rules.notTaken')}</span>
                  )}
                </li>
              ))}
            </ul>
          </td>
        </tr>
      )}
      {open &&
        year.months.map((m) => (
          <MonthRow
            key={m.month}
            m={m}
            next={nextOf(m)}
            entitlementHc={entitlementHc}
            showExisting={showExisting}
          />
        ))}
    </>
  )
}
