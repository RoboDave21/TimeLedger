/**
 * After the take-over: how many days, that Ctrl+Z undoes everything in one
 * step, and the way on - the first imported month in the Timesheet, Check,
 * or more files. Shown while the take-over is in effect (SapImportFlow).
 */
import { CircleCheck } from 'lucide-react'
import { goTo } from '@renderer/app/navStore'
import type { SapStatementsImported } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { useSapImportCommands } from '../useSapImportCommands'
import styles from './SapImport.module.css'

export function SapImportDone({ done }: { done: SapStatementsImported }) {
  const t = useT()
  const fmt = useFormat()
  const commands = useSapImportCommands()
  const first = done.firstDate
  const title =
    done.days === 0
      ? t('sapImport.done.titleOther')
      : done.days === 1
        ? t('sapImport.done.titleOne')
        : t('sapImport.done.title', { count: done.days })

  return (
    <section className={styles.done} aria-labelledby="sap-import-done">
      <h2 id="sap-import-done" className={styles.doneTitle}>
        <CircleCheck className={styles.doneIcon} aria-hidden />
        {title}
      </h2>
      <p className={styles.quiet}>{t('sapImport.done.text')}</p>
      <div className={styles.actions}>
        {first && (
          <Button variant="secondary" onClick={() => goTo('timesheet', { date: first })}>
            {t('sapImport.done.openTimesheet', {
              month: fmt.monthYear(Number(first.slice(0, 4)), Number(first.slice(5, 7)))
            })}
          </Button>
        )}
        <Button variant="secondary" onClick={() => goTo('check', { section: 'history' })}>
          {t('sapImport.done.openCheck')}
        </Button>
        <Button variant="ghost" onClick={commands.restart}>
          {t('sapImport.done.again')}
        </Button>
      </div>
    </section>
  )
}
