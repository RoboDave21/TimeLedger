import {
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type Ref
} from 'react'
import { ChevronDown } from 'lucide-react'
import { cx } from '../internal/cx'
import { useMergedRef } from '../internal/useMergedRef'
import inputStyles from '../Input/Input.module.css'
import { dotStyle, SelectList } from './SelectList'
import {
  isTyping,
  moveIndex,
  selectKeyAction,
  typeAheadAdd,
  typeAheadIndex,
  type TypeAhead
} from './selectLogic'
import styles from './Select.module.css'

export interface SelectOption<V extends string = string> {
  value: V
  label: string
  disabled?: boolean
  /** A thin line above this option in the open list (groups, e.g. work / time away). */
  separatorBefore?: boolean
  /** A small colour dot before the label, a CSS colour (a kind's or a category's colour). */
  dot?: string
  /**
   * The dot's own edge, a CSS colour, for a pale dot that would vanish on the
   * popover (places of work: white with an edge, pale blue). Without it the
   * dot has the quiet ring of all data dots.
   */
  dotEdge?: string
}

export interface SelectProps<V extends string = string> extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'value' | 'onChange' | 'type' | 'role' | 'children'
> {
  value: V
  onChange: (value: V) => void
  options: SelectOption<V>[]
  size?: 'sm' | 'md'
  invalid?: boolean
  /** Shown (quiet) when the value matches no option. */
  placeholder?: string
  ref?: Ref<HTMLButtonElement>
}

/**
 * The app's drop-down for short fixed lists: a field-like button that opens a
 * list in the popover style. Behaves like a Windows select: Up / Down / Home /
 * End and letters change the value while it is closed; Space, Enter, Alt+Down
 * or F4 open it; in the open list the arrows move, letters jump, Enter / Space
 * pick, Escape closes without change, Tab closes and moves on. The focus stays
 * on the button the whole time (`aria-activedescendant`). For long or
 * searchable lists (projects!) use Combobox / ProjectPicker; for 2-4 options
 * that should all be visible use SegmentedControl.
 */
export function Select<V extends string = string>({
  value,
  onChange,
  options,
  size = 'md',
  invalid,
  placeholder,
  className,
  ref,
  disabled,
  onBlur,
  ...rest
}: SelectProps<V>) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const typed = useRef<TypeAhead | null>(null)
  const listId = useId()
  const mergedRef = useMergedRef<HTMLButtonElement>(ref, setAnchor)

  const selectedIndex = options.findIndex((o) => o.value === value)
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined

  const show = (): void => {
    setActive(selectedIndex >= 0 ? selectedIndex : moveIndex(options, -1, 'first'))
    setOpen(true)
  }
  const pick = (i: number): void => {
    const option = options[i]
    setOpen(false)
    if (option && !option.disabled && option.value !== value) onChange(option.value)
  }
  // Closed: a key changes the value at once; open: it moves the highlight.
  const goTo = (i: number): void => {
    if (i < 0) return
    if (open) setActive(i)
    else if (i !== selectedIndex) pick(i)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>): void => {
    const now = Date.now()
    const action = selectKeyAction(e, open, isTyping(typed.current, now))
    if (!action) return
    if (!(action.type === 'close' && action.keepDefault)) e.preventDefault()
    const from = open ? active : selectedIndex
    switch (action.type) {
      case 'open':
        return show()
      case 'close':
        return setOpen(false)
      case 'pick':
        return pick(active)
      case 'move':
        return goTo(moveIndex(options, from, action.move))
      case 'type': {
        typed.current = typeAheadAdd(typed.current, action.char, now)
        return goTo(typeAheadIndex(options, typed.current.text, from))
      }
    }
  }

  return (
    <span className={cx(styles.wrap, className)}>
      <button
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        {...rest}
        ref={mergedRef}
        className={cx(inputStyles.control, inputStyles[size], styles.trigger)}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        // Space would click the button on key up (and open the list again).
        onKeyUp={(e) => e.key === ' ' && e.preventDefault()}
        onBlur={(e) => {
          setOpen(false)
          onBlur?.(e)
        }}
      >
        {selected?.dot && <span className={styles.dot} style={dotStyle(selected)} />}
        <span className={cx(styles.value, !selected && styles.placeholder)}>
          {selected?.label ?? placeholder ?? ''}
        </span>
        <ChevronDown size={16} className={styles.chevron} aria-hidden />
      </button>
      <SelectList
        id={listId}
        open={open}
        anchor={anchor}
        options={options}
        selectedIndex={selectedIndex}
        active={active}
        onActive={setActive}
        onPick={pick}
        onClose={() => setOpen(false)}
        aria-label={rest['aria-label']}
      />
    </span>
  )
}
