/**
 * The category filter in the Projects top bar: a button "All categories ▾"
 * that opens a normal drop-down menu - "All categories", one tickable entry
 * per category (colour dot, number of projects under the other filters),
 * then "Edit categories…" (the categories dialog). Several categories can be
 * ticked; the menu stays open while ticking. The button names the choice:
 * "All categories", one category's name, or "2 categories".
 */
import { useMemo } from 'react'
import { ChevronDown, FolderTree, Pencil } from 'lucide-react'
import { useCategories, useProjects } from '@renderer/data'
import { categoryDisplayName, useLanguage, useT } from '@renderer/i18n'
import { Button, DropdownMenu, Tooltip, cx, type MenuEntry } from '@renderer/ui'
import {
  activeCategoryKeys,
  categoryFilterEntries,
  toggleCategoryKey
} from './logic/categoryFilter'
import { setCategoryKeys, useProjectsUi } from './state/projectsUi'
import styles from './ProjectsView.module.css'

export function CategoryFilter({ onEditCategories }: { onEditCategories: () => void }) {
  const t = useT()
  const language = useLanguage()
  const projects = useProjects()
  const categories = useCategories()
  const filter = useProjectsUi((s) => s.filter)
  const query = useProjectsUi((s) => s.query)
  const chosen = useProjectsUi((s) => s.categoryKeys)
  const active = useMemo(() => activeCategoryKeys(chosen, categories), [chosen, categories])
  const entries = useMemo(
    () => categoryFilterEntries({ projects, categories, filter, query, chosen: active }),
    [projects, categories, filter, query, active]
  )

  const nameOf = (key: string): string => {
    const category = categories.find((c) => c.id === key)
    return category ? categoryDisplayName(category, language) : t('projects.noCategory')
  }
  const [onlyKey] = [...active]
  const label =
    active.size === 0
      ? t('projects.categoryFilter.all')
      : active.size === 1 && onlyKey !== undefined
        ? nameOf(onlyKey)
        : t('projects.categoryFilter.several', { count: active.size })

  const items: MenuEntry[] = [
    {
      label: t('projects.categoryFilter.all'),
      checked: active.size === 0,
      onSelect: () => setCategoryKeys(new Set<string>())
    },
    { type: 'separator' },
    ...entries.map(
      (e): MenuEntry => ({
        label: nameOf(e.key),
        dot: e.category?.color ?? 'var(--color-text-subtle)',
        detail: String(e.count),
        checked: active.has(e.key),
        onSelect: () => setCategoryKeys(toggleCategoryKey(active, e.key))
      })
    ),
    { type: 'separator' },
    { label: t('projects.categoryFilter.edit'), icon: Pencil, onSelect: onEditCategories }
  ]

  const tip = t('projects.categoryFilter.label', { current: label })
  return (
    <DropdownMenu
      items={items}
      placement="bottom-start"
      aria-label={t('projects.categoryFilter.menu')}
      trigger={(p) => (
        <Tooltip content={tip}>
          <Button
            {...p}
            size="sm"
            icon={FolderTree}
            iconEnd={ChevronDown}
            aria-label={tip}
            className={cx(styles.categoryFilter, active.size > 0 && styles.categoryFilterOn)}
          >
            <span className={cx(styles.categoryLabel, active.size === 0 && styles.categoryIdle)}>
              {label}
            </span>
          </Button>
        </Tooltip>
      )}
    />
  )
}
