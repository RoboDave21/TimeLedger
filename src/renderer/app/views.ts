import type { ComponentType } from 'react'
import {
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  Component,
  FolderKanban,
  Import,
  Receipt,
  Settings,
  type LucideIcon
} from 'lucide-react'
import { isBrowserPreview } from '@renderer/data'
import type { MessageKey } from '@renderer/i18n'
import { BookingView } from '@renderer/features/booking/BookingView'
import { GalleryView } from '@renderer/features/gallery/GalleryView'
import { CheckView } from '@renderer/features/importer/CheckView'
import { ImportView } from '@renderer/features/importer/ImportView'
import { InsightsView } from '@renderer/features/insights/InsightsView'
import { ProjectsView } from '@renderer/features/projects/ProjectsView'
import { SettingsView } from '@renderer/features/settings/SettingsView'
import { TimesheetView } from '@renderer/features/timesheet/TimesheetView'
import type { ViewId } from './navStore'

/**
 * The view registry: the ONE place where screens are registered. The sidebar,
 * the top bar title and the Ctrl+1..7 shortcuts are all built from this list.
 * To add a screen: create features/<name>/<Name>View.tsx and add a line here
 * (and its id to ViewId in navStore.ts). See docs/features/app-shell.md.
 */

export interface ViewDef {
  id: ViewId
  /** Dictionary key of the view's name (sidebar, title, tooltips). */
  labelKey: MessageKey
  icon: LucideIcon
  component: ComponentType
  /** Keyboard shortcut, e.g. "Ctrl+1" (handled in shortcuts.ts, shown in tooltips). */
  shortcut?: string
  /** Shown only in development and the browser preview. */
  devOnly?: boolean
  /** The view draws edge to edge; otherwise the content area adds page padding. */
  fullBleed?: boolean
  /**
   * The view restores the content area's scroll position itself (per Back /
   * Forward entry); otherwise the shell keeps it per screen (useContentScroll).
   */
  ownScroll?: boolean
}

export const VIEWS: ViewDef[] = [
  {
    id: 'timesheet',
    labelKey: 'shell.views.timesheet',
    icon: CalendarDays,
    component: TimesheetView,
    shortcut: 'Ctrl+1'
  },
  {
    id: 'booking',
    labelKey: 'shell.views.booking',
    icon: Receipt,
    component: BookingView,
    shortcut: 'Ctrl+2',
    ownScroll: true
  },
  {
    id: 'insights',
    labelKey: 'shell.views.insights',
    icon: ChartColumn,
    component: InsightsView,
    shortcut: 'Ctrl+3'
  },
  {
    id: 'projects',
    labelKey: 'shell.views.projects',
    icon: FolderKanban,
    component: ProjectsView,
    shortcut: 'Ctrl+4'
  },
  {
    id: 'import',
    labelKey: 'shell.views.import',
    icon: Import,
    component: ImportView,
    shortcut: 'Ctrl+5'
  },
  {
    id: 'check',
    labelKey: 'shell.views.check',
    icon: ClipboardCheck,
    component: CheckView,
    shortcut: 'Ctrl+6'
  },
  {
    id: 'settings',
    labelKey: 'shell.views.settings',
    icon: Settings,
    component: SettingsView,
    shortcut: 'Ctrl+7'
  },
  {
    id: 'gallery',
    labelKey: 'shell.views.gallery',
    icon: Component,
    component: GalleryView,
    devOnly: true
  }
]

/** Dev-only views are visible in `npm run dev` and the browser preview. */
export function showDevViews(): boolean {
  return import.meta.env.DEV || isBrowserPreview()
}

export function availableViews(): ViewDef[] {
  const dev = showDevViews()
  return VIEWS.filter((v) => dev || !v.devOnly)
}

export function getView(id: ViewId): ViewDef {
  return VIEWS.find((v) => v.id === id) ?? VIEWS[0]!
}
