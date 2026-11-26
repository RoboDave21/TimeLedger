/** A label with an explanation on hover and keyboard focus (dotted underline). */
import type { ReactElement } from 'react'
import { Tooltip } from '@renderer/ui'
import styles from './TipLabel.module.css'

export function TipLabel({ label, tip }: { label: string; tip: ReactElement | string }) {
  return (
    <Tooltip content={tip} describe={false}>
      <span className={styles.tipLabel} tabIndex={0}>
        {label}
      </span>
    </Tooltip>
  )
}
