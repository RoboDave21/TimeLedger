/**
 * Preview of the old workbook: file and year, a compact summary to check at a
 * glance (with the few choices the owner makes once), what could not be read
 * (shared problem list: cell, why, what happens) and one Import button. Planned on the current data (@shared/importers).
 */
import { useMemo } from 'react'
import { legacyProblems, planLegacyImport, type LegacyImportOptions } from '@shared/importers'
import type { LegacyImportResult } from '@shared/types'
import { isEmptyLegacyPlan, useAppStore } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { useImportCommands } from '../useImportCommands'
import { ExcelSummary } from './ExcelSummary'
import { ImportProblems } from '../parts/ImportProblems'
import styles from './Excel.module.css'

interface Props {
  result: LegacyImportResult
  options: LegacyImportOptions
}

export function ExcelPreview({ result, options }: Props) {
  const t = useT()
  const commands = useImportCommands()
  const data = useAppStore((s) => s.data)
  const plan = useMemo(() => {
    let n = 0
    // Preview ids only; the real ones are assigned when the import is applied.
    return planLegacyImport(data, result, options, { newId: () => `preview-${++n}`, createdAt: '' })
  }, [data, result, options])
  const problems = useMemo(() => legacyProblems(result), [result])
  const days = plan.entries.length
  const empty = isEmptyLegacyPlan(plan)

  return (
    <section className={styles.flow} aria-labelledby="excel-preview-title">
      <header className={styles.previewHeader}>
        <h2 id="excel-preview-title" className={styles.fileLine}>
          {t('importer.excel.fileLine', { file: result.fileName, year: result.year })}
        </h2>
        <Button variant="ghost" size="sm" onClick={() => void commands.pickExcel()}>
          {t('importer.excel.chooseOther')}
        </Button>
      </header>
      <ExcelSummary data={data} result={result} plan={plan} options={options} />
      <ImportProblems problems={problems} />
      <div className={styles.footer}>
        {empty && <span className={styles.footerNote}>{t('importer.excel.nothingToDo')}</span>}
        <Button
          variant="primary"
          disabled={empty}
          onClick={() => commands.applyExcel(result, options)}
        >
          {days === 0
            ? t('importer.excel.applyNoDays')
            : days === 1
              ? t('importer.excel.applyOne')
              : t('importer.excel.apply', { count: days })}
        </Button>
      </div>
    </section>
  )
}
