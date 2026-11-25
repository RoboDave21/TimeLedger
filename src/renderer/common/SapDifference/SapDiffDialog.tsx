/**
 * The days of a period that keep the value taken from the SAP time statement
 * where SAP credited differently from the rules: one sentence what it is,
 * one row per day (date = open the day, clocked times, what SAP did
 * differently in short words, rules, SAP, difference), the total, "Copy as
 * text" and Close. Opened by SapDiffLink (Timesheet month panel, Insights).
 */
import { Copy } from 'lucide-react'
import type { SapDifferenceSummary } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { formatClockRanges } from '@shared/util'
import { writeClipboardText } from '@renderer/data'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Button, Modal, Table, Td, Th, toast, Tr } from '@renderer/ui'
import { HoursValue } from '../HoursValue/HoursValue'
import { dayText } from '../UncreditedTime/uncreditedText'
import { sapDiffPlainText, sapReasonShort } from './sapDiffText'
import styles from './SapDifference.module.css'

export interface SapDiffDialogProps {
  open: boolean
  onClose: () => void
  summary: SapDifferenceSummary
  /** The period in words ("March 2019"), for the title and the copied text. */
  periodLabel: string
  onOpenDay: (date: IsoDate) => void
}

export function SapDiffDialog(p: SapDiffDialogProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()

  const open = (date: IsoDate): void => {
    p.onClose()
    p.onOpenDay(date)
  }
  const copy = async (): Promise<void> => {
    try {
      await writeClipboardText(sapDiffPlainText(lang, p.summary, p.periodLabel))
      toast.success(t('sapDiff.copied'))
    } catch {
      toast.error(t('sapDiff.copyFailed'))
    }
  }

  return (
    <Modal
      open={p.open}
      onClose={p.onClose}
      size="lg"
      title={`${t('sapDiff.term')} · ${p.periodLabel}`}
      description={t('sapDiff.explain')}
      footer={
        <>
          <Button icon={Copy} onClick={() => void copy()}>
            {t('sapDiff.copy')}
          </Button>
          <Button variant="primary" onClick={p.onClose} data-autofocus>
            {t('common.close')}
          </Button>
        </>
      }
    >
      <Table maxHeight="50vh" className={styles.table}>
        <thead>
          <tr>
            <Th>{t('sapDiff.columns.day')}</Th>
            <Th>{t('sapDiff.columns.clocked')}</Th>
            <Th>{t('sapDiff.columns.what')}</Th>
            <Th numeric>{t('sapDiff.columns.rules')}</Th>
            <Th numeric>{t('sapDiff.columns.sap')}</Th>
            <Th numeric>{t('sapDiff.columns.difference')}</Th>
          </tr>
        </thead>
        <tbody>
          {p.summary.days.map((d) => (
            <Tr key={d.date} onClick={() => open(d.date)}>
              <Td>
                <button
                  type="button"
                  className={styles.dayButton}
                  onClick={(e) => {
                    e.stopPropagation()
                    open(d.date)
                  }}
                  aria-label={t('sapDiff.openDay', { day: fmt.dateLong(d.date) })}
                >
                  {dayText(lang, d.date)}
                </button>
              </Td>
              <Td muted className={styles.times}>
                {formatClockRanges(d.clocked)}
              </Td>
              <Td>{sapReasonShort(lang, d.reason, d.diffHc)}</Td>
              <Td numeric className={styles.num}>
                <HoursValue hc={d.rulesHc} dimZero={false} />
              </Td>
              <Td numeric className={styles.num}>
                <HoursValue hc={d.sapHc} dimZero={false} />
              </Td>
              <Td numeric className={styles.num}>
                <HoursValue hc={d.diffHc} showPlus toneBySign dimZero={false} />
              </Td>
            </Tr>
          ))}
          <Tr total>
            <Td colSpan={5}>{t('sapDiff.total')}</Td>
            <Td numeric className={styles.num}>
              <HoursValue hc={p.summary.totalHc} showPlus unit toneBySign dimZero={false} />
            </Td>
          </Tr>
        </tbody>
      </Table>
    </Modal>
  )
}
