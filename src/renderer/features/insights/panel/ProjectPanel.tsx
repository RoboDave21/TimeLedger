/**
 * Side panel of one project in the period: its total, share and days with
 * hours, for a project with sub-positions its hours per sub-position, its
 * hours per month from its first month with hours (always
 * months, also when the charts show weeks), and a button that opens the
 * project in the Projects screen.
 */
import { goTo } from '@renderer/app/navStore'
import type { Category } from '@shared/types'
import { CategoryDot, HoursValue, useProjectColors } from '@renderer/common'
import { categoryDisplayName, useFormat, useLanguage, useT } from '@renderer/i18n'
import { Badge, Button, Drawer } from '@renderer/ui'
import { Archive, FolderOpen } from 'lucide-react'
import { BarList } from '../charts/BarList'
import { categoryColor, projectChartColor } from '../charts/chartTheme'
import { projectSeries } from '../logic/buckets'
import type { InsightsModel } from '../logic/insightsModel'
import { openProjectPanel } from '../state/insightsUi'
import { SubPositionSplit } from './SubPositionSplit'
import styles from './ProjectPanel.module.css'
import { projectName } from '@shared/projects'

export interface ProjectPanelProps {
  model: InsightsModel
  projectId: string | null
  categoriesById: Map<string, Category>
}

export function ProjectPanel({ model, projectId, categoriesById }: ProjectPanelProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const colors = useProjectColors()
  const row = model.projects.find((p) => p.projectId === projectId)
  const close = (): void => openProjectPanel(null)
  if (!row) return null

  const name = row.project ? projectName(row.project) : t('common.unknownProject')
  const category = categoriesById.get(row.categoryId)
  const color = projectChartColor(row.projectId, colors)
  // From the project's first month with hours on (a project started in July
  // does not need January to June).
  const series = projectSeries(model.months, row.projectId)
  const first = series.findIndex((m) => m.hc > 0)
  const months = first > 0 ? series.slice(first) : series

  return (
    <Drawer
      open
      onClose={close}
      className={styles.panel}
      title={name}
      subtitle={
        <span className={styles.subtitle}>
          <CategoryDot color={categoryColor(row.categoryId, categoriesById)} />
          {category ? categoryDisplayName(category, lang) : t('insights.noCategory')}
          {row.project?.code && <span className={styles.code}>{row.project.code}</span>}
        </span>
      }
      footer={
        row.project && (
          <Button
            icon={FolderOpen}
            onClick={() => {
              close()
              goTo('projects', { projectId: row.projectId })
            }}
          >
            {t('insights.panel.openInProjects')}
          </Button>
        )
      }
    >
      {row.archived && (
        <Badge icon={Archive} className={styles.badge}>
          {t('insights.panel.archived')}
        </Badge>
      )}
      <dl className={styles.figures}>
        <div>
          <dt>{t('insights.panel.total')}</dt>
          <dd>
            <HoursValue hc={row.hc} trimZeros unit dimZero={false} />
          </dd>
        </div>
        <div>
          <dt>{t('insights.panel.share')}</dt>
          <dd className="num">{row.sharePct === null ? '' : fmt.percent(row.sharePct)}</dd>
        </div>
        <div>
          <dt>{t('insights.panel.days')}</dt>
          <dd className="num">{row.days}</dd>
        </div>
      </dl>
      <SubPositionSplit project={row.project} range={model.range} totalHc={row.hc} color={color} />
      <h4 className={styles.heading}>{t('insights.panel.hoursPerMonth')}</h4>
      <BarList
        label={t('insights.panel.hoursPerMonth')}
        items={months.map(({ bucket, hc }) => ({
          key: bucket.key,
          label: fmt.monthYear(bucket.year, bucket.index),
          hc,
          sharePct: null,
          color
        }))}
      />
    </Drawer>
  )
}
