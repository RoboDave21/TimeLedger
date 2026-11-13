/**
 * Wrapper of every recharts chart on the screen: a fixed-height responsive
 * plot (hidden from screen readers) plus its text alternative, a visually
 * hidden table with the same numbers. Axis text, grid and label styling come
 * from Charts.module.css so all charts look alike.
 */
import type { ReactElement } from 'react'
import { ResponsiveContainer } from 'recharts'
import { CHART_HEIGHT } from './chartTheme'
import styles from './Charts.module.css'

export interface ChartTable {
  caption: string
  headers: string[]
  rows: string[][]
}

export interface ChartFrameProps {
  table: ChartTable
  height?: number
  /** One recharts chart element. */
  children: ReactElement
}

export function ChartFrame({ table, height = CHART_HEIGHT, children }: ChartFrameProps) {
  return (
    <div className={styles.frame}>
      <div className={styles.plot} style={{ height }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%" debounce={50}>
          {children}
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{table.caption}</caption>
        <thead>
          <tr>
            {table.headers.map((h, i) => (
              <th key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, c) =>
                c === 0 ? (
                  <th key={c} scope="row">
                    {cell}
                  </th>
                ) : (
                  <td key={c}>{cell}</td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
