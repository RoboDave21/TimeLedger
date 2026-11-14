import type { InputHTMLAttributes, Ref } from 'react'
import { cx } from '../internal/cx'
import styles from './Input.module.css'
import { useCommitInput } from './useCommitInput'
import { useRefusal } from './useRefusal'

export interface CommitTextInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size' | 'value' | 'onChange' | 'defaultValue'
> {
  value: string
  /** Called once per edit with the trimmed text, only when it changed. */
  onCommit: (text: string) => void
  /** Return false to mark the text invalid; it is then not committed (left = reverted). */
  validate?: (text: string) => boolean
  /** Allow committing an empty text (default true). */
  allowEmpty?: boolean
  size?: 'sm' | 'md'
  invalid?: boolean
  /** Reason shown below the field when Enter or leaving rejects the text (useRefusal). */
  refusedReason?: string
  ref?: Ref<HTMLInputElement>
}

/**
 * Text field for settings that save immediately: the text is committed on
 * Enter / Tab / blur (one undo step per edit, not per keystroke), Escape
 * reverts. Use TextInput for form fields confirmed by a button.
 */
export function CommitTextInput({
  value,
  onCommit,
  validate,
  allowEmpty = true,
  size = 'md',
  invalid: invalidProp,
  refusedReason,
  className,
  onKeyDown,
  onFocus,
  onBlur,
  ref,
  ...rest
}: CommitTextInputProps) {
  const refusal = useRefusal(refusedReason)
  const { invalid, inputProps } = useCommitInput<string>({
    value,
    format: (text) => text,
    parse: (text) => (validate && !validate(text) ? null : text),
    onCommit: (text) => onCommit(text ?? ''),
    allowEmpty,
    selectOnFocus: false,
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
        autoComplete="off"
        aria-invalid={invalid || invalidProp || undefined}
        className={cx(styles.control, styles[size], className)}
        {...rest}
        {...inputProps}
      />
      {refusal.note}
    </>
  )
}
