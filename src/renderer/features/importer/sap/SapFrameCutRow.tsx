/**
 * The last row of the balances table: time cut off by the frame time
 * ("Uncredited time") over the checked days, TimeLedger next to SAP (from
 * "Ist.o.pRZ") and the difference. Information only - no fix; a differing
 * day already says how much each side cuts.
 */
import { Info } from 'lucide-react'
import type { BalancePair } from '@shared/importers'
import { HoursValue } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { Td, Tooltip, Tr } from '@renderer/ui'
import styles from './Sap.module.css'

/** Shown only when one side cut something. */
export function showFrameCut(pair: BalancePair): boolean {
  return (pair.appHc ?? 0) > 0 || (pair.sapHc ?? 0) > 0
}

export function SapFrameCutRow({ pair }: { pair: BalancePair }) {
  const t = useT()
  const tip = t('sapCheck.balances.frameCutTip')
  const gap = pair.appHc !== null && pair.sapHc !== null ? pair.sapHc - pair.appHc : null
  return (
    <Tr>
      <Td>
        <span className={styles.labelCell}>
          {t('sapCheck.balances.frameCut')}
          <Tooltip content={tip}>
            <span tabIndex={0} className={styles.badgeTrigger} aria-label={tip}>
              <Info size={13} aria-hidden className={styles.infoIcon} />
            </span>
          </Tooltip>
        </span>
      </Td>
      <Td numeric className={styles.numCol}>
        {pair.appHc === null ? (
          <span className={styles.none}>–</span>
        ) : (
          <HoursValue hc={pair.appHc} dimZero={false} />
        )}
      </Td>
      <Td numeric className={styles.numCol}>
        {pair.sapHc === null ? (
          <span className={styles.none}>{t('sapCheck.balances.notInFile')}</span>
        ) : (
          <HoursValue hc={pair.sapHc} dimZero={false} />
        )}
      </Td>
      <Td numeric className={styles.numCol}>
        {gap === null ? (
          <span className={styles.none}>–</span>
        ) : pair.differs ? (
          <HoursValue hc={gap} showPlus toneBySign />
        ) : (
          <span className={styles.none}>{t('sapCheck.balances.agrees')}</span>
        )}
      </Td>
    </Tr>
  )
}
