/**
 * The section list of the Settings screen: a vertical tab list (Up/Down,
 * Home/End move and select, the chosen section is remembered for the session).
 * "Updates" carries a dot while an update waits for its restart.
 */
import { useRef, type KeyboardEvent } from 'react'
import {
  CalendarClock,
  CalendarHeart,
  Clock,
  Database,
  Hourglass,
  Layers,
  Palmtree,
  Receipt,
  RefreshCw,
  SunMoon,
  UserRound,
  type LucideIcon
} from 'lucide-react'
import { UpdateDot } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import {
  SETTINGS_SECTIONS,
  showSection,
  useSettingsUi,
  type SettingsSectionId
} from './state/settingsUi'
import styles from './SettingsView.module.css'

const ICONS: Record<SettingsSectionId, LucideIcon> = {
  profile: UserRound,
  workingTime: CalendarClock,
  timeRules: Clock,
  flextime: Hourglass,
  vacation: Palmtree,
  holidays: CalendarHeart,
  booking: Receipt,
  subPositions: Layers,
  appearance: SunMoon,
  data: Database,
  updates: RefreshCw
}

export function SettingsNav() {
  const t = useT()
  const current = useSettingsUi((s) => s.section)
  const refs = useRef(new Map<SettingsSectionId, HTMLButtonElement>())

  const select = (id: SettingsSectionId): void => {
    showSection(id)
    refs.current.get(id)?.focus()
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    const i = SETTINGS_SECTIONS.indexOf(current)
    const n = SETTINGS_SECTIONS.length
    let next: number | null = null
    if (e.key === 'ArrowDown') next = (i + 1) % n
    else if (e.key === 'ArrowUp') next = (i - 1 + n) % n
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = n - 1
    if (next === null) return
    e.preventDefault()
    select(SETTINGS_SECTIONS[next])
  }

  return (
    <div
      className={styles.nav}
      role="tablist"
      aria-orientation="vertical"
      aria-label={t('settings.sectionsLabel')}
      onKeyDown={onKeyDown}
    >
      {SETTINGS_SECTIONS.map((id) => {
        const Icon = ICONS[id]
        const selected = id === current
        return (
          <button
            key={id}
            ref={(el) => {
              if (el) refs.current.set(id, el)
              else refs.current.delete(id)
            }}
            type="button"
            role="tab"
            id={`settings-tab-${id}`}
            aria-selected={selected}
            aria-controls={`settings-panel-${id}`}
            tabIndex={selected ? 0 : -1}
            className={cx(styles.navItem, selected && styles.navItemActive)}
            onClick={() => showSection(id)}
          >
            <Icon size={16} aria-hidden />
            <span>{t(`settings.sections.${id}`)}</span>
            {id === 'updates' && <UpdateDot className={styles.navDot} />}
          </button>
        )
      })}
    </div>
  )
}
