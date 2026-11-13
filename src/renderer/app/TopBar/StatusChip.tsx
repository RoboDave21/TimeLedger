import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Tooltip, cx, type Tone } from '@renderer/ui'
import styles from './TopBar.module.css'

export interface StatusChipProps {
  label: string
  value: ReactNode
  tone?: Tone
  icon?: LucideIcon
  tooltip: string
  /** Makes the chip a button. */
  onClick?: () => void
}

/** One compact "label value" figure in the top bar. */
export function StatusChip({
  label,
  value,
  tone = 'neutral',
  icon: Icon,
  tooltip,
  onClick
}: StatusChipProps) {
  const content = (
    <>
      <span className={styles.chipLabel}>{label}</span>
      <span className={styles.chipValue}>
        {Icon && <Icon size={14} aria-hidden />}
        {value}
      </span>
    </>
  )
  return (
    <Tooltip content={tooltip} placement="bottom-end">
      {onClick ? (
        <button
          type="button"
          className={cx(styles.chip, styles[tone], styles.chipButton)}
          onClick={onClick}
        >
          {content}
        </button>
      ) : (
        <div className={cx(styles.chip, styles[tone])} tabIndex={0}>
          {content}
        </div>
      )}
    </Tooltip>
  )
}
