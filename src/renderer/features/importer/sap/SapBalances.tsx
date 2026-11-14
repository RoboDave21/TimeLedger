/**
 * Balances of a period, TimeLedger next to SAP: flextime before the period
 * and at its end, remaining vacation at the end (with how TimeLedger's value
 * is made up in a tooltip), and the difference (SAP - TimeLedger). When the
 * balance before the period differs (or TimeLedger keeps none yet), "Take as
 * start value" starts the flextime balance at the period start with SAP's
 * value - after a confirm, one undo step.
 */
import { Info } from 'lucide-react'
import type { BalancePair, PeriodCheck } from '@shared/importers'
import type { IsoDate } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { Button, Table, Td, Th, Tooltip, Tr } from '@renderer/ui'
import { useSapCommands } from '../useSapCommands'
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

interface BalanceRowProps {
  name: BalanceKey
  pair: BalancePair
  periodFrom: IsoDate
}

function BalanceRow({ name, pair, periodFrom }: BalanceRowProps) {
  const t = useT()
  const commands = useSapCommands()
  const sapStart = name === 'flexStart' ? pair.sapHc : null
  const offerStart = sapStart !== null && (pair.differs || pair.appHc === null)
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
        ) : offerStart ? (
          <div className={styles.statusStack}>
            <span>{label}</span>
            <Tooltip content={t('sapCheck.balances.takeStartTip')}>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void commands.takeStartValue(periodFrom, sapStart)}
              >
                {t('sapCheck.balances.takeStart')}
              </Button>
            </Tooltip>
          </div>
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

export interface SapBalancesProps {
  balances: PeriodCheck['balances']
  /** First day of the period: the start date "Take as start value" sets. */
  periodFrom: IsoDate
}

export function SapBalances({ balances, periodFrom }: SapBalancesProps) {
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
            <BalanceRow key={name} name={name} pair={balances[name]} periodFrom={periodFrom} />
          ))}
        </tbody>
      </Table>
    </section>
  )
}
