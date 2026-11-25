/**
 * "What else happens" below the year table: kinds of days, flextime,
 * vacation, skipped - one label and a main sentence each, details quieter
 * (the summary rows of the other import previews).
 */
import type { OtherSection } from '../logic/sapImportOther'
import { useT } from '@renderer/i18n'
import excel from '../excel/Excel.module.css'
import styles from './SapImport.module.css'

const LABEL = {
  kinds: 'sapImport.other.kinds',
  flextime: 'sapImport.other.flextime',
  vacation: 'sapImport.other.vacation',
  skipped: 'sapImport.other.skipped'
} as const

export function SapImportOther({ sections }: { sections: OtherSection[] }) {
  const t = useT()
  return (
    <section aria-labelledby="sap-import-other">
      <h3 id="sap-import-other" className="sr-only">
        {t('sapImport.other.title')}
      </h3>
      <dl className={excel.summary}>
        {sections.map((s) => (
          <div key={s.key} className={excel.row}>
            <dt className={excel.rowLabel}>{t(LABEL[s.key])}</dt>
            <dd className={excel.rowValue}>
              <span>{s.main}</span>
              {s.details.map((d, i) => (
                <span key={i} className={styles.subtle}>
                  {d}
                </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
