/**
 * SAP's flextime transfers of a period ("Umbuchung: GLZ-Saldo") and what
 * TimeLedger has for each: covered by the monthly payout (calm), a flextime
 * correction of the same date and amount, or nothing (then it can be taken
 * over as a correction). A covered transfer that is also a correction counts
 * twice and the correction can be deleted. Month ends where the payout
 * setting deducts but SAP booked nothing are listed too, with a fix that
 * cancels the payout for that month. Every fix is one undo step.
 */
import type { ReactNode } from 'react'
import { AlertTriangle, Check } from 'lucide-react'
import type { MissingPayout, PeriodCheck, TransferCheck } from '@shared/importers'
import { HoursValue } from '@renderer/common'
import { useFormat, useT } from '@renderer/i18n'
import { Button, Table, Td, Th, Tr } from '@renderer/ui'
import { useSapCommands } from '../useSapCommands'
import styles from './Sap.module.css'

function Calm({ children }: { children: ReactNode }) {
  return (
    <span className={styles.labelCell}>
      <Check size={14} aria-hidden />
      {children}
    </span>
  )
}

function TransferStatus({ check }: { check: TransferCheck }) {
  const t = useT()
  const commands = useSapCommands()
  const { transfer, byPayout, correctionId } = check
  if (byPayout && correctionId !== null) {
    return (
      <div className={styles.statusStack}>
        <span className={styles.labelCell}>
          <AlertTriangle size={14} aria-hidden className={styles.warnIcon} />
          {t('sapCheck.transfers.double')}
        </span>
        <div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => commands.removeCorrection(correctionId, transfer.from)}
          >
            {t('sapCheck.transfers.removeCorrection')}
          </Button>
        </div>
      </div>
    )
  }
  if (byPayout) return <Calm>{t('sapCheck.transfers.byPayout')}</Calm>
  if (correctionId !== null) return <Calm>{t('sapCheck.transfers.inApp')}</Calm>
  return (
    <Button size="sm" variant="secondary" onClick={() => commands.takeTransfer(transfer)}>
      {t('sapCheck.fix.takeTransfer')}
    </Button>
  )
}

function MissingPayoutRow({ missing }: { missing: MissingPayout }) {
  const t = useT()
  const fmt = useFormat()
  const commands = useSapCommands()
  const month = fmt.monthName(Number(missing.date.slice(5, 7)))
  return (
    <Tr>
      <Td className={`num ${styles.dayCol}`}>{fmt.dateShort(missing.date)}</Td>
      <Td>
        <div className={styles.statusStack}>
          <span>{t('sapCheck.transfers.missingPayout', { month })}</span>
          <span className={styles.noFix}>
            {t('sapCheck.transfers.missingPayoutHint', { hours: fmt.hours(missing.hc) })}
          </span>
        </div>
      </Td>
      <Td numeric className={styles.numCol}>
        <span className={styles.none}>–</span>
      </Td>
      <Td>
        {missing.cancelId !== null ? (
          <Calm>{t('sapCheck.transfers.cancelled')}</Calm>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => commands.cancelPayout(missing)}>
            {t('sapCheck.transfers.cancelPayout')}
          </Button>
        )}
      </Td>
    </Tr>
  )
}

export interface SapTransfersProps {
  transfers: PeriodCheck['transfers']
  missingPayouts: PeriodCheck['missingPayouts']
}

export function SapTransfers({ transfers, missingPayouts }: SapTransfersProps) {
  const t = useT()
  const fmt = useFormat()
  const rows = [
    ...transfers.map((check, i) => ({ date: check.transfer.from, key: `t${i}`, check })),
    ...missingPayouts.map((missing) => ({ date: missing.date, key: `m${missing.date}`, missing }))
  ].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  return (
    <section className={styles.block}>
      <h4 className={styles.blockTitle}>{t('sapCheck.transfers.title')}</h4>
      <Table density="compact" className={styles.table}>
        <thead>
          <tr>
            <Th className={styles.dayCol}>{t('sapCheck.transfers.date')}</Th>
            <Th>{t('sapCheck.transfers.text')}</Th>
            <Th numeric className={styles.numCol}>
              {t('sapCheck.transfers.hours')}
            </Th>
            <Th>{t('sapCheck.transfers.status')}</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) =>
            'missing' in row && row.missing ? (
              <MissingPayoutRow key={row.key} missing={row.missing} />
            ) : 'check' in row && row.check ? (
              <Tr key={row.key}>
                <Td className={`num ${styles.dayCol}`}>{fmt.dateShort(row.date)}</Td>
                <Td>{row.check.transfer.text}</Td>
                <Td numeric className={styles.numCol}>
                  <HoursValue hc={row.check.transfer.hc} showPlus dimZero={false} />
                </Td>
                <Td>
                  <TransferStatus check={row.check} />
                </Td>
              </Tr>
            ) : null
          )}
        </tbody>
      </Table>
    </section>
  )
}
