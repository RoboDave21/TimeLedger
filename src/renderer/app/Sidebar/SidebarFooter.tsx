import { Monitor, Moon, PanelLeftClose, PanelLeftOpen, Redo2, Sun, Undo2 } from 'lucide-react'
import { updateUi, useSettings, useUndoRedo } from '@renderer/data'
import { SaveIndicator } from '@renderer/common'
import { IconButton, cx } from '@renderer/ui'
import { nextTheme } from '../theme'
import styles from './Sidebar.module.css'

const THEME_ICON = { system: Monitor, light: Sun, dark: Moon }
const THEME_NAME = { system: 'System', light: 'Light', dark: 'Dark' }

export interface SidebarFooterProps {
  collapsed: boolean
  onCollapsedChange: (collapsed: boolean) => void
}

/** Save status, undo/redo, theme switch and the collapse button. */
export function SidebarFooter({ collapsed, onCollapsedChange }: SidebarFooterProps) {
  const { canUndo, canRedo, undoLabel, redoLabel, undo, redo } = useUndoRedo()
  const theme = useSettings().ui.theme
  const next = nextTheme(theme)
  const tip = collapsed ? 'right' : 'top'
  return (
    <div className={cx(styles.footer, collapsed && styles.footerCollapsed)}>
      <SaveIndicator compact={collapsed} className={styles.save} />
      <div className={styles.tools}>
        <IconButton
          icon={Undo2}
          label={undoLabel ? `Undo: ${undoLabel}` : 'Nothing to undo'}
          shortcut="Ctrl+Z"
          disabled={!canUndo}
          onClick={() => undo()}
          size="sm"
          tooltipPlacement={tip}
        />
        <IconButton
          icon={Redo2}
          label={redoLabel ? `Redo: ${redoLabel}` : 'Nothing to redo'}
          shortcut="Ctrl+Y"
          disabled={!canRedo}
          onClick={() => redo()}
          size="sm"
          tooltipPlacement={tip}
        />
        <IconButton
          icon={THEME_ICON[theme]}
          label={`Theme: ${THEME_NAME[theme]} (click for ${THEME_NAME[next]})`}
          onClick={() => updateUi({ theme: next })}
          size="sm"
          tooltipPlacement={tip}
        />
        <IconButton
          icon={collapsed ? PanelLeftOpen : PanelLeftClose}
          label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={() => onCollapsedChange(!collapsed)}
          size="sm"
          tooltipPlacement={tip}
          className={collapsed ? undefined : styles.collapseButton}
        />
      </div>
    </div>
  )
}
