import type { InputHTMLAttributes, Ref } from 'react'
import { useT } from '@renderer/i18n'
import { cx } from '../internal/cx'
import styles from './Input.module.css'
import { useCommitInput } from './useCommitInput'
import { useRefusal } from './useRefusal'

export interface NumberInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size' | 'value' | 'onChange' | 'defaultValue' | 'min' | 'max'
> {
  value: number | null
  /** Called once per edit with the whole number (null = cleared), only when it changed. */
  onCommit: (value: number | null) => void
  min?: number
  max?: number
  /** Clearing the field commits null - set false (default) to revert instead. */
  allowEmpty?: boolean
  size?: 'sm' | 'md'
  invalid?: boolean
  /** When Enter or leaving rejects the text, say why below the field (useRefusal). */
  explainRefusal?: boolean
  ref?: Ref<HTMLInputElement>
}

/**
 * Field for a whole number such as minutes (a break) or a year. Same editing
 * behaviour as HoursInput: commit on Enter / Tab / blur, Escape reverts,
 * anything outside `min`..`max` is marked invalid and not committed.
 */
export function NumberInput({
  value,
  onCommit,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  allowEmpty = false,
  size = 'md',
  invalid: invalidProp,
  explainRefusal,
  className,
  onKeyDown,
  onFocus,
  onBlur,
  ref,
  ...rest
}: NumberInputProps) {
  const t = useT()
  const hint = t('ui.numberHint', { min, max })
  const refusal = useRefusal(explainRefusal ? hint : undefined)
  const { invalid, inputProps } = useCommitInput<number>({
    value,
    format: String,
    parse: (text) => {
      if (!/^-?\d+$/.test(text)) return null
      const n = Number(text)
      return n >= min && n <= max ? n : null
    },
    onCommit,
    allowEmpty,
    onRefuse: refusal.refuse,
    onEdit: refusal.clear,
    onKeyDown,
    onFocus,
    onBlur
  })
  return (
    <>
      <input
        ref={ref}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        aria-invalid={invalid || invalidProp || undefined}
        className={cx(styles.control, styles.numeric, styles[size], className)}
        {...rest}
        title={invalid ? hint : rest.title}
        {...inputProps}
      />
      {refusal.note}
    </>
  )
}
