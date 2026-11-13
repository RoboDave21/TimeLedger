/**
 * "Top projects": the ten projects with the most hours as bars (category
 * colour, name with the code muted, hours, share). A click opens the
 * project's side panel; "All projects" scrolls to the table.
 */
import type { Category } from '@shared/types'
import { CategoryDot } from '@renderer/common'
import { useFormat, useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { BarList, type BarListItem } from '../charts/BarList'
import { categoryColor } from '../charts/chartTheme'
import type { InsightsModel } from '../logic/insightsModel'
import { Block } from '../parts/Block'
import { openProjectPanel } from '../state/insightsUi'
import styles from './blocks.module.css'

const TOP_COUNT = 10

export interface TopProjectsProps {
  model: InsightsModel
  categoriesById: Map<string, Category>
  onShowAll: () => void
}

export function TopProjects({ model, categoriesById, onShowAll }: TopProjectsProps) {
  const t = useT()
  const fmt = useFormat()
  const top = model.projects.slice(0, TOP_COUNT)
  const more = model.projects.length - top.length

  const items: BarListItem[] = top.map((p) => {
    const name = p.project?.name ?? t('common.unknownProject')
    const color = categoryColor(p.categoryId, categoriesById)
    return {
      key: p.projectId,
      label: (
        <>
          <CategoryDot color={color} />
          <span className={styles.name}>{name}</span>
          {p.project?.code && <span className={styles.code}>{p.project.code}</span>}
        </>
      ),
      title: p.project?.code ? `${name} ${p.project.code}` : name,
      hc: p.hc,
      sharePct: p.sharePct,
      color,
      actionLabel: `${t('insights.table.openProject', { name })} (${fmt.hours(p.hc, { trimZeros: true, unit: true })})`,
      onClick: () => openProjectPanel(p.projectId)
    }
  })

  return (
    <Block
      title={t('insights.topProjects.title')}
      lead={t('insights.topProjects.subtitle')}
      actions={
        <Button size="sm" variant="ghost" onClick={onShowAll}>
          {t('insights.topProjects.allProjects')}
        </Button>
      }
    >
      <BarList items={items} label={t('insights.topProjects.title')} />
      {more > 0 && (
        <p className={styles.more}>{t('insights.topProjects.more', { count: String(more) })}</p>
      )}
    </Block>
  )
}
