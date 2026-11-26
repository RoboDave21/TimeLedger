/**
 * One block of the Insights screen: a card whose header holds the title, a
 * short muted subtitle ("per month") and an ⓘ that explains the block on
 * hover and keyboard focus - the explanation sentence no longer pushes the
 * content down, so blocks side by side start at the same height.
 */
import type { ReactNode } from 'react'
import { Info } from 'lucide-react'
import { Card, cx, Tooltip } from '@renderer/ui'
import styles from './Block.module.css'

export interface BlockProps {
  title: string
  subtitle?: ReactNode
  /** What the block shows and how to read it, one or two sentences (the ⓘ tooltip). */
  info: string
  actions?: ReactNode
  className?: string
  children: ReactNode
}

export function Block({ title, subtitle, info, actions, className, children }: BlockProps) {
  return (
    <Card
      className={cx(styles.block, className)}
      title={
        <span className={styles.heading}>
          {title}
          {subtitle != null && <span className={styles.subtitle}>{subtitle}</span>}
          <InfoTip text={info} />
        </span>
      }
      actions={actions}
    >
      {children}
    </Card>
  )
}

/** The ⓘ next to a block title; its text is also the button's accessible name. */
export function InfoTip({ text }: { text: string }) {
  return (
    <Tooltip content={text} describe={false} placement="bottom">
      <button type="button" className={styles.info} aria-label={text}>
        <Info size={14} aria-hidden />
      </button>
    </Tooltip>
  )
}
