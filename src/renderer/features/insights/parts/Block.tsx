/**
 * One block of the Insights screen: a card with a plain-language title and
 * a short explanation that wraps (a card subtitle would be cut off in the
 * narrow half-width blocks, especially in German).
 */
import type { ReactNode } from 'react'
import { Card } from '@renderer/ui'
import styles from './Block.module.css'

export interface BlockProps {
  title: string
  /** What the block shows and how to read it, one sentence. */
  lead: string
  actions?: ReactNode
  children: ReactNode
}

export function Block({ title, lead, actions, children }: BlockProps) {
  return (
    <Card title={title} actions={actions}>
      <p className={styles.lead}>{lead}</p>
      {children}
    </Card>
  )
}
