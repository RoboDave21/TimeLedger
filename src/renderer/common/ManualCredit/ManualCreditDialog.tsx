/**
 * The days of a period with time credited by hand ("Credited by you"): one
 * sentence what it is, one row per day (date = open the day, what was
 * credited in short words, the hours it adds, "take back"), the total.
 * Opened by ManualCreditLink (Timesheet month panel).
 */
import type { ManualCreditSummary } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { removeManualCredit, undo, useSettings } from '@renderer/data'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Button, Modal, Table, Td, Th, toast, Tr } from '@renderer/ui'
import { HoursValue } from '../HoursValue/HoursValue'
import { dayText } from '../UncreditedTime/uncreditedText'
import { creditWhatText } from './manualCreditText'
import sap from '../SapDifference/SapDifference.module.css'
import styles from './ManualCredit.module.css'

export interface ManualCreditDialogProps {
  open: boolean
  onClose: () => void
  summary: ManualCreditSummary
  /** The period in words ("October 2026"), for the title. */
  periodLabel: string
  onOpenDay: (date: IsoDate) => void
}

export function ManualCreditDialog(p: ManualCreditDialogProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const rules = useSettings().timeRules

  const open = (date: IsoDate): void => {
    p.onClose()
    p.onOpenDay(date)
  }
  const takeBack = (date: IsoDate): void => {
    if (!removeManualCredit(date)) return
    toast.success(t('manualCredit.done.takenBack', { day: fmt.dateShort(date) }), {
      action: { label: t('importer.undo'), onClick: () => void undo() }
    })
  }

  return (
    <Modal
      open={p.open}
      onClose={p.onClose}
      size="lg"
      title={`${t('manualCredit.term')} · ${p.periodLabel}`}
      description={t('manualCredit.dialogExplain')}
      footer={
        <Button variant="primary" onClick={p.onClose} data-autofocus>
          {t('common.close')}
        </Button>
      }
    >
      <Table maxHeight="50vh" className={styles.table}>
        <thead>
          <tr>
            <Th>{t('manualCredit.columns.day')}</Th>
            <Th>{t('manualCredit.columns.what')}</Th>
            <Th numeric>{t('manualCredit.columns.hours')}</Th>
            <Th>
              <span className="sr-only">{t('manualCredit.takeBack')}</span>
            </Th>
          </tr>
        </thead>
        <tbody>
          {p.summary.days.map((d) => (
            <Tr key={d.date} onClick={() => open(d.date)}>
              <Td>
                <button
                  type="button"
                  className={sap.dayButton}
                  onClick={(e) => {
                    e.stopPropagation()
                    open(d.date)
                  }}
                  aria-label={t('uncredited.openDay', { day: fmt.dateLong(d.date) })}
                >
                  {dayText(lang, d.date)}
                </button>
              </Td>
              <Td>{creditWhatText(lang, d.byRule, rules)}</Td>
              <Td numeric className={styles.num}>
                <HoursValue hc={d.hc} showPlus dimZero={false} />
              </Td>
              <Td numeric>
                <button
                  type="button"
                  className={styles.action}
                  onClick={(e) => {
                    e.stopPropagation()
                    takeBack(d.date)
                  }}
                  aria-label={t('manualCredit.takeBackLabel', { minutes: fmt.minutes(d.minutes) })}
                >
                  {t('manualCredit.takeBack')}
                </button>
              </Td>
            </Tr>
          ))}
          <Tr total>
            <Td colSpan={2}>{t('manualCredit.total')}</Td>
            <Td numeric className={styles.num}>
              <HoursValue hc={p.summary.totalHc} showPlus unit dimZero={false} />
            </Td>
            <Td />
          </Tr>
        </tbody>
      </Table>
    </Modal>
  )
}
