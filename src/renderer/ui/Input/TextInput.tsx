import type { InputHTMLAttributes, Ref } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cx } from '../internal/cx'
import styles from './Input.module.css'

export interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  size?: 'sm' | 'md'
  /** Red border + aria-invalid. Put the message in a surrounding `Field`. */
  invalid?: boolean
  /** Right-aligned tabular digits (for numbers). */
  numeric?: boolean
  /** Icon inside the field on the left, e.g. Search. */
  icon?: LucideIcon
  ref?: Ref<HTMLInputElement>
}

/** Single-line text field. For hours and clock times use HoursInput / ClockInput. */
export function TextInput({
  size = 'md',
  invalid,
  numeric,
  icon: Icon,
  className,
  type = 'text',
  ref,
  ...rest
}: TextInputProps) {
  const input = (
    <input
      ref={ref}
      type={type}
      aria-invalid={invalid || undefined}
      className={cx(styles.control, styles[size], numeric && styles.numeric, !Icon && className)}
      {...rest}
    />
  )
  if (!Icon) return input
  return (
    <span className={cx(styles.withIcon, className)}>
      <Icon size={16} className={styles.leadingIcon} aria-hidden />
      {input}
    </span>
  )
}
