/**
 * A month ("YYYY-MM") as two short drop-downs: month name and year, kept
 * between `min` and `max` (a month outside is moved to the nearest end).
 */
import { useFormat, useT } from '@renderer/i18n'
import { Select } from '@renderer/ui'
import styles from './Spellings.module.css'

export interface MonthFieldProps {
  value: string
  onChange: (value: string) => void
  /** Earliest and latest month allowed ("YYYY-MM"). */
  min: string
  max: string
  /** Accessible name of the pair ("Month from which AG100123 applies"). */
  label: string
}

const pad = (n: number) => String(n).padStart(2, '0')

export function MonthField({ value, onChange, min, max, label }: MonthFieldProps) {
  const fmt = useFormat()
  const t = useT()
  const year = +value.slice(0, 4)
  const month = +value.slice(5, 7)
  const set = (y: number, m: number): void => {
    const key = `${y}-${pad(m)}`
    onChange(key < min ? min : key > max ? max : key)
  }
  const years: number[] = []
  for (let y = +max.slice(0, 4); y >= +min.slice(0, 4); y--) years.push(y)
  return (
    <span className={styles.monthField} role="group" aria-label={label}>
      <Select
        size="sm"
        value={String(month)}
        onChange={(m) => set(year, +m)}
        options={Array.from({ length: 12 }, (_, i) => ({
          value: String(i + 1),
          label: fmt.monthName(i + 1)
        }))}
        aria-label={`${label}: ${t('spellings.monthPart')}`}
      />
      <Select
        size="sm"
        value={String(year)}
        onChange={(y) => set(+y, month)}
        options={years.map((y) => ({ value: String(y), label: String(y) }))}
        aria-label={`${label}: ${t('spellings.yearPart')}`}
      />
    </span>
  )
}
