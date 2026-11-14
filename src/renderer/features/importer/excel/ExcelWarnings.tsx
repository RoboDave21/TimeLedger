/**
 * What could not be read cleanly, in the UI language. Shows the first few;
 * the rest on request, so a long list does not flood the screen.
 */
import { useState } from 'react'
import type { LegacyImportWarning } from '@shared/types'
import { useLanguage, useT } from '@renderer/i18n'
import { Banner, Button } from '@renderer/ui'
import { warningText } from '../logic/excelSummary'
import styles from './Excel.module.css'

const FIRST = 5

export function ExcelWarnings({ warnings }: { warnings: LegacyImportWarning[] }) {
  const t = useT()
  const lang = useLanguage()
  const [all, setAll] = useState(false)
  const shown = all ? warnings : warnings.slice(0, FIRST)
  return (
    <Banner tone="warning" title={t('importer.excel.warningsTitle')}>
      <ul className={styles.warningList}>
        {shown.map((w, i) => (
          <li key={i}>{warningText(lang, w)}</li>
        ))}
      </ul>
      {!all && warnings.length > FIRST && (
        <Button variant="ghost" size="sm" onClick={() => setAll(true)}>
          {t('importer.excel.warningsMore', { count: warnings.length })}
        </Button>
      )}
    </Banner>
  )
}
