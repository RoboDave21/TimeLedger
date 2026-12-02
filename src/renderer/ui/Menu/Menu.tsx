import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Check, type LucideIcon } from 'lucide-react'
import { cx } from '../internal/cx'
import type { Placement } from '../internal/position'
import type { Anchor } from '../internal/useFloatingPosition'
import { Popover } from '../Popover/Popover'
import styles from './Menu.module.css'

export interface MenuItemDef {
  type?: 'item'
  label: string
  icon?: LucideIcon
  /** A small colour dot in the icon place, a CSS colour such as a token ("var(--color-kind-vacation-dot)"). */
  dot?: string
  /** Hint like "Ctrl+D" (display only - the shortcut itself is handled elsewhere). */
  shortcut?: string
  /** Quiet text at the right end, e.g. a count ("12"). */
  detail?: string
  tone?: 'danger'
  disabled?: boolean
  /**
   * Makes the entry checkable (a tick when true; `menuitemcheckbox` for screen
   * readers). Checkable entries keep the menu open, so several can be ticked
   * in a row (a filter with several choices).
   */
  checked?: boolean
  /**
   * Marks the current choice of a list (a tick in the same column; `menuitemradio`
   * for screen readers) - display only: the entry runs and closes the menu like
   * a plain command (the day menu's place of work, the language). Not with `checked`.
   */
  selected?: boolean
  onSelect: () => void
}

export type MenuEntry = MenuItemDef | { type: 'separator' }

export interface MenuProps {
  open: boolean
  onClose: () => void
  anchor: Anchor
  items: MenuEntry[]
  placement?: Placement
  'aria-label'?: string
}

function isItem(e: MenuEntry | undefined): e is MenuItemDef {
  return !!e && e.type !== 'separator'
}

/**
 * A list of commands in a popover. Usually opened via DropdownMenu (button) or
 * useContextMenu (right click). Keyboard: arrows, Home/End, first letter,
 * Enter/Space to run, Escape/Tab to close. The menu closes before the command runs,
 * except for a checkable entry (`checked` set): it toggles and the menu stays open.
 * When a menu has checkable or selectable entries, every entry gets the tick column, so
 * labels line up;
 * the same for the icon column: only when an entry has an icon or a dot (a menu of
 * plain words has no empty gutter before them).
 */
export function Menu({
  open,
  onClose,
  anchor,
  items,
  placement = 'bottom-start',
  ...aria
}: MenuProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const enabled = items.map((e, i) => (isItem(e) && !e.disabled ? i : -1)).filter((i) => i >= 0)
  const [active, setActive] = useState(-1)
  const checkable = items.some(
    (e) => isItem(e) && (e.checked !== undefined || e.selected !== undefined)
  )
  const withIcons = items.some((e) => isItem(e) && (e.icon !== undefined || e.dot !== undefined))

  useEffect(() => {
    if (open) setActive(enabled[0] ?? -1)
  }, [open])
  useEffect(() => {
    if (open && active >= 0) refs.current[active]?.focus({ preventScroll: false })
  }, [open, active])

  const run = (item: MenuItemDef): void => {
    if (item.checked === undefined) onClose()
    item.onSelect()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    const pos = enabled.indexOf(active)
    let next: number | undefined
    if (e.key === 'ArrowDown') next = enabled[(pos + 1) % enabled.length]
    else if (e.key === 'ArrowUp') next = enabled[(pos - 1 + enabled.length) % enabled.length]
    else if (e.key === 'Home') next = enabled[0]
    else if (e.key === 'End') next = enabled[enabled.length - 1]
    else if (e.key === 'Tab') {
      e.preventDefault()
      onClose()
      return
    } else if (e.key.length === 1 && /\S/.test(e.key)) {
      const ch = e.key.toLowerCase()
      const order = [...enabled.slice(pos + 1), ...enabled.slice(0, pos + 1)]
      next = order.find((i) => {
        const it = items[i]
        return isItem(it) && it.label.toLowerCase().startsWith(ch)
      })
    }
    if (next !== undefined) {
      e.preventDefault()
      setActive(next)
    }
  }

  return (
    <Popover
      open={open}
      onClose={onClose}
      anchor={anchor}
      placement={placement}
      initialFocus="none"
      role="menu"
      aria-label={aria['aria-label']}
      className={styles.menu}
    >
      <div onKeyDown={onKeyDown}>
        {items.map((entry, i) => {
          if (!isItem(entry)) return <div key={i} role="separator" className={styles.separator} />
          const Icon = entry.icon
          return (
            <button
              key={i}
              ref={(el) => {
                refs.current[i] = el
              }}
              type="button"
              role={
                entry.checked !== undefined
                  ? 'menuitemcheckbox'
                  : entry.selected !== undefined
                    ? 'menuitemradio'
                    : 'menuitem'
              }
              aria-checked={entry.checked ?? entry.selected}
              tabIndex={i === active ? 0 : -1}
              disabled={entry.disabled}
              className={cx(styles.item, entry.tone === 'danger' && styles.danger)}
              onPointerMove={() => !entry.disabled && i !== active && setActive(i)}
              onClick={() => run(entry)}
            >
              {checkable && (
                <span className={styles.check}>
                  {(entry.checked || entry.selected) && <Check size={14} aria-hidden />}
                </span>
              )}
              {withIcons && (
                <span className={styles.icon}>
                  {Icon ? (
                    <Icon size={16} aria-hidden />
                  ) : entry.dot ? (
                    <span className={styles.dot} style={{ background: entry.dot }} aria-hidden />
                  ) : null}
                </span>
              )}
              <span className={styles.label}>{entry.label}</span>
              {entry.detail && <span className={styles.detail}>{entry.detail}</span>}
              {entry.shortcut && <span className={styles.shortcut}>{entry.shortcut}</span>}
            </button>
          )
        })}
      </div>
    </Popover>
  )
}
