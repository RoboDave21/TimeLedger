/**
 * Core-time violations SAP lists ("0KZV Kernzeitverletzung") and whether
 * TimeLedger shows its quiet core-time hint on that day. Information only.
 */
import type { PeriodCheck } from '@shared/importers'
import { HoursValue } from '@renderer/common'
import { useFormat, useT } from '@renderer/i18n'
import { Button, Table, Td, Th, Tooltip, Tr } from '@renderer/ui'
import { useSapCommands } from '../useSapCommands'
import styles from './Sap.module.css'

export function SapCoreTime({ violations }: { violations: PeriodCheck['coreViolations'] }) {
  const t = useT()
  const fmt = useFormat()
  const commands = useSapCommands()
  return (
    <section className={styles.block}>
      <h4 className={styles.blockTitle}>{t('sapCheck.coreTime.title')}</h4>
      <Table density="compact" className={styles.table}>
        <thead>
          <tr>
            <Th className={styles.dayCol}>{t('sapCheck.coreTime.date')}</Th>
            <Th numeric className={styles.numCol}>
              {t('sapCheck.coreTime.hours')}
            </Th>
            <Th>{t('sapCheck.coreTime.app')}</Th>
          </tr>
        </thead>
        <tbody>
          {violations.map((v) => (
            <Tr key={v.date}>
              <Td className={styles.dayCol}>
                <Tooltip content={t('sapCheck.openDay', { day: fmt.dateLong(v.date) })}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={styles.dayLink}
                    onClick={() => commands.openDay(v.date)}
                  >
                    {fmt.dateShort(v.date)}
                  </Button>
                </Tooltip>
              </Td>
              <Td numeric className={styles.numCol}>
                <HoursValue hc={v.hc} dimZero={false} />
              </Td>
              <Td>
                {v.appHint
                  ? t('sapCheck.coreTime.hint', { hours: fmt.hours(v.appGapHc) })
                  : t('sapCheck.coreTime.noHint')}
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </section>
  )
}
