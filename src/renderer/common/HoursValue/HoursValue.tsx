import type { Hc } from '@shared/types'
import { useFormat } from '@renderer/i18n'
import { cx, type Tone } from '@renderer/ui'
import styles from './HoursValue.module.css'

export interface HoursValueProps {
  hc: Hc
  /** Decimals (default 2: "8.50"). */
  decimals?: 1 | 2
  /** Drop trailing zeros ("8.5", "7"). Avoid in columns - digits stop lining up. */
  trimZeros?: boolean
  /** "+1.25" for positive values (balances, deltas). */
  showPlus?: boolean
  /** Append " h". */
  unit?: boolean
  /** Colour by sign: positive green, negative red, zero neutral (balances). */
  toneBySign?: boolean
  /** Fixed colour instead (e.g. 'warning' for hours still to assign). */
  tone?: Tone
  /** Show zero in a faint colour so non-zero values stand out (default true). */
  dimZero?: boolean
  /** Text for zero instead of "0.00", e.g. "–" in sparse tables. */
  zeroText?: string
  className?: string
  title?: string
}

/**
 * The one way to display an Hc value: tabular digits, a real minus sign,
 * consistent decimals, the decimal separator of the UI language. Use it everywhere hours are shown, including inside
 * StatTile values and table cells.
 */
export function HoursValue({
  hc,
  decimals = 2,
  trimZeros,
  showPlus,
  unit,
  toneBySign,
  tone,
  dimZero = true,
  zeroText,
  className,
  title
}: HoursValueProps) {
  const fmt = useFormat()
  const isZero = hc === 0
  const text =
    isZero && zeroText !== undefined
      ? zeroText
      : fmt.hours(hc, { decimals, trimZeros, showPlus }).replace(/^-/, '−')
  const signTone: Tone | undefined = toneBySign
    ? hc > 0
      ? 'success'
      : hc < 0
        ? 'danger'
        : undefined
    : undefined
  const finalTone = tone ?? signTone
  return (
    <span
      className={cx(
        styles.value,
        finalTone && styles[finalTone],
        isZero && dimZero && !tone && styles.zero,
        className
      )}
      title={title}
    >
      {text}
      {unit && <span className={styles.unit}>{' h'}</span>}
    </span>
  )
}
