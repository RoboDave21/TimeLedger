import type { Category } from '@shared/types'
import { categoryDisplayName, useLanguage } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import styles from './ProjectLabel.module.css'

export interface CategoryDotProps {
  /** The category, or just a colour. Missing = neutral grey dot. */
  category?: Category
  color?: string
  /** 'sm' 8 px (default, in lists), 'md' 10 px (legends). */
  size?: 'sm' | 'md'
  className?: string
}

/**
 * A small coloured dot that marks a project's category. Category colours come
 * from the user's data, so they are only ever used this small (never as
 * backgrounds); a thin ring keeps dark colours visible on the dark theme.
 */
export function CategoryDot({ category, color, size = 'sm', className }: CategoryDotProps) {
  const fill = color ?? category?.color
  const language = useLanguage()
  return (
    <span
      className={cx(styles.dot, styles[`dot-${size}`], !fill && styles.dotEmpty, className)}
      style={fill ? { background: fill } : undefined}
      title={category ? categoryDisplayName(category, language) : undefined}
      aria-hidden
    />
  )
}
