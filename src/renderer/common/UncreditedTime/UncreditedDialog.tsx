/**
 * The list of days with uncredited time (work outside the frame time, not
 * credited by the time system) of a period: one row per day with the clocked
 * times, the cut pieces and the hours, the total at the bottom. A row opens
 * that day (`onOpenDay`); "Copy as text" puts the list on the clipboard as
 * plain text for an e-mail to HR. A day's time is minutes ("13 min"), the
 * total both ("1 h 25 min (1.42 h)"). Each row can be credited by hand
 * ("Credit", UncreditedRowCredit); such a day stays listed with "take back".
 * Used by the Timesheet month panel and Insights through UncreditedLink.
 */
import { Copy } from 'lucide-react'
import type { UncreditedSummary } from '@shared/stats'
import type { IsoDate } from '@shared/types'
import { formatClockRanges } from '@shared/util'
import { useSettings, writeClipboardText } from '@renderer/data'
import { useFormat, useLanguage, useT } from '@renderer/i18n'
import { Button, Modal, Table, Td, Th, toast, Tr } from '@renderer/ui'
import { UncreditedRowCredit } from './UncreditedRowCredit'
import { dayText, frameText, totalText, uncreditedPlainText } from './uncreditedText'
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
            <Th numeric>{t('uncredited.columns.duration')}</Th>
            <Th>
              <span className="sr-only">{t('manualCredit.listCredit')}</span>
            </Th>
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
              <Td numeric className={styles.duration}>
                {fmt.minutes(d.minutes)}
              </Td>
              <Td numeric>
                <UncreditedRowCredit day={d} />
              </Td>
            </Tr>
          ))}
          <Tr total>
            <Td colSpan={3}>{t('uncredited.total')}</Td>
            <Td numeric className={styles.duration}>
              {totalText(lang, p.summary)}
            </Td>
            <Td />
          </Tr>
        </tbody>
      </Table>
      <p className={styles.hint}>
        {t('uncredited.settledHint')} {t('uncredited.creditHint')}
      </p>
    </Modal>
  )
}
