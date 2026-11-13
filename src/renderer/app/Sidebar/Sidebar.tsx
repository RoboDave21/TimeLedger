import { useT } from '@renderer/i18n'
import { Tooltip, cx } from '@renderer/ui'
import { useNav } from '../navStore'
import { availableViews, type ViewDef } from '../views'
import { SidebarFooter } from './SidebarFooter'
import styles from './Sidebar.module.css'

export interface SidebarProps {
  collapsed: boolean
  onCollapsedChange: (collapsed: boolean) => void
}

/** Left navigation: app mark, the views from the registry, and the footer tools. */
export function Sidebar({ collapsed, onCollapsedChange }: SidebarProps) {
  const views = availableViews()
  const main = views.filter((v) => !v.devOnly)
  const dev = views.filter((v) => v.devOnly)
  const t = useT()
  return (
    <nav
      className={cx(styles.sidebar, collapsed && styles.collapsed)}
      aria-label={t('shell.mainNavigation')}
    >
      <div className={styles.brand}>
        <span className={styles.mark} aria-hidden>
          TL
        </span>
        {!collapsed && <span className={styles.name}>TimeLedger</span>}
      </div>
      <ul className={styles.list}>
        {main.map((v) => (
          <NavItem key={v.id} view={v} collapsed={collapsed} />
        ))}
      </ul>
      {dev.length > 0 && (
        <ul className={cx(styles.list, styles.devList)}>
          {dev.map((v) => (
            <NavItem key={v.id} view={v} collapsed={collapsed} />
          ))}
        </ul>
      )}
      <SidebarFooter collapsed={collapsed} onCollapsedChange={onCollapsedChange} />
    </nav>
  )
}

function NavItem({ view, collapsed }: { view: ViewDef; collapsed: boolean }) {
  const active = useNav((s) => s.view === view.id)
  const goTo = useNav((s) => s.goTo)
  const label = useT()(view.labelKey)
  const Icon = view.icon
  return (
    <li>
      <Tooltip
        content={label}
        shortcut={view.shortcut}
        placement="right"
        describe={false}
        disabled={!collapsed && !view.shortcut}
      >
        <button
          type="button"
          className={cx(styles.item, active && styles.active)}
          aria-current={active ? 'page' : undefined}
          aria-label={collapsed ? label : undefined}
          onClick={() => goTo(view.id)}
        >
          <Icon size={18} aria-hidden />
          {!collapsed && <span className={styles.label}>{label}</span>}
        </button>
      </Tooltip>
    </li>
  )
}
