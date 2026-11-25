/**
 * Check > Flextime and vacation: TimeLedger next to SAP's stored monthly
 * balances (`sapBalances.json`, written by Import > SAP time statements).
 * Without any stored balance a calm empty state points to the import;
 * otherwise a segmented control switches between flextime and vacation.
 * Doc: docs/features/flextime-vacation-history.md.
 */
import { Import } from 'lucide-react'
import { goTo } from '@renderer/app/navStore'
import { useAppStore } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, EmptyState, SegmentedControl } from '@renderer/ui'
import { setHistoryKind, useCheckUi, type HistoryKind } from '../state/checkUi'
import { FlexHistory } from './FlexHistory'
import { VacationHistory } from './VacationHistory'
import styles from './History.module.css'

const KINDS: HistoryKind[] = ['flextime', 'vacation']

export function HistoryFlow() {
  const t = useT()
  const kind = useCheckUi((s) => s.kind)
  const stored = useAppStore((s) => Object.keys(s.data.sapBalances).length > 0)

  if (!stored)
    return (
      <EmptyState
        icon={Import}
        title={t('balanceHistory.empty.title')}
        text={t('balanceHistory.empty.text')}
        action={
          <Button onClick={() => goTo('import', { section: 'sapStatements' })}>
            {t('balanceHistory.empty.action')}
          </Button>
        }
      />
    )

  const control = (
    <SegmentedControl
      aria-label={t('balanceHistory.kinds.label')}
      value={kind}
      onChange={setHistoryKind}
      options={KINDS.map((value) => ({ value, label: t(`balanceHistory.kinds.${value}`) }))}
    />
  )
  return (
    <div className={styles.flow}>
      {kind === 'flextime' ? (
        <FlexHistory control={control} />
      ) : (
        <VacationHistory control={control} />
      )}
    </div>
  )
}
