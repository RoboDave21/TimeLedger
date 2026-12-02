/**
 * The last cell of a row in the list of uncredited time: "Credit" (credits
 * everything the frame time cut that day, the same as "Credit anyway" in the
 * day) and, on a day with time credited by hand, the pencil mark, "credited
 * 30 min" and "take back". Each click is one undo step with a toast.
 */
import type { MouseEvent } from 'react'
import type { UncreditedDay } from '@shared/stats'
import { creditFrameCut, removeManualCredit, undo } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { toast } from '@renderer/ui'
import { ManualMark } from '../ManualCredit/ManualMark'
import styles from '../ManualCredit/ManualCredit.module.css'

export function UncreditedRowCredit({ day }: { day: UncreditedDay }) {
  const t = useT()
  const fmt = useFormat()
  const undoAction = { label: t('importer.undo'), onClick: () => void undo() }
  const credit = (): void => {
    if (!creditFrameCut(day.date, day.cut)) return
    toast.success(
      t('manualCredit.done.credited', {
        minutes: fmt.minutes(day.minutes),
        day: fmt.dateShort(day.date)
      }),
      { action: undoAction }
    )
  }
  const takeBack = (): void => {
    if (!removeManualCredit(day.date, ['frameStart', 'frameEnd'])) return
    toast.success(t('manualCredit.done.takenBack', { day: fmt.dateShort(day.date) }), {
      action: undoAction
    })
  }
  const stop = (fn: () => void) => (e: MouseEvent) => {
    e.stopPropagation()
    fn()
  }
  return (
    <span className={styles.actions}>
      {day.creditedMin > 0 && (
        <>
          <span className={styles.credited}>
            <ManualMark />
            {t('manualCredit.listCredited', { minutes: fmt.minutes(day.creditedMin) })}
          </span>
          <button
            type="button"
            className={styles.action}
            onClick={stop(takeBack)}
            aria-label={t('manualCredit.takeBackLabel', { minutes: fmt.minutes(day.creditedMin) })}
          >
            {t('manualCredit.takeBack')}
          </button>
        </>
      )}
      {day.minutes > 0 && (
        <button
          type="button"
          className={styles.action}
          onClick={stop(credit)}
          aria-label={t('manualCredit.listCreditLabel', { day: fmt.dateLong(day.date) })}
        >
          {t('manualCredit.listCredit')}
        </button>
      )}
    </span>
  )
}
