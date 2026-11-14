import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useT } from '@renderer/i18n'
import { Portal } from '../internal/Portal'
import { useFloatingPosition } from '../internal/useFloatingPosition'
import styles from './RefusalNote.module.css'

const SHOW_MS = 6000

/**
 * Says why a field did not save what was typed. The commit inputs (HoursInput,
 * NumberInput, ClockInput, CommitTextInput) call `refuse(field)` when Enter or
 * leaving the field rejects the text and the old value comes back; a small note
 * "Not saved - <reason>" then appears below the field for a few seconds (and is
 * announced to screen readers). Typing in the field again hides it.
 * `reason` undefined = feature off (the field just reverts, as before).
 */
export function useRefusal(reason: string | undefined): {
  refuse: ((field: HTMLElement) => void) | undefined
  clear: () => void
  note: ReactNode
} {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const clear = (): void => {
    window.clearTimeout(timer.current)
    setAnchor(null)
  }
  const refuse = reason
    ? (field: HTMLElement): void => {
        window.clearTimeout(timer.current)
        setAnchor(field)
        timer.current = window.setTimeout(() => setAnchor(null), SHOW_MS)
      }
    : undefined
  const note =
    anchor && reason && anchor.isConnected ? <RefusalNote anchor={anchor} reason={reason} /> : null
  return { refuse, clear, note }
}

function RefusalNote({ anchor, reason }: { anchor: HTMLElement; reason: string }) {
  const t = useT()
  const ref = useRef<HTMLDivElement>(null)
  const { style } = useFloatingPosition(ref, anchor, true, 'bottom-start', 4)
  return (
    <Portal>
      <div ref={ref} role="alert" className={styles.note} style={style}>
        <strong className={styles.title}>{t('ui.refused')}</strong> {reason}
      </div>
    </Portal>
  )
}
