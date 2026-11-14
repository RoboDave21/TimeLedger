/**
 * The list of days with uncredited time (work outside the frame time, not
 * credited by the time system) of a period: one row per day with the clocked
 * times, the cut pieces and the hours, the total at the bottom. A row opens
 * that day (`onOpenDay`); "Copy as text" puts the list on the clipboard as
 * plain text for an e-mail to HR. Used by the Timesheet month panel and
 * Insights through UncreditedLink.
 */
import { Copy } from 'lucide-react'
import type { UncreditedSummary } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { formatClockRanges } from '@shared/util'
import { useSettings, writeClipboardText } from '@renderer/data'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Button, Modal, Table, Td, Th, toast, Tr } from '@renderer/ui'
import { HoursValue } from '../HoursValue/HoursValue'
import { dayText, frameText, uncreditedPlainText } from './uncreditedText'
import styles from './UncreditedTime.module.css'

export interface UncreditedDialogProps {
  open: boolean
  onClose: () => void
  summary: UncreditedSummary
  /** The period in words ("November 2026"), for the title and the copied text. */
  periodLabel: string
  onOpenDay: (date: IsoDate) => void
}

export function UncreditedDialog(p: UncreditedDialogProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const rules = useSettings().timeRules
  const frame = frameText(lang, rules)

  const open = (date: IsoDate): void => {
    p.onClose()
    p.onOpenDay(date)
  }
  const copy = async (): Promise<void> => {
    try {
      await writeClipboardText(uncreditedPlainText(lang, p.summary, rules, p.periodLabel))
      toast.success(t('uncredited.copied'))
    } catch {
      toast.error(t('uncredited.copyFailed'))
    }
  }

  return (
    <Modal
      open={p.open}
      onClose={p.onClose}
      size="lg"
      title={`${t('uncredited.term')} · ${p.periodLabel}`}
      description={t('uncredited.explain', { frame })}
      footer={
        <>
          <Button icon={Copy} onClick={() => void copy()}>
            {t('uncredited.copy')}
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
            <Th>{t('uncredited.columns.day')}</Th>
            <Th>{t('uncredited.columns.clocked')}</Th>
            <Th>{t('uncredited.columns.cut')}</Th>
            <Th numeric>{t('uncredited.columns.hours')}</Th>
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
                  aria-label={t('uncredited.openDay', { day: fmt.dateLong(d.date) })}
                >
                  {dayText(lang, d.date)}
                </button>
              </Td>
              <Td muted className={styles.times}>
                {formatClockRanges(d.clocked)}
              </Td>
              <Td className={styles.times}>{formatClockRanges(d.pieces)}</Td>
              <Td numeric>
                <HoursValue hc={d.hc} unit dimZero={false} />
              </Td>
            </Tr>
          ))}
          <Tr total>
            <Td colSpan={3}>{t('uncredited.total')}</Td>
            <Td numeric>
              <HoursValue hc={p.summary.totalHc} unit dimZero={false} />
            </Td>
          </Tr>
        </tbody>
      </Table>
      <p className={styles.hint}>{t('uncredited.settledHint')}</p>
    </Modal>
  )
}
