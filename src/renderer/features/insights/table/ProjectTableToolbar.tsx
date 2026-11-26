/**
 * Controls above the project table: search, category filter and "Export
 * CSV" (the visible rows, through the data layer's save-file action).
 */
import { Download, Search } from 'lucide-react'
import type { Category } from '@shared/types'
import { saveTextFile, errorMessage } from '@renderer/data'
import { categoryDisplayName, useLanguage, useT } from '@renderer/i18n'
import { Button, Select, TextInput, toast } from '@renderer/ui'
import { projectsCsv } from '../logic/csv'
import type { InsightsModel, ProjectRow } from '../logic/insightsModel'
import { NO_CATEGORY } from '../logic/categories'
import { setCategoryFilter, setQuery, useInsightsUi } from '../state/insightsUi'
import styles from './ProjectTable.module.css'

/** Select value for "all categories" (category ids are never empty strings of this form). */
const ALL = '*'

export interface ProjectTableToolbarProps {
  model: InsightsModel
  rows: ProjectRow[]
  categories: Category[]
  nameOf: (r: ProjectRow) => string
  categoryName: (categoryId: string) => string
}

export function ProjectTableToolbar({
  model,
  rows,
  categories,
  nameOf,
  categoryName
}: ProjectTableToolbarProps) {
  const t = useT()
  const lang = useLanguage()
  const categoryId = useInsightsUi((s) => s.categoryId)
  const query = useInsightsUi((s) => s.query)

  // Only categories that have projects in the period (plus the active filter).
  const used = new Set(model.projects.map((p) => p.categoryId))
  const options = [
    { value: ALL, label: t('insights.table.allCategories') },
    ...categories
      .filter((c) => used.has(c.id) || c.id === categoryId)
      .map((c) => ({ value: c.id, label: categoryDisplayName(c, lang), dot: c.color })),
    ...(used.has(NO_CATEGORY) ? [{ value: NO_CATEGORY, label: t('insights.noCategory') }] : [])
  ]

  const exportCsv = async (): Promise<void> => {
    const content = projectsCsv(lang, rows, nameOf, categoryName)
    const name = t('insights.table.fileName', { from: model.range.from, to: model.range.to })
    try {
      const saved = await saveTextFile(name, content)
      if (saved) toast.success(t('insights.table.exported', { file: saved }))
    } catch (err) {
      toast.error(t('insights.table.exportFailed', { error: errorMessage(err) }))
    }
  }

  return (
    <div className={styles.toolbar}>
      <TextInput
        size="sm"
        icon={Search}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('insights.table.search')}
        aria-label={t('insights.table.search')}
        className={styles.search}
      />
      <Select
        size="sm"
        aria-label={t('insights.table.categoryFilter')}
        value={categoryId ?? ALL}
        onChange={(v) => setCategoryFilter(v === ALL ? null : v)}
        options={options}
        className={styles.categorySelect}
      />
      <span className={styles.toolbarSpacer} />
      <Button size="sm" icon={Download} onClick={exportCsv} disabled={rows.length === 0}>
        {t('insights.table.exportCsv')}
      </Button>
    </div>
  )
}
