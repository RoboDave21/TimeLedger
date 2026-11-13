import type { Ref, TextareaHTMLAttributes } from 'react'
import { cx } from '../internal/cx'
import styles from './Input.module.css'

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean
  ref?: Ref<HTMLTextAreaElement>
}

/** Multi-line text (notes, comments). Resizable vertically; default 3 rows. */
export function TextArea({ invalid, className, rows = 3, ref, ...rest }: TextAreaProps) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      aria-invalid={invalid || undefined}
      className={cx(styles.control, styles.textarea, className)}
      {...rest}
    />
  )
}
