/**
 * In the project side panel: the project's hours of the period split by
 * sub-position (and "Project itself" for hours on the project directly).
 * Only shown for a project with sub-positions; the project's figures above
 * are the sum of these.
 */
import { useMemo } from 'react'
import { hasSubPositions, targetKey } from '@shared/projects'
import { sharePct, targetUsage } from '@shared/stats'
import type { DateRange, Hc, Project } from '@shared/types'
import { useAppStore } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { BarList } from '../charts/BarList'
import styles from './ProjectPanel.module.css'

export interface SubPositionSplitProps {
  project: Project | undefined
  range: DateRange
  totalHc: Hc
  color: string
}

export function SubPositionSplit({ project, range, totalHc, color }: SubPositionSplitProps) {
  const t = useT()
  const data = useAppStore((s) => s.data)
  const { days, weekAllocations } = data
  const usage = useMemo(() => targetUsage(data, range), [days, weekAllocations, range])
  if (!project || !hasSubPositions(project)) return null

  const share = (hc: Hc): number | null => sharePct(hc, totalHc)
  const items = (project.subPositions ?? []).map((s) => {
    const hc = usage.get(targetKey({ projectId: project.id, subPositionId: s.id }))?.totalHc ?? 0
    return { key: s.id, label: s.name, hc, sharePct: share(hc), color }
  })
  const own = usage.get(project.id)?.totalHc ?? 0
  if (own > 0) {
    items.push({
      key: '',
      label: t('subPositions.insights.projectItself'),
      hc: own,
      sharePct: share(own),
      color
    })
  }
  return (
    <>
      <h4 className={styles.heading}>{t('subPositions.insights.title')}</h4>
      <BarList label={t('subPositions.insights.title')} items={items} />
    </>
  )
}
