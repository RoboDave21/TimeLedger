import { useRef } from 'react'
import { ChevronDown, type LucideIcon } from 'lucide-react'
import { cx } from '../internal/cx'
import { nextRovingIndex } from '../internal/rovingKeys'
import { usePopupTrigger } from '../internal/usePopupTrigger'
import { Menu } from '../Menu/Menu'
import styles from './SegmentedControl.module.css'

export interface SegmentOption<V extends string> {
  value: V
  label: string
  icon?: LucideIcon
  /** Show only the icon (label becomes aria-label/title). */
  iconOnly?: boolean
  disabled?: boolean
}

/**
 * Rare choices behind a last segment "More ▾" that opens a small menu. When
 * one of them is the value, the segment shows its name ("Short-time work ▾").
 */
export interface SegmentMore<V extends string> {
  /** Name of the segment while none of its options is chosen ("More"). */
  label: string
  /** `label` in the menu; `chosenLabel` (default: label) on the segment while chosen. */
  options: { value: V; label: string; chosenLabel?: string }[]
}

export interface SegmentedControlProps<V extends string> {
  value: V
  onChange: (value: V) => void
  options: SegmentOption<V>[]
  more?: SegmentMore<V>
  /** Accessible name of the whole group, e.g. "Period". */
  'aria-label': string
  /** Set by Field: links the group to the field's hint. */
  id?: string
  'aria-describedby'?: string
  size?: 'sm' | 'md'
  className?: string
  /** Extra class of the selected segment (the More segment too), e.g. a colour of its own. */
  selectedClassName?: string
}

/**
 * 2-5 mutually exclusive options shown side by side (e.g. Week / Month / Year).
 * Keyboard: arrows move and select (the "More" segment only takes the focus;
 * Enter, Space or ArrowDown opens its menu). For more options use Select.
 */
export function SegmentedControl<V extends string>({
  value,
  onChange,
  options,
  more,
  size = 'md',
  className,
  selectedClassName,
  ...aria
}: SegmentedControlProps<V>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const moreTrigger = usePopupTrigger('menu')
  const moreChosen = more?.options.find((o) => o.value === value)
  const count = options.length + (more ? 1 : 0)
  const currentIndex = moreChosen
    ? options.length
    : Math.max(
        0,
        options.findIndex((o) => o.value === value)
      )
  return (
    <div
      role="radiogroup"
      id={aria.id}
      aria-label={aria['aria-label']}
      aria-describedby={aria['aria-describedby']}
      className={cx(styles.root, styles[size], more && styles.hasMore, className)}
      onKeyDown={(e) => {
        if (moreTrigger.open) return
        const focused = refs.current.findIndex((el) => el === document.activeElement)
        const from = focused >= 0 ? focused : currentIndex
        const next = nextRovingIndex(e, from, count, (i) => !!options[i]?.disabled)
        if (next === null) return
        e.preventDefault()
        const option = options[next]
        if (option) onChange(option.value)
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
            className={cx(styles.segment, selected && styles.selected, selected && selectedClassName)}
            onClick={() => onChange(o.value)}
          >
            {Icon && <Icon size={size === 'sm' ? 14 : 16} aria-hidden />}
            {!o.iconOnly && o.label}
          </button>
        )
      })}
      {more && (
        <>
          <button
            {...moreTrigger.triggerProps}
            ref={(el) => {
              refs.current[options.length] = el
              moreTrigger.triggerProps.ref(el)
            }}
            type="button"
            role="radio"
            aria-checked={moreChosen !== undefined}
            tabIndex={moreChosen ? 0 : -1}
            className={cx(
              styles.segment,
              styles.more,
              moreChosen && styles.selected,
              moreChosen && selectedClassName
            )}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                moreTrigger.setOpen(true)
              } else moreTrigger.triggerProps.onKeyDown(e)
            }}
          >
            <span className={styles.moreLabel}>
              {moreChosen ? (moreChosen.chosenLabel ?? moreChosen.label) : more.label}
            </span>
            <ChevronDown size={size === 'sm' ? 12 : 14} className={styles.chevron} aria-hidden />
          </button>
          <Menu
            open={moreTrigger.open}
            onClose={() => moreTrigger.setOpen(false)}
            anchor={moreTrigger.anchor}
            placement="bottom-end"
            aria-label={more.label}
            items={more.options.map((o) => ({
              label: o.label,
              selected: o.value === value,
              onSelect: () => onChange(o.value)
            }))}
          />
        </>
      )}
    </div>
  )
}
