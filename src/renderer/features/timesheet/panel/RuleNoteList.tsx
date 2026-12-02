/**
 * The day panel's notes on what the time rules did (logic/ruleNotes.ts). A
 * note about time a rule took ("Uncredited time: 30 min before 06:45", "Break
 * of 20 min was too short - 10 min deducted") has two quiet links on the
 * right: "Credit anyway" (all of it, one click) and "Other value…" (only part,
 * CreditValuePopover). Once credited, the note carries the pencil mark and
 * says so ("30 min before 06:45 - credited by you"), with "Other value…" and
 * "take back" (back to the rule's value). Each click is one undo step.
 */
import { Fragment, useState } from 'react'
import { Info } from 'lucide-react'
import type { IsoDate, ManualCreditAmount } from '@shared/types'
import { ManualMark } from '@renderer/common'
import { setManualCredit } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { cx, Tooltip } from '@renderer/ui'
import type { NoteCredit, RuleNote } from '../logic/ruleNotes'
import { CreditValuePopover } from './CreditValuePopover'
import result from './DayResultSection.module.css'
import styles from './RuleNoteList.module.css'

export interface RuleNoteListProps {
  date: IsoDate
  notes: readonly RuleNote[]
}

function CreditActions({ date, credit }: { date: IsoDate; credit: NoteCredit }) {
  const t = useT()
  const fmt = useFormat()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const set = (amount: ManualCreditAmount | undefined): void => {
    setManualCredit(date, credit.rule, amount, credit.takenMin)
  }
  const minutes = fmt.minutes(credit.takenMin)
  const link = (label: string, onClick: (el: HTMLElement) => void, aria?: string) => (
    <button
      type="button"
      className={styles.link}
      onClick={(e) => onClick(e.currentTarget)}
      aria-label={aria}
    >
      {label}
    </button>
  )
  const items =
    credit.creditedMin === 0
      ? [
          <Tooltip key="all" content={t('manualCredit.creditAnywayTip', { minutes })}>
            {link(t('manualCredit.creditAnyway'), () => set('all'))}
          </Tooltip>,
          <Fragment key="other">{link(t('manualCredit.otherValue'), setAnchor)}</Fragment>
        ]
      : [
          <Fragment key="other">{link(t('manualCredit.otherValue'), setAnchor)}</Fragment>,
          <Fragment key="back">
            {link(
              t('manualCredit.takeBack'),
              () => set(undefined),
              t('manualCredit.takeBackLabel', { minutes: fmt.minutes(credit.creditedMin) })
            )}
          </Fragment>
        ]
  return (
    <span className={styles.actions}>
      {items.map((item, i) => (
        <Fragment key={i}>
          {i > 0 && (
            <span aria-hidden className={styles.sep}>
              ·
            </span>
          )}
          {item}
        </Fragment>
      ))}
      {anchor && (
        <CreditValuePopover
          anchor={anchor}
          takenMin={credit.takenMin}
          creditedMin={credit.creditedMin}
          onApply={(min) => set(min)}
          onClose={() => setAnchor(null)}
        />
      )}
    </span>
  )
}

export function RuleNoteList({ date, notes }: RuleNoteListProps) {
  if (notes.length === 0) return null
  return (
    <ul className={result.notes}>
      {notes.map((n) => (
        <li key={n.text} className={cx(result.note, n.tone === 'info' && result.noteInfo)}>
          {n.tone === 'info' && <Info size={13} aria-hidden className={result.noteIcon} />}
          {n.tone === 'credited' && <ManualMark className={styles.mark} />}
          <span className={styles.text}>{n.text}</span>
          {n.credit && <CreditActions date={date} credit={n.credit} />}
        </li>
      ))}
    </ul>
  )
}
