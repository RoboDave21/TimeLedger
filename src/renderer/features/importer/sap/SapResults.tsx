/**
 * Results of the SAP check: the source with "Check another statement", one
 * card per evaluation period, and the lines that could not be read (shared
 * problem list: where, why, what it means for the check). The
 * comparison runs on the current data, so a fix or an undo shows at once.
 */
import { useMemo } from 'react'
import { compareStatement, statementProblems, type DayDiff } from '@shared/importers'
import type { IsoDate, SapStatement } from '@shared/types'
import { useAppStore } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, EmptyState } from '@renderer/ui'
import { periodKey } from '../logic/sapModel'
import { useSapCommands } from '../useSapCommands'
import { SapPeriod } from './SapPeriod'
import { ImportProblems } from '../parts/ImportProblems'
import styles from './Sap.module.css'

/** Shared empty map so the prop keeps its identity. */
const NO_DAYS: Record<IsoDate, DayDiff[]> = {}

export interface SapResultsProps {
  fileName: string | null
  statement: SapStatement
  initial: Record<string, Record<IsoDate, DayDiff[]>>
  /** Days whose credit by hand SAP confirmed when the statement was loaded. */
  confirmed: readonly IsoDate[]
}

export function SapResults({ fileName, statement, initial, confirmed }: SapResultsProps) {
  const t = useT()
  const commands = useSapCommands()
  const data = useAppStore((s) => s.data)
  const today = useAppStore((s) => s.today)
  const checks = useMemo(() => compareStatement(data, statement, today), [data, statement, today])
  const count = statement.periods.length
  const problems = useMemo(
    () => statementProblems(fileName ?? '', statement.warnings),
    [fileName, statement.warnings]
  )

  return (
    <div className={styles.flow}>
      <div className={styles.bar}>
        <p className={styles.source}>
          {fileName ? t('sapCheck.sourceFile', { file: fileName }) : t('sapCheck.sourcePasted')}
          {count > 0 && (
            <span className={styles.sourceCount}>
              {count === 1 ? t('sapCheck.periodsOne') : t('sapCheck.periodsCount', { count })}
            </span>
          )}
        </p>
        <Button variant="secondary" onClick={commands.reset}>
          {t('sapCheck.chooseOther')}
        </Button>
      </div>
      {count === 0 ? (
        <EmptyState title={t('sapCheck.nothingTitle')} text={t('sapCheck.nothingText')} />
      ) : (
        checks.map((check) => (
          <SapPeriod
            key={periodKey(check)}
            check={check}
            initial={initial[periodKey(check)] ?? NO_DAYS}
            confirmed={confirmed.filter((d) => d >= check.from && d <= check.to).length}
          />
        ))
      )}
      <ImportProblems problems={problems} context="check" />
    </div>
  )
}
