/**
 * Balances of a period, TimeLedger next to SAP: flextime before the period
 * and at its end, remaining vacation at the end (with how TimeLedger's value
 * is made up in a tooltip), and the difference (SAP - TimeLedger).
 */
import { Info } from 'lucide-react'
import type { BalancePair, PeriodCheck } from '@shared/importers'
import { HoursValue } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { Table, Td, Th, Tooltip, Tr } from '@renderer/ui'
import styles from './Sap.module.css'

type BalanceKey = keyof PeriodCheck['balances']
const ORDER: BalanceKey[] = ['flexStart', 'flexEnd', 'vacation']

function Value({ hc, missing }: { hc: number | null; missing: string }) {
  return hc === null ? (
    <span className={styles.none}>{missing}</span>
  ) : (
    <HoursValue hc={hc} dimZero={false} />
  )
}

function BalanceRow({ name, pair }: { name: BalanceKey; pair: BalancePair }) {
  const t = useT()
  const label = t(`sapCheck.balances.${name}`)
  const gap = pair.appHc !== null && pair.sapHc !== null ? pair.sapHc - pair.appHc : null
  return (
    <Tr>
      <Td>
        {name === 'vacation' ? (
          <span className={styles.labelCell}>
            {label}
            <Tooltip content={t('sapCheck.balances.vacationTip')}>
              <span
                tabIndex={0}
                className={styles.badgeTrigger}
                aria-label={t('sapCheck.balances.vacationTip')}
              >
                <Info size={13} aria-hidden className={styles.infoIcon} />
              </span>
            </Tooltip>
          </span>
        ) : (
          label
        )}
      </Td>
      <Td numeric className={styles.numCol}>
        <Value hc={pair.appHc} missing={t('sapCheck.balances.notTracked')} />
      </Td>
      <Td numeric className={styles.numCol}>
        <Value hc={pair.sapHc} missing={t('sapCheck.balances.notInFile')} />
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

export function SapBalances({ balances }: { balances: PeriodCheck['balances'] }) {
  const t = useT()
  return (
    <section className={styles.block}>
      <h4 className={styles.blockTitle}>{t('sapCheck.balances.title')}</h4>
      <Table density="compact" className={styles.table}>
        <thead>
          <tr>
            <Th>{t('sapCheck.balances.label')}</Th>
            <Th numeric className={styles.numCol}>
              {t('sapCheck.columns.app')}
            </Th>
            <Th numeric className={styles.numCol}>
              {t('sapCheck.columns.sap')}
            </Th>
            <Th numeric className={styles.numCol}>
              {t('sapCheck.columns.difference')}
            </Th>
          </tr>
        </thead>
        <tbody>
          {ORDER.map((name) => (
            <BalanceRow key={name} name={name} pair={balances[name]} />
          ))}
        </tbody>
      </Table>
    </section>
  )
}
