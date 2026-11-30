import { useEffect, useRef, type CSSProperties } from 'react'
import { Check } from 'lucide-react'
import { cx } from '../internal/cx'
import { Popover } from '../Popover/Popover'
import type { SelectOption } from './Select'
import styles from './Select.module.css'

export interface SelectListProps<V extends string> {
  id: string
  open: boolean
  anchor: HTMLButtonElement | null
  options: SelectOption<V>[]
  selectedIndex: number
  /** The highlighted option (keyboard or mouse). */
  active: number
  onActive: (i: number) => void
  onPick: (i: number) => void
  onClose: () => void
  'aria-label'?: string
}

/** The inline style of an option's dot (list and field): its colour, and its own edge when it has one. */
export function dotStyle(o: Pick<SelectOption, 'dot' | 'dotEdge'>): CSSProperties {
  return {
    background: o.dot,
    ...(o.dotEdge ? { boxShadow: `inset 0 0 0 1px ${o.dotEdge}` } : {})
  }
}

/** The text of the field's <label> without the field itself (a label may wrap it). */
function labelText(anchor: HTMLButtonElement | null): string | undefined {
  const label = anchor?.labels?.[0]
  if (!anchor || !label) return undefined
  let text = ''
  label.childNodes.forEach((n) => {
    if (!n.contains(anchor)) text += n.textContent ?? ''
  })
  return text.trim() || undefined
}

/**
 * The open list of a Select, in the popover style: at least as wide as the
 * field (wider when a name needs it), scrolls when long, stays inside the
 * window and flips up near the bottom. The focus stays on the field; the
 * highlighted option is announced through `aria-activedescendant`.
 */
export function SelectList<V extends string>({
  id,
  open,
  anchor,
  options,
  selectedIndex,
  active,
  onActive,
  onPick,
  onClose,
  ...aria
}: SelectListProps<V>) {
  const listRef = useRef<HTMLDivElement>(null)
  const opened = useRef(false)

  // On open the chosen option is shown in the middle; later moves scroll only as needed.
  useEffect(() => {
    if (!open) {
      opened.current = false
      return
    }
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)
    el?.scrollIntoView({ block: opened.current ? 'nearest' : 'center' })
    opened.current = true
  }, [open, active])

  const label = aria['aria-label'] ?? labelText(anchor)
  return (
    <Popover
      open={open}
      onClose={onClose}
      anchor={anchor}
      initialFocus="none"
      matchAnchorWidth
      className={styles.popover}
    >
      <div
        ref={listRef}
        id={id}
        role="listbox"
        aria-label={label}
        className={styles.list}
        // Keep the focus on the field while clicking options (or the scroll bar).
        onMouseDown={(e) => e.preventDefault()}
      >
        {options.map((o, i) => (
          <div
            key={o.value}
            id={`${id}-${i}`}
            data-index={i}
            role="option"
            aria-selected={i === selectedIndex}
            aria-disabled={o.disabled || undefined}
            className={cx(
              styles.option,
              i === active && !o.disabled && styles.active,
              i === selectedIndex && styles.selected,
              o.disabled && styles.disabled,
              o.separatorBefore && i > 0 && styles.separated
            )}
            onPointerMove={() => !o.disabled && i !== active && onActive(i)}
            onClick={() => !o.disabled && onPick(i)}
          >
            <span className={styles.check} aria-hidden>
              {i === selectedIndex && <Check size={14} />}
            </span>
            {o.dot && <span className={styles.dot} style={dotStyle(o)} aria-hidden />}
            <span className={styles.label}>{o.label}</span>
          </div>
        ))}
      </div>
    </Popover>
  )
}
