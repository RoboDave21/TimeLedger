/**
 * "All projects": every project with hours in the period (archived ones
 * marked), filtered by category and search words, sortable by every column,
 * with a total line for the visible rows and a CSV export of exactly those
 * rows. The hours carry a bar in the project colour, measured against the
 * largest visible row (after filter and search), so the biggest projects
 * stand out at a glance. A click on a row opens the project's side panel.
 */
import { useMemo } from 'react'
import { Archive } from 'lucide-react'
import type { Category } from '@shared/types'
import { CategoryDot, HoursValue, useProjectColors } from '@renderer/common'
import { categoryDisplayName, useFormat, useLanguage, useT } from '@renderer/i18n'
import { Card, queryWords, SplitBar, Table, Td, Tr } from '@renderer/ui'
import { projectChartColor } from '../charts/chartTheme'
import type { InsightsModel, ProjectRow } from '../logic/insightsModel'
import { filterRows, sortRows, tableTotals } from '../logic/projectTable'
import { openProjectPanel, useInsightsUi } from '../state/insightsUi'
import { ProjectTableToolbar } from './ProjectTableToolbar'
import { SortableTh } from './SortableTh'
import styles from './ProjectTable.module.css'
import { projectName } from '@shared/projects'

export interface ProjectTableProps {
  model: InsightsModel
  categories: Category[]
  categoriesById: Map<string, Category>
}

export function ProjectTable({ model, categories, categoriesById }: ProjectTableProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const colors = useProjectColors()
  const { categoryId, query, sort, panelProjectId } = useInsightsUi()

  const unknown = t('common.unknownProject')
  const nameOf = (r: ProjectRow): string => (r.project ? projectName(r.project) : unknown)
  const categoryName = (id: string): string => {
    const c = categoriesById.get(id)
    return c ? categoryDisplayName(c, lang) : t('insights.noCategory')
  }
  const rows = useMemo(() => {
    const rank = new Map(categories.map((c, i) => [c.id, i]))
    const visible = filterRows(model.projects, { categoryId, words: queryWords(query) })
    const name = (r: ProjectRow): string => (r.project ? projectName(r.project) : unknown)
    return sortRows(visible, sort, name, (id) => rank.get(id) ?? categories.length)
  }, [model.projects, categoryId, query, sort, categories, unknown])
  const totals = tableTotals(rows, model.total.workedHc)
  const maxHc = Math.max(1, ...rows.map((r) => r.hc))
  // Within one year the year adds nothing (and costs a column's width).
  const oneYear = model.range.from.slice(0, 4) === model.range.to.slice(0, 4)
  const date = (d: string): string => (oneYear ? fmt.dayAndMonth(d) : fmt.dayMonthYear(d))

  return (
    <Card
      title={t('insights.table.title')}
      subtitle={t('insights.table.subtitle')}
      padding="none"
      className={styles.card}
    >
      <ProjectTableToolbar
        model={model}
        rows={rows}
        categories={categories}
        nameOf={nameOf}
        categoryName={categoryName}
      />
      {rows.length === 0 ? (
        <p className={styles.noMatch}>{t('insights.table.noMatch')}</p>
      ) : (
        <Table className={styles.table}>
          <thead>
            <tr>
              <SortableTh column="name" label={t('insights.table.project')} sort={sort} />
              <SortableTh column="category" label={t('insights.table.category')} sort={sort} />
              <SortableTh column="code" label={t('insights.table.code')} sort={sort} />
              <SortableTh column="hours" label={t('insights.table.hours')} sort={sort} numeric />
              <SortableTh column="share" label={t('insights.table.share')} sort={sort} numeric />
              <SortableTh column="days" label={t('insights.table.days')} sort={sort} numeric />
              <SortableTh column="first" label={t('insights.table.first')} sort={sort} numeric />
              <SortableTh column="last" label={t('insights.table.last')} sort={sort} numeric />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <Tr
                key={r.projectId}
                selected={panelProjectId === r.projectId}
                onClick={() => openProjectPanel(r.projectId)}
              >
                <Td className={styles.nameCell}>
                  <button
                    type="button"
                    className={styles.nameButton}
                    onClick={(e) => {
                      e.stopPropagation()
                      openProjectPanel(r.projectId)
                    }}
                    aria-label={t('insights.table.openProject', { name: nameOf(r) })}
                  >
                    <CategoryDot color={projectChartColor(r.projectId, colors)} />
                    <span className={r.archived ? styles.archivedName : styles.name}>
                      {nameOf(r)}
                    </span>
                  </button>
                  {r.archived && (
                    <span className={styles.archived}>
                      <Archive size={12} aria-hidden />
                      {t('insights.table.archived')}
                    </span>
                  )}
                </Td>
                <Td muted>{categoryName(r.categoryId)}</Td>
                <Td muted className="code">
                  {r.project?.code}
                </Td>
                <Td numeric>
                  <span className={styles.hours}>
                    <SplitBar
                      total={maxHc}
                      segments={[
                        {
                          key: r.projectId,
                          value: r.hc,
                          color: projectChartColor(r.projectId, colors)
                        }
                      ]}
                      className={styles.hoursBar}
                    />
                    <HoursValue hc={r.hc} className={styles.hoursValue} />
                  </span>
                </Td>
                <Td numeric muted>
                  {r.sharePct === null ? '' : fmt.percent(r.sharePct)}
                </Td>
                <Td numeric>{r.days}</Td>
                <Td numeric muted>
                  {date(r.first)}
                </Td>
                <Td numeric muted>
                  {date(r.last)}
                </Td>
              </Tr>
            ))}
            <Tr total>
              <Td colSpan={3}>{t('insights.table.totalOf', { count: String(rows.length) })}</Td>
              <Td numeric>
                <HoursValue hc={totals.hc} dimZero={false} />
              </Td>
              <Td numeric>{totals.sharePct === null ? '' : fmt.percent(totals.sharePct)}</Td>
              <Td colSpan={3} />
            </Tr>
          </tbody>
        </Table>
      )}
    </Card>
  )
}
