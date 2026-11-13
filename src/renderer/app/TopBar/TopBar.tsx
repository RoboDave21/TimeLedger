import type { Ref } from 'react'
import { isBrowserPreview } from '@renderer/data'
import { Badge } from '@renderer/ui'
import { useNav } from '../navStore'
import { getView } from '../views'
import { StatusChips } from './StatusChips'
import styles from './TopBar.module.css'

export interface TopBarProps {
  /** Receives the element views portal their controls into (see TopBarActions). */
  slotRef: Ref<HTMLDivElement>
}

/** Bar above every view: title, the view's own controls, and the status chips. */
export function TopBar({ slotRef }: TopBarProps) {
  const view = getView(useNav((s) => s.view))
  return (
    <header className={styles.bar}>
      <h1 className={styles.title}>{view.label}</h1>
      {isBrowserPreview() && (
        <Badge tone="neutral" title="Browser preview: demo data, kept only in this browser">
          Demo data
        </Badge>
      )}
      <div ref={slotRef} className={styles.slot} />
      <StatusChips />
    </header>
  )
}
