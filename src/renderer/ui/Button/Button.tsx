import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cx } from '../internal/cx'
import { Spinner } from '../Spinner/Spinner'
import styles from './Button.module.css'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary: the one main action of an area; secondary (default); ghost: toolbar/quiet; danger: destructive. */
  variant?: ButtonVariant
  size?: ButtonSize
  /** Icon before the label. */
  icon?: LucideIcon
  /** Icon after the label (e.g. a chevron for dropdowns). */
  iconEnd?: LucideIcon
  /** Shows a spinner and blocks clicks; the width stays the same. */
  loading?: boolean
  /** Stretch to the container width. */
  block?: boolean
  ref?: Ref<HTMLButtonElement>
  children?: ReactNode
}

/**
 * The standard button. Use exactly one `primary` per area (dialog footer, toolbar).
 * Defaults to `type="button"` so it never submits a form by accident.
 */
export function Button({
  variant = 'secondary',
  size = 'md',
  icon: Icon,
  iconEnd: IconEnd,
  loading = false,
  block = false,
  className,
  children,
  disabled,
  type = 'button',
  ref,
  ...rest
}: ButtonProps) {
  const iconSize = size === 'sm' ? 14 : 16
  return (
    <button
      ref={ref}
      type={type}
      className={cx(
        styles.button,
        styles[variant],
        styles[size],
        block && styles.block,
        loading && styles.loading,
        !children && styles.iconOnly,
        className
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      <span className={styles.content}>
        {Icon && <Icon size={iconSize} aria-hidden />}
        {children}
        {IconEnd && <IconEnd size={iconSize} aria-hidden />}
      </span>
      {loading && (
        <span className={styles.spinner}>
          <Spinner size="sm" />
        </span>
      )}
    </button>
  )
}
