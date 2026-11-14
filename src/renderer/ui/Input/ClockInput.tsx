import type { InputHTMLAttributes, Ref } from 'react'
import { formatClock, parseClockInput } from '@shared/util'
import type { ClockMinutes } from '@shared/types'
import { cx } from '../internal/cx'
import styles from './Input.module.css'
import { useCommitInput } from './useCommitInput'
import { useRefusal } from './useRefusal'
import { useT } from '@renderer/i18n'

export interface ClockInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size' | 'value' | 'onChange' | 'defaultValue'
> {
  value: ClockMinutes | null
  /** Called once per edit with the parsed time (null = cleared), only when it changed. */
  onCommit: (minutes: ClockMinutes | null) => void
  allowEmpty?: boolean
  size?: 'sm' | 'md'
  invalid?: boolean
  /** When Enter or leaving rejects the text, say why below the field (useRefusal). */
  explainRefusal?: boolean
  ref?: Ref<HTMLInputElement>
}

/**
 * Time-of-day field. Accepts "7:30", "07:30", "7.30", "730" and "7"; shows "07:30".
 * Same editing behaviour as HoursInput (commit on Enter/Tab/blur, Escape reverts).
 */
export function ClockInput({
  value,
  onCommit,
  allowEmpty,
  size = 'md',
  invalid: invalidProp,
  explainRefusal,
  className,
  onKeyDown,
  onFocus,
  onBlur,
  ref,
  ...rest
}: ClockInputProps) {
  const t = useT()
  const hint = t('ui.clockHint')
  const refusal = useRefusal(explainRefusal ? hint : undefined)
  const { invalid, inputProps } = useCommitInput<ClockMinutes>({
    value,
    format: formatClock,
    parse: parseClockInput,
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
        placeholder={rest.placeholder ?? 'hh:mm'}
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
