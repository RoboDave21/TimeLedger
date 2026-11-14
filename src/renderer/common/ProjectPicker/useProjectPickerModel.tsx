import { Plus } from 'lucide-react'
import type { Project } from '@shared/types'
import { useCategories, useCategoriesById, useProjects } from '@renderer/data'
import { useLanguage, useT } from '@renderer/i18n'
import type { ComboboxFooterAction, ComboboxGroup } from '@renderer/ui'
import { useProjectColors } from '../ProjectColor/projectColor'
import { CategoryDot } from '../ProjectLabel/CategoryDot'
import { buildProjectGroups } from './projectGroups'
import styles from './ProjectPicker.module.css'

/** Options shared by ProjectPicker (popover) and ProjectPickerPanel (inline). */
export interface ProjectPickerOptions {
  onSelect: (projectId: string) => void
  /** Ids for the "Recent" group, e.g. from useRecentProjectIds(date, 30). */
  recentIds?: string[]
  /** Projects to hide (e.g. already in the day's rows). */
  excludeIds?: string[]
  includeArchived?: boolean
  /** Leave out the "Pinned" group (default: shown). */
  hidePinned?: boolean
  /** When set and nothing matches, offers "Create project "<query>"". */
  onCreate?: (query: string) => void
  placeholder?: string
}

/** Builds the Combobox props (groups, rows, footer) for picking a project. */
export function useProjectPickerModel(opts: ProjectPickerOptions) {
  const projects = useProjects()
  const categories = useCategories()
  const categoriesById = useCategoriesById()
  const colors = useProjectColors()
  const { onCreate } = opts
  const language = useLanguage()
  const t = useT()

  const getGroups = (query: string): ComboboxGroup<Project>[] =>
    buildProjectGroups({
      projects,
      categories,
      query,
      recentIds: opts.recentIds,
      excludeIds: opts.excludeIds,
      includeArchived: opts.includeArchived,
      hidePinned: opts.hidePinned,
      language
    })

  const renderItem = (p: Project) => (
    <span className={styles.row}>
      <CategoryDot category={categoriesById.get(p.categoryId)} color={colors.get(p.id)} />
      <span className={p.status === 'archived' ? styles.nameArchived : styles.name}>{p.name}</span>
      {p.status === 'archived' && (
        <span className={styles.archived}>{t('ui.projects.archived')}</span>
      )}
      <span className={styles.code}>{p.code}</span>
    </span>
  )

  const footerAction = onCreate
    ? (query: string, count: number): ComboboxFooterAction | null => {
        const name = query.trim()
        if (!name || count > 0) return null
        return {
          label: t('ui.projects.create', { name }),
          icon: Plus,
          onSelect: () => onCreate(name)
        }
      }
    : undefined

  return {
    getGroups,
    getKey: (p: Project) => p.id,
    renderItem,
    onSelect: (p: Project) => opts.onSelect(p.id),
    footerAction,
    placeholder: opts.placeholder ?? t('ui.projects.search'),
    emptyText: t('ui.projects.noMatch'),
    'aria-label': t('ui.projects.listLabel')
  }
}
