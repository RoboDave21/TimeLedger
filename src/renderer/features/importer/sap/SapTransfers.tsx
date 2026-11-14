/**
 * SAP's flextime transfers of a period ("Umbuchung: GLZ-Saldo") and whether
 * TimeLedger has a flextime correction of the same date and amount; a
 * missing one can be taken over with one click (one undo step).
 */
import { Check } from 'lucide-react'
import type { PeriodCheck } from '@shared/importers'
import { HoursValue } from '@renderer/common'
import { useFormat, useT } from '@renderer/i18n'
import { Button, Table, Td, Th, Tr } from '@renderer/ui'
import { useSapCommands } from '../useSapCommands'
import styles from './Sap.module.css'

export function SapTransfers({ transfers }: { transfers: PeriodCheck['transfers'] }) {
  const t = useT()
  const fmt = useFormat()
  const commands = useSapCommands()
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
          {transfers.map(({ transfer, inApp }, i) => (
            <Tr key={`${transfer.from}-${i}`}>
              <Td className={`num ${styles.dayCol}`}>{fmt.dateShort(transfer.from)}</Td>
              <Td>{transfer.text}</Td>
              <Td numeric className={styles.numCol}>
                <HoursValue hc={transfer.hc} showPlus dimZero={false} />
              </Td>
              <Td>
                {inApp ? (
                  <span className={styles.labelCell}>
                    <Check size={14} aria-hidden />
                    {t('sapCheck.transfers.inApp')}
                  </span>
                ) : (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => commands.takeTransfer(transfer)}
                  >
                    {t('sapCheck.fix.takeTransfer')}
                  </Button>
                )}
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </section>
  )
}
