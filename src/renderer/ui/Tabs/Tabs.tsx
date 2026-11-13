import { useRef, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cx } from '../internal/cx'
import { nextRovingIndex } from '../internal/rovingKeys'
import styles from './Tabs.module.css'

export interface TabItem<V extends string> {
  id: V
  label: string
  icon?: LucideIcon
  /** Small trailing content, e.g. a count Badge. */
  badge?: ReactNode
  disabled?: boolean
}

export interface TabsProps<V extends string> {
  value: V
  onChange: (id: V) => void
  tabs: TabItem<V>[]
  'aria-label': string
  /**
   * Prefix for element ids. Tab buttons get `${idPrefix}-tab-${id}`; give the
   * matching panel `id={`${idPrefix}-panel-${id}`}`, role="tabpanel" and
   * aria-labelledby the tab id.
   */
  idPrefix?: string
  className?: string
}

/**
 * Underlined tab row for switching sections inside one screen (e.g. settings
 * pages). Renders only the tab list; the caller renders the active panel.
 * Arrow keys move between tabs and select them.
 */
export function Tabs<V extends string>({
  value,
  onChange,
  tabs,
  idPrefix,
  className,
  ...aria
}: TabsProps<V>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const current = Math.max(
    0,
    tabs.findIndex((t) => t.id === value)
  )
  return (
    <div
      role="tablist"
      aria-label={aria['aria-label']}
      className={cx(styles.list, className)}
      onKeyDown={(e) => {
        const next = nextRovingIndex(e, current, tabs.length, (i) => !!tabs[i]?.disabled)
        if (next === null) return
        e.preventDefault()
        onChange(tabs[next]!.id)
        refs.current[next]?.focus()
      }}
    >
      {tabs.map((t, i) => {
        const selected = t.id === value
        const Icon = t.icon
        return (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="tab"
            id={idPrefix ? `${idPrefix}-tab-${t.id}` : undefined}
            aria-controls={idPrefix ? `${idPrefix}-panel-${t.id}` : undefined}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            disabled={t.disabled}
            className={cx(styles.tab, selected && styles.selected)}
            onClick={() => onChange(t.id)}
          >
            {Icon && <Icon size={16} aria-hidden />}
            {t.label}
            {t.badge}
          </button>
        )
      })}
    </div>
  )
}
