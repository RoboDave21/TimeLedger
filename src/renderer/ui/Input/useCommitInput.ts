import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent
} from 'react'

/**
 * Behaviour shared by HoursInput and ClockInput: the field shows the formatted
 * value; while focused the user edits a text draft that is parsed and committed
 * on Enter or blur (Tab). Escape reverts the draft. Invalid text is marked while
 * typing and reverted (not committed) when the field is left (`onRefuse` lets the
 * field say why, see useRefusal). After focus, Enter
 * and Escape the whole text is selected, so typing replaces it.
 */

export interface CommitInputOptions<T> {
  value: T | null
  format: (value: T) => string
  parse: (text: string) => T | null
  onCommit: (value: T | null) => void
  /** Whether an empty field commits `null` (default) or reverts. */
  allowEmpty?: boolean
  /** Select the whole text on focus, Enter and Escape (default true; free text sets false). */
  selectOnFocus?: boolean
  /** Enter or leaving rejected changed text (the old value comes back) - see useRefusal. */
  onRefuse?: (field: HTMLInputElement) => void
  /** The user typed (e.g. to hide a refusal note). */
  onEdit?: () => void
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void
  onFocus?: (e: FocusEvent<HTMLInputElement>) => void
  onBlur?: (e: FocusEvent<HTMLInputElement>) => void
}

export function useCommitInput<T>(opts: CommitInputOptions<T>) {
  const { value, format, parse, onCommit, allowEmpty = true, selectOnFocus = true } = opts
  const formatted = value === null ? '' : format(value)
  const [draft, setDraft] = useState<string | null>(null)
  // Value sent by the last commit, until the new `value` prop arrives (avoids double commits).
  const committed = useRef<{ v: T | null } | null>(null)
  const skipMouseUp = useRef(false)
  // Field whose text should be selected once React has rendered the new draft.
  const selectAfterRender = useRef<HTMLInputElement | null>(null)

  useLayoutEffect(() => {
    const el = selectAfterRender.current
    // Only while it still has focus (a grid may have moved on after Enter).
    if (el && document.activeElement === el) el.select()
    selectAfterRender.current = null
  })

  useEffect(() => {
    committed.current = null
  }, [value])

  // The value changed from outside while the field is focused but untouched
  // (undo, "fill the rest"): show the new value instead of the stale draft,
  // otherwise leaving the field would commit the old value again.
  const shownFormatted = useRef(formatted)
  const focusedEl = useRef<HTMLInputElement | null>(null)
  useLayoutEffect(() => {
    const previous = shownFormatted.current
    shownFormatted.current = formatted
    if (previous === formatted || draft === null || draft !== previous) return
    setDraft(formatted)
    // Keep the "typing replaces the value" behaviour.
    if (selectOnFocus) selectAfterRender.current = focusedEl.current
  }, [formatted])

  const parseDraft = (text: string): { ok: boolean; v: T | null } => {
    const t = text.trim()
    if (t === '') return { ok: allowEmpty, v: null }
    const v = parse(t)
    return { ok: v !== null, v }
  }

  /** Commits the draft; returns the text the field should show afterwards. */
  const commit = (field: HTMLInputElement): string => {
    if (draft === null) return formatted
    const { ok, v } = parseDraft(draft)
    if (!ok) {
      if (draft !== formatted) opts.onRefuse?.(field)
      return formatted
    }
    const baseline = committed.current ? committed.current.v : value
    if (v !== baseline) {
      committed.current = { v }
      onCommit(v)
    }
    return v === null ? '' : format(v)
  }

  const invalid = draft !== null && !parseDraft(draft).ok && draft.trim() !== ''
  const dirty = draft !== null && draft !== formatted

  return {
    invalid,
    dirty,
    inputProps: {
      value: draft ?? formatted,
      'data-pending': dirty ? 'true' : 'false',
      onChange: (e: ChangeEvent<HTMLInputElement>) => {
        setDraft(e.target.value)
        opts.onEdit?.()
      },
      onFocus: (e: FocusEvent<HTMLInputElement>) => {
        focusedEl.current = e.currentTarget
        setDraft(formatted)
        if (selectOnFocus) {
          e.currentTarget.select()
          skipMouseUp.current = true
        }
        opts.onFocus?.(e)
      },
      // Keep the select-all from focus when the focus came from a mouse click.
      onMouseUp: (e: MouseEvent<HTMLInputElement>) => {
        if (skipMouseUp.current) e.preventDefault()
        skipMouseUp.current = false
      },
      onBlur: (e: FocusEvent<HTMLInputElement>) => {
        focusedEl.current = null
        commit(e.currentTarget)
        setDraft(null)
        opts.onBlur?.(e)
      },
      onKeyDown: (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
          setDraft(commit(e.currentTarget))
          if (selectOnFocus) {
            e.currentTarget.select()
            selectAfterRender.current = e.currentTarget
          }
        } else if (e.key === 'Escape' && dirty) {
          // Revert only; stop here so an open dialog does not close as well.
          e.preventDefault()
          e.stopPropagation()
          setDraft(formatted)
          if (selectOnFocus) {
            e.currentTarget.select()
            selectAfterRender.current = e.currentTarget
          }
          return
        }
        opts.onKeyDown?.(e)
      }
    }
  }
}
