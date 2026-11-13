import type { InputHTMLAttributes, Ref } from 'react'
import { formatHc, parseHoursInput } from '@shared/util'
import { useFormat, useT } from '@renderer/i18n'
import type { Hc } from '@shared/types'
import { cx } from '../internal/cx'
import styles from './Input.module.css'
import { useCommitInput } from './useCommitInput'

export interface HoursInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size' | 'value' | 'onChange' | 'defaultValue'
> {
  value: Hc | null
  /** Called once per edit with the parsed value (null = cleared), only when it changed. */
  onCommit: (hc: Hc | null) => void
  /** Decimals shown when not editing (default 2: "8.50"). */
  decimals?: 1 | 2
  /** Drop trailing zeros when not editing ("8.5", "6"). */
  trimZeros?: boolean
  /** Largest accepted value (default 24 h); e.g. a week total allows more. */
  maxHc?: Hc
  /** Accept a minus sign (balances, corrections); `maxHc` then limits the absolute value. */
  allowNegative?: boolean
  /** Clearing the field commits null (default) - set false to revert instead. */
  allowEmpty?: boolean
  size?: 'sm' | 'md'
  /** Extra invalid marking from outside (e.g. over-allocated). */
  invalid?: boolean
  ref?: Ref<HTMLInputElement>
}

/**
 * Hours field. Accepts "8", "8,5", "8.5", ".5" and "8:30" in both languages
 * (with `allowNegative` also "-2,5");
 * shows "8.50" (English) or "8,50" (German).
 * Commits on Enter / Tab / blur, Escape reverts, all text is selected on focus.
 * Forwards `onKeyDown` (called after Enter has committed) and `ref`, so a grid
 * can move the focus with arrow keys or Enter.
 */
export function HoursInput({
  value,
  onCommit,
  decimals = 2,
  trimZeros,
  maxHc,
  allowNegative,
  allowEmpty,
  size = 'md',
  invalid: invalidProp,
  className,
  onKeyDown,
  onFocus,
  onBlur,
  ref,
  ...rest
}: HoursInputProps) {
  const t = useT()
  const fmt = useFormat()
  const { invalid, inputProps } = useCommitInput<Hc>({
    value,
    format: (hc) => formatHc(hc, { decimals, trimZeros, separator: fmt.decimalSeparator }),
    parse: (text) => parseHoursInput(text, maxHc, allowNegative),
    onCommit,
    allowEmpty,
    onKeyDown,
    onFocus,
    onBlur
  })
  return (
    <input
      ref={ref}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      spellCheck={false}
      aria-invalid={invalid || invalidProp || undefined}
      className={cx(styles.control, styles.numeric, styles[size], className)}
      {...rest}
      title={invalid ? t(allowNegative ? 'ui.signedHoursHint' : 'ui.hoursHint') : rest.title}
      {...inputProps}
    />
  )
}
