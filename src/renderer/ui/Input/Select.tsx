import { Fragment, type Ref, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { cx } from '../internal/cx'
import styles from './Input.module.css'

export interface SelectOption<V extends string = string> {
  value: V
  label: string
  disabled?: boolean
  /** A thin line above this option in the open list (groups, e.g. work / time away). */
  separatorBefore?: boolean
}

export interface SelectProps<V extends string = string> extends Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'size' | 'value' | 'onChange'
> {
  value: V
  onChange: (value: V) => void
  options: SelectOption<V>[]
  size?: 'sm' | 'md'
  invalid?: boolean
  ref?: Ref<HTMLSelectElement>
}

/**
 * Styled native select for short fixed lists (up to ~15 options). For long or
 * searchable lists (projects!) use Combobox / ProjectPicker; for 2-4 options
 * that should all be visible use SegmentedControl.
 */
export function Select<V extends string = string>({
  value,
  onChange,
  options,
  size = 'md',
  invalid,
  className,
  ref,
  ...rest
}: SelectProps<V>) {
  return (
    <span className={cx(styles.selectWrap, className)}>
      <select
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value as V)}
        aria-invalid={invalid || undefined}
        className={cx(styles.control, styles.select, styles[size])}
        {...rest}
      >
        {options.map((o) => (
          <Fragment key={o.value}>
            {o.separatorBefore && <hr />}
            <option value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          </Fragment>
        ))}
      </select>
      <ChevronDown size={16} className={styles.chevron} aria-hidden />
    </span>
  )
}
