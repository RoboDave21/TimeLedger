import { Check, Plus } from 'lucide-react'
import { fullReceiver, isUnnamed, projectName } from '@shared/projects'
import { setProjectStatus, useCategories, useCategoriesById, useProjects } from '@renderer/data'
import { useLanguage, useT } from '@renderer/i18n'
import type { ComboboxFooterAction, ComboboxGroup } from '@renderer/ui'
import { cx } from '@renderer/ui'
import { useProjectColors } from '../ProjectColor/projectColor'
import { CategoryDot } from '../ProjectLabel/CategoryDot'
import { buildProjectGroups, type PickerItem } from './projectGroups'
import styles from './ProjectPicker.module.css'

/** Options shared by ProjectPicker (popover) and ProjectPickerPanel (inline). */
export interface ProjectPickerOptions {
  /**
   * Called with the picked target key: a project id, or project id +
   * sub-position id (`targetKey` in @shared/projects). A project with
   * sub-positions is always picked by one of them.
   */
  onSelect: (key: string) => void
  /** Target keys for the "Recent" group, e.g. from recentTargetKeys. */
  recentIds?: string[]
  /** Target keys to hide (e.g. already in the week's rows). */
  excludeIds?: string[]
  includeArchived?: boolean
  /**
   * A search also finds archived projects (default on); picking one makes it
   * active again (one undo step).
   */
  searchArchived?: boolean
  /** Leave out the "Pinned" group (default: shown). */
  hidePinned?: boolean
  /** When set and nothing matches, offers "Create project "<query>"". */
  onCreate?: (query: string) => void
  placeholder?: string
  /**
   * The target chosen now (changing a row's project): shown in a "Now" group
   * on top with a check mark, not pickable, and left out of the other groups.
   */
  currentKey?: string
  /** A short quiet note at the end of a row, e.g. "already in this week". */
  noteFor?: (key: string) => string | undefined
}

/** Builds the Combobox props (groups, rows, footer) for picking a project or sub-position. */
export function useProjectPickerModel(opts: ProjectPickerOptions) {
  const projects = useProjects()
  const categories = useCategories()
  const categoriesById = useCategoriesById()
  const colors = useProjectColors()
  const { onCreate } = opts
  const language = useLanguage()
  const t = useT()

  const getGroups = (query: string): ComboboxGroup<PickerItem>[] =>
    buildProjectGroups({
      projects,
      categories,
      query,
      recentIds: opts.recentIds,
      excludeIds: opts.excludeIds,
      includeArchived: opts.includeArchived,
      currentKey: opts.currentKey,
      searchArchived: opts.searchArchived ?? true,
      hidePinned: opts.hidePinned,
      language
    })

  const renderItem = (item: PickerItem) => {
    const p = item.project
    const archived = p.status === 'archived'
    const dot = <CategoryDot category={categoriesById.get(p.categoryId)} color={colors.get(p.id)} />
    const archivedMark = archived && (
      <span className={styles.archived}>{t('ui.projects.archived')}</span>
    )
    const note = item.kind !== 'heading' && opts.noteFor?.(item.key)
    const end = (
      <>
        {note && <span className={styles.note}>{note}</span>}
        {item.kind !== 'heading' && item.current && (
          <Check size={14} className={styles.check} aria-hidden />
        )}
      </>
    )
    if (item.kind === 'sub' && !item.alone) {
      return (
        <span className={cx(styles.row, styles.subRow)}>
          <span className={styles.name}>{item.sub.name}</span>
          <span className={styles.code}>{item.sub.ending}</span>
          {end}
        </span>
      )
    }
    return (
      <span
        className={cx(
          styles.row,
          item.kind === 'heading' && styles.heading,
          item.kind !== 'heading' && item.current && styles.current
        )}
      >
        {dot}
        <span className={archived || isUnnamed(p) ? styles.nameArchived : styles.name}>
          {projectName(p)}
          {item.kind === 'sub' && <span className={styles.subName}> · {item.sub.name}</span>}
        </span>
        {archivedMark}
        {(item.kind === 'sub' || !isUnnamed(p)) && (
          <span className={styles.code}>
            {item.kind === 'sub' ? fullReceiver(p, item.sub) : p.code}
          </span>
        )}
        {end}
      </span>
    )
  }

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

  const onSelect = (item: PickerItem): void => {
    if (item.kind === 'heading' || item.current) return
    // An archived project found by the search becomes active again when picked.
    if (item.project.status === 'archived') setProjectStatus(item.project.id, 'active')
    opts.onSelect(item.key)
  }

  return {
    getGroups,
    getKey: (item: PickerItem) => item.key,
    renderItem,
    onSelect,
    isHeading: (item: PickerItem) => item.kind === 'heading' || item.current === true,
    footerAction,
    placeholder: opts.placeholder ?? t('ui.projects.search'),
    emptyText: t('ui.projects.noMatch'),
    'aria-label': t('ui.projects.listLabel')
  }
}
