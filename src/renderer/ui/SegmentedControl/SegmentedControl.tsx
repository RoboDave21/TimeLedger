import { useRef } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cx } from '../internal/cx'
import { nextRovingIndex } from '../internal/rovingKeys'
import styles from './SegmentedControl.module.css'

export interface SegmentOption<V extends string> {
  value: V
  label: string
  icon?: LucideIcon
  /** Show only the icon (label becomes aria-label/title). */
  iconOnly?: boolean
  disabled?: boolean
}

export interface SegmentedControlProps<V extends string> {
  value: V
  onChange: (value: V) => void
  options: SegmentOption<V>[]
  /** Accessible name of the whole group, e.g. "Period". */
  'aria-label': string
  /** Set by Field: links the group to the field's hint. */
  id?: string
  'aria-describedby'?: string
  size?: 'sm' | 'md'
  className?: string
}

/**
 * 2-5 mutually exclusive options shown side by side (e.g. Week / Month / Year).
 * Keyboard: arrows move and select. For more options use Select.
 */
export function SegmentedControl<V extends string>({
  value,
  onChange,
  options,
  size = 'md',
  className,
  ...aria
}: SegmentedControlProps<V>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const currentIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  )
  return (
    <div
      role="radiogroup"
      id={aria.id}
      aria-label={aria['aria-label']}
      aria-describedby={aria['aria-describedby']}
      className={cx(styles.root, styles[size], className)}
      onKeyDown={(e) => {
        const next = nextRovingIndex(e, currentIndex, options.length, (i) => !!options[i]?.disabled)
        if (next === null) return
        e.preventDefault()
        onChange(options[next]!.value)
        refs.current[next]?.focus()
      }}
    >
      {options.map((o, i) => {
        const selected = o.value === value
        const Icon = o.icon
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={o.iconOnly ? o.label : undefined}
            title={o.iconOnly ? o.label : undefined}
            tabIndex={selected ? 0 : -1}
            disabled={o.disabled}
            className={cx(styles.segment, selected && styles.selected)}
            onClick={() => onChange(o.value)}
          >
            {Icon && <Icon size={size === 'sm' ? 14 : 16} aria-hidden />}
            {!o.iconOnly && o.label}
          </button>
        )
      })}
    </div>
  )
}
