import { Moon, PanelLeftClose, PanelLeftOpen, Redo2, Sun, Undo2 } from 'lucide-react'
import { updateUi, useSettings, useUndoRedo } from '@renderer/data'
import { SaveIndicator } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { IconButton, cx } from '@renderer/ui'
import { useSystemIsDark } from '../theme'
import { shownTheme, toggledTheme } from '../themeToggle'
import { LanguageMenu } from './LanguageMenu'
import styles from './Sidebar.module.css'

/** The icon shows the theme on screen now (sun = light, moon = dark). */
const THEME_ICON = { light: Sun, dark: Moon }

export interface SidebarFooterProps {
  collapsed: boolean
  onCollapsedChange: (collapsed: boolean) => void
}

/** Save status, undo/redo, theme switch, language menu and the collapse button. */
export function SidebarFooter({ collapsed, onCollapsedChange }: SidebarFooterProps) {
  const { canUndo, canRedo, undoLabel, redoLabel, undo, redo } = useUndoRedo()
  const theme = useSettings().ui.theme
  const t = useT()
  const systemIsDark = useSystemIsDark()
  const shown = shownTheme(theme, systemIsDark)
  const next = toggledTheme(theme, systemIsDark)
  const tip = collapsed ? 'right' : 'top'
  return (
    <div className={cx(styles.footer, collapsed && styles.footerCollapsed)}>
      <SaveIndicator compact={collapsed} className={styles.save} />
      <div className={styles.tools}>
        <IconButton
          icon={Undo2}
          label={
            undoLabel
              ? t('shell.undoAction', { action: t(`undo.${undoLabel}`) })
              : t('shell.nothingToUndo')
          }
          shortcut="Ctrl+Z"
          disabled={!canUndo}
          onClick={() => undo()}
          size="sm"
          tooltipPlacement={tip}
        />
        <IconButton
          icon={Redo2}
          label={
            redoLabel
              ? t('shell.redoAction', { action: t(`undo.${redoLabel}`) })
              : t('shell.nothingToRedo')
          }
          shortcut="Ctrl+Y"
          disabled={!canRedo}
          onClick={() => redo()}
          size="sm"
          tooltipPlacement={tip}
        />
        <IconButton
          icon={THEME_ICON[shown]}
          label={t(theme === 'system' ? 'shell.themeLabelSystem' : 'shell.themeLabel', {
            current: t(`shell.themes.${shown}`),
            next: t(`shell.themes.${next}`)
          })}
          onClick={() => updateUi({ theme: next })}
          size="sm"
          tooltipPlacement={tip}
        />
        <LanguageMenu tooltipPlacement={tip} />
        <IconButton
          icon={collapsed ? PanelLeftOpen : PanelLeftClose}
          label={collapsed ? t('shell.expandSidebar') : t('shell.collapseSidebar')}
          onClick={() => onCollapsedChange(!collapsed)}
          size="sm"
          tooltipPlacement={tip}
          className={collapsed ? undefined : styles.collapseButton}
        />
      </div>
    </div>
  )
}
