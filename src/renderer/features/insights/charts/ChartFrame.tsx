/**
 * Wrapper of every recharts chart on the screen: a fixed-height responsive
 * plot (hidden from screen readers) plus its text alternative, a visually
 * hidden table with the same numbers. Axis text, grid and label styling come
 * from Charts.module.css so all charts look alike. Several charts (panels
 * stacked over the same columns) are drawn one below the other, each with
 * its own height and an optional small label above it.
 */
import { Fragment, type ReactElement } from 'react'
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
  /** One recharts chart element, or several stacked panels. */
  children: ReactElement | ReactElement[]
  /** Height of each panel when `children` is a list (instead of `height`). */
  heights?: number[]
  /** A small label above each panel ("Worked", "Overtime", ...). */
  labels?: string[]
}

export function ChartFrame({
  table,
  height = CHART_HEIGHT,
  heights,
  labels,
  children
}: ChartFrameProps) {
  const charts = Array.isArray(children) ? children : [children]
  return (
    <div className={styles.frame}>
      {charts.map((chart, i) => (
        <Fragment key={i}>
          {labels?.[i] && (
            <div className={styles.panelLabel} aria-hidden>
              {labels[i]}
            </div>
          )}
          <div className={styles.plot} style={{ height: heights?.[i] ?? height }} aria-hidden>
            <ResponsiveContainer width="100%" height="100%" debounce={50}>
              {chart}
            </ResponsiveContainer>
          </div>
        </Fragment>
      ))}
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
