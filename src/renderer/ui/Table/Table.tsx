import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react'
import { cx } from '../internal/cx'
import styles from './Table.module.css'

/**
 * Table primitives with the app's table look: compact rows, sticky header,
 * row hover, hairline row borders, tabular digits. Use real <thead>/<tbody>.
 *
 *   <Table><thead><tr><Th>Project</Th><Th numeric>Hours</Th></tr></thead>
 *     <tbody><Tr><Td>Alpha</Td><Td numeric>8.50</Td></Tr></tbody></Table>
 */

export interface TableProps extends HTMLAttributes<HTMLTableElement> {
  /** Max height of the scroll area; the header sticks while the body scrolls. */
  maxHeight?: number | string
  /** 'compact' (default, 30 px rows) or 'comfortable' (36 px). */
  density?: 'compact' | 'comfortable'
  /** Class for the scroll wrapper (the table itself gets `className`). */
  wrapperClassName?: string
  children: ReactNode
}

export function Table({
  maxHeight,
  density = 'compact',
  className,
  wrapperClassName,
  children,
  ...rest
}: TableProps) {
  return (
    <div className={cx(styles.wrap, wrapperClassName)} style={{ maxHeight }}>
      <table className={cx(styles.table, styles[density], className)} {...rest}>
        {children}
      </table>
    </div>
  )
}

export interface ThProps extends ThHTMLAttributes<HTMLTableCellElement> {
  /** Right-align (numbers). */
  numeric?: boolean
}

export function Th({ numeric, className, scope = 'col', ...rest }: ThProps) {
  return (
    <th scope={scope} className={cx(styles.th, numeric && styles.numeric, className)} {...rest} />
  )
}

export interface TdProps extends TdHTMLAttributes<HTMLTableCellElement> {
  /** Right-align with tabular digits (numbers, hours). */
  numeric?: boolean
  /** Secondary text colour (codes, dates). */
  muted?: boolean
}

export function Td({ numeric, muted, className, ...rest }: TdProps) {
  return (
    <td
      className={cx(styles.td, numeric && styles.numeric, muted && styles.muted, className)}
      {...rest}
    />
  )
}

export interface TrProps extends HTMLAttributes<HTMLTableRowElement> {
  /** Accent background for the selected row. */
  selected?: boolean
  /** Total/summary row: bold, top border, no hover. */
  total?: boolean
}

export function Tr({ selected, total, className, onClick, ...rest }: TrProps) {
  return (
    <tr
      className={cx(
        styles.tr,
        selected && styles.selected,
        total && styles.total,
        onClick && styles.clickable,
        className
      )}
      onClick={onClick}
      {...rest}
    />
  )
}
