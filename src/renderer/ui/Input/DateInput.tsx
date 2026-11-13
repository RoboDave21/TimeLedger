import type { InputHTMLAttributes, Ref } from 'react'
import { isValidIsoDate } from '@shared/calendar'
import type { IsoDate } from '@shared/types'
import { cx } from '../internal/cx'
import styles from './Input.module.css'

export interface DateInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'size' | 'value' | 'onChange' | 'type'
> {
  value: IsoDate | null
  /** Called with a valid IsoDate, or null when the field was cleared. */
  onChange: (value: IsoDate | null) => void
  min?: IsoDate
  max?: IsoDate
  size?: 'sm' | 'md'
  invalid?: boolean
  ref?: Ref<HTMLInputElement>
}

/**
 * Styled native date field working with IsoDate strings ('YYYY-MM-DD'). The
 * browser's own picker opens with the calendar icon; typing works too. The
 * display order (day/month/year) follows the Windows region settings.
 */
export function DateInput({
  value,
  onChange,
  size = 'md',
  invalid,
  className,
  ref,
  ...rest
}: DateInputProps) {
  return (
    <input
      ref={ref}
      type="date"
      value={value ?? ''}
      onChange={(e) => {
        const v = e.target.value
        if (v === '') onChange(null)
        else if (isValidIsoDate(v)) onChange(v)
      }}
      aria-invalid={invalid || undefined}
      className={cx(styles.control, styles.date, styles[size], className)}
      {...rest}
    />
  )
}
