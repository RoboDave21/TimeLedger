import { useEffect, useRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { Check, Minus } from 'lucide-react'
import { cx } from '../internal/cx'
import styles from './Checkbox.module.css'

export interface CheckboxProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'onChange' | 'checked'
> {
  checked: boolean
  onChange: (checked: boolean) => void
  /** Text next to the box; clicking it toggles too. */
  label?: ReactNode
  /** Third state "some selected" (e.g. a select-all box). */
  indeterminate?: boolean
}

/** A checkbox for on/off choices inside forms and lists. For settings that apply at once, prefer Switch. */
export function Checkbox({
  checked,
  onChange,
  label,
  indeterminate = false,
  className,
  disabled,
  ...rest
}: CheckboxProps) {
  const ref = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate
  }, [indeterminate])
  const Icon = indeterminate ? Minus : Check
  return (
    <label className={cx(styles.root, disabled && styles.disabled, className)}>
      <span className={styles.boxWrap}>
        <input
          ref={ref}
          type="checkbox"
          className={styles.input}
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          {...rest}
        />
        <Icon size={12} strokeWidth={3} className={styles.icon} aria-hidden />
      </span>
      {label != null && <span className={styles.label}>{label}</span>}
    </label>
  )
}
