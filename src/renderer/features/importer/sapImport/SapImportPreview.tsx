/**
 * Preview of the read statements: "112 time statements · Oct 2017 – Oct 2026"
 * with "Add files" and "Choose other files", one lead sentence, the files
 * (each can be removed), the year table (months on click), "What else
 * happens", what could not be read or is not taken over (per file), and one
 * button that takes everything over.
 * Planned on the current data, exactly like the take-over does
 * (@shared/importers planSapImport). Nothing to take over: said calmly, no button.
 */
import { useMemo } from 'react'
import { planSapImport, sapImportProblems } from '@shared/importers'
import type { SapStatementFile } from '@shared/types'
import { useAppStore } from '@renderer/data'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { agreementPercent, importChangesSomething, unknownLabels } from '../logic/sapImportModel'
import { otherSections } from '../logic/sapImportOther'
import { ImportFiles } from '../parts/ImportFiles'
import { ImportProblems } from '../parts/ImportProblems'
import { removeSapImportFile, useSapImportUi } from '../state/sapImportUi'
import { useSapImportCommands } from '../useSapImportCommands'
import { SapImportOther } from './SapImportOther'
import { SapImportTable } from './SapImportTable'
import { SapImportYearStart } from './SapImportYearStart'
import excel from '../excel/Excel.module.css'
import styles from './SapImport.module.css'

interface Props {
  files: SapStatementFile[]
  unreadable: string[]
  /** Files beyond the limit of one import (only in the problem list). */
  tooMany: string[]
}

export function SapImportPreview({ files, unreadable, tooMany }: Props) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const commands = useSapImportCommands()
  const data = useAppStore((s) => s.data)
  const today = useAppStore((s) => s.today)
  const yearStart = useSapImportUi((s) => s.vacationYearStart)
  const plan = useMemo(
    () => planSapImport(data, files, today, yearStart ? { vacationYearStart: yearStart } : {}),
    [data, files, today, yearStart]
  )
  const changes = useMemo(() => importChangesSomething(data, plan), [data, plan])
  const p = plan.preview
  const sections = useMemo(
    () => otherSections(lang, p, unknownLabels(plan), unreadable),
    [lang, p, plan, unreadable]
  )

  const problems = useMemo(
    () => sapImportProblems(files, unreadable, plan, tooMany),
    [files, unreadable, plan, tooMany]
  )
  const monthText = (m: string | null) =>
    m ? `${fmt.monthShort(Number(m.slice(5, 7)))} ${m.slice(0, 4)}` : ''
  const problemCount = (name: string) => problems.filter((x) => x.file === name).length
  const fileRows = [
    ...files.map((f, i) => {
      const periods = f.statement.periods
      const first = monthText(periods[0]?.from.slice(0, 7) ?? null)
      const last = monthText(periods[periods.length - 1]?.to.slice(0, 7) ?? null)
      return {
        key: `f${i}`,
        name: f.fileName,
        detail: first === last ? first : fmt.range(first, last),
        problems: problemCount(f.fileName)
      }
    }),
    ...unreadable.map((name, i) => ({ key: `u${i}`, name, problems: problemCount(name) }))
  ]
  const range = fmt.range(monthText(p.firstMonth), monthText(p.lastMonth))
  const days = p.daysToWrite
  const existing = p.totals.existingDays
  const percent = agreementPercent(p.totals)
  const lead =
    days === 0
      ? [changes ? t('sapImport.lead.onlyOther') : t('sapImport.lead.nothing')]
      : [
          days === 1 ? t('sapImport.lead.fillOne') : t('sapImport.lead.fill', { count: days }),
          ...(existing === 0
            ? []
            : [
                existing === 1
                  ? t('sapImport.lead.existingOne')
                  : t('sapImport.lead.existing', { count: existing })
              ]),
          ...(percent === null
            ? []
            : [t('sapImport.lead.agree', { percent: fmt.percent(percent) })])
        ]

  return (
    <section className={excel.flow} aria-labelledby="sap-import-head">
      <header className={styles.head}>
        <h2 id="sap-import-head" className={styles.headTitle}>
          {p.fileCount === 1
            ? t('sapImport.headOne', { range })
            : t('sapImport.head', { count: p.fileCount, range })}
        </h2>
        <Button variant="ghost" size="sm" onClick={() => void commands.addFiles()}>
          {t('importProblems.files.add')}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => void commands.pickFiles()}>
          {t('sapImport.chooseOther')}
        </Button>
      </header>
      <p className={styles.lead}>{lead.join(' ')}</p>
      <ImportFiles files={fileRows} onRemove={removeSapImportFile} />
      <SapImportTable preview={p} />
      <SapImportYearStart vacation={plan.vacation} />
      <SapImportOther sections={sections} />
      <ImportProblems problems={problems} files={[...fileRows.map((r) => r.name), ...tooMany]} />
      {changes && (
        <div className={styles.footer}>
          <p className={styles.footerNote}>{t('sapImport.footer')}</p>
          <Button variant="primary" onClick={commands.apply}>
            {days === 0
              ? t('sapImport.applyOther')
              : days === 1
                ? t('sapImport.applyOne')
                : t('sapImport.apply', { count: days })}
          </Button>
        </div>
      )}
    </section>
  )
}
