import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useT } from '@renderer/i18n'
import { Search, type LucideIcon } from 'lucide-react'
import { cx } from '../internal/cx'
import styles from './Combobox.module.css'

export interface ComboboxGroup<T> {
  key: string
  /** Group heading; omit for an ungrouped list. */
  label?: string
  items: T[]
}

export interface ComboboxFooterAction {
  label: ReactNode
  icon?: LucideIcon
  onSelect: () => void
}

export interface ComboboxPanelProps<T> {
  /** Groups for the current query - filter here (see `matchesAllWords`). */
  getGroups: (query: string) => ComboboxGroup<T>[]
  getKey: (item: T) => string
  /** Content of one row. */
  renderItem: (item: T, state: { active: boolean }) => ReactNode
  onSelect: (item: T) => void
  isDisabled?: (item: T) => boolean
  /**
   * A heading row inside a group (e.g. a project above its sub-positions):
   * shown as it is rendered, never highlighted or picked.
   */
  isHeading?: (item: T) => boolean
  /** Extra last row, e.g. "Create project 'xyz'". Keyboard reachable. Return null to hide. */
  footerAction?: (query: string, resultCount: number) => ComboboxFooterAction | null
  placeholder?: string
  /** Text when nothing matches. */
  emptyText?: ReactNode
  'aria-label': string
  /** Max height of the list in px (default 320). */
  maxListHeight?: number
  /** Told which item is highlighted (null: none or the footer action), e.g. for a note below. */
  onActiveChange?: (item: T | null) => void
}

/**
 * Search field plus a keyboard-navigable, grouped result list. Used inside
 * Combobox (popover) or on its own inside a panel. Keys: Up/Down move,
 * Enter picks, typing filters.
 */
export function ComboboxPanel<T>(props: ComboboxPanelProps<T>) {
  const t = useT()
  const { getGroups, getKey, renderItem, onSelect, isDisabled, isHeading, footerAction } = props
  const [query, setQuery] = useState('')
  const [activeState, setActive] = useState(0)
  const listId = useId()
  const listRef = useRef<HTMLDivElement>(null)

  // Computed on every render (cheap); callers may pass inline functions.
  const groups = getGroups(query).filter((g) => g.items.length > 0)
  const flat = groups.flatMap((g) => g.items)
  const footer = footerAction?.(query, flat.length) ?? null
  const count = flat.length + (footer ? 1 : 0)
  const enabled = (i: number): boolean =>
    i === flat.length
      ? footer !== null
      : i >= 0 && i < flat.length && !isDisabled?.(flat[i]!) && !isHeading?.(flat[i]!)
  const firstEnabled = (): number => {
    for (let i = 0; i < count; i++) if (enabled(i)) return i
    return -1
  }
  // A highlight that no longer points at a selectable row falls back to the first one.
  const active = enabled(activeState) ? activeState : firstEnabled()

  // A new query highlights the best (first) match again.
  useEffect(() => {
    setActive(0)
  }, [query])

  const activeItem = active >= 0 && active < flat.length ? flat[active]! : null
  const activeKey = activeItem === null ? null : getKey(activeItem)
  // Told only when the highlighted row changes (items are rebuilt on every render).
  const onActive = useRef(props.onActiveChange)
  onActive.current = props.onActiveChange
  useEffect(() => {
    onActive.current?.(activeItem)
  }, [activeKey])

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const choose = (i: number): void => {
    if (!enabled(i)) return
    if (i === flat.length) footer?.onSelect()
    else onSelect(flat[i]!)
  }

  const move = (step: 1 | -1): void => {
    for (let n = 1; n <= count; n++) {
      const i = (((active + step * n) % count) + count) % count
      if (enabled(i)) return setActive(i)
    }
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (count > 0) move(e.key === 'ArrowDown' ? 1 : -1)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (active >= 0) choose(active)
    }
  }

  const optionId = (i: number) => `${listId}-o${i}`
  let index = 0
  return (
    <div className={styles.panel}>
      <div className={styles.searchRow}>
        <Search size={16} className={styles.searchIcon} aria-hidden />
        <input
          className={styles.search}
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? optionId(active) : undefined}
          aria-label={props['aria-label']}
          placeholder={props.placeholder ?? t('ui.search')}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          spellCheck={false}
          data-autofocus=""
        />
      </div>
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={props['aria-label']}
        className={styles.list}
        style={{ maxHeight: props.maxListHeight ?? 320 }}
        // Keep focus in the search field while clicking rows.
        onMouseDown={(e) => e.preventDefault()}
      >
        {groups.length === 0 && (
          <div className={styles.empty}>{props.emptyText ?? t('ui.noResults')}</div>
        )}
        {groups.map((g) => (
          <div key={g.key} role="group" aria-label={g.label}>
            {g.label && (
              <div className={styles.groupLabel} aria-hidden>
                {g.label}
              </div>
            )}
            {g.items.map((item) => {
              const i = index++
              if (isHeading?.(item)) {
                return (
                  <div key={getKey(item)} className={styles.heading} aria-hidden>
                    {renderItem(item, { active: false })}
                  </div>
                )
              }
              const disabled = !enabled(i)
              return (
                <div
                  key={getKey(item)}
                  id={optionId(i)}
                  data-index={i}
                  role="option"
                  aria-selected={i === active}
                  aria-disabled={disabled || undefined}
                  className={cx(
                    styles.option,
                    i === active && styles.active,
                    disabled && styles.disabled
                  )}
                  onPointerMove={() => !disabled && i !== active && setActive(i)}
                  onClick={() => choose(i)}
                >
                  {renderItem(item, { active: i === active })}
                </div>
              )
            })}
          </div>
        ))}
        {footer && (
          <div
            id={optionId(flat.length)}
            data-index={flat.length}
            role="option"
            aria-selected={active === flat.length}
            className={cx(styles.option, styles.footer, active === flat.length && styles.active)}
            onPointerMove={() => active !== flat.length && setActive(flat.length)}
            onClick={() => choose(flat.length)}
          >
            {footer.icon && <footer.icon size={16} aria-hidden />}
            {footer.label}
          </div>
        )}
      </div>
    </div>
  )
}
