/**
 * The Insights screen ("Auswertung"): for a chosen period (year, month or a
 * custom range; days after today never count) it answers how much was
 * worked, where the time went and how it developed. Figures on top, then
 * Hours over time, By category, Top projects, Overtime and flextime,
 * Weekdays, and the table of all projects with a side panel per project.
 * Docs: docs/features/insights.md.
 */
import { useEffect, useLayoutEffect, useRef } from 'react'
import { ChartColumn, CalendarClock } from 'lucide-react'
import { useNav, useNavSnapshot } from '@renderer/app/navStore'
import { useCategories, useCategoriesById, useProjectsById, useToday } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, EmptyState } from '@renderer/ui'
import { ByCategory } from './blocks/ByCategory'
import { HoursOverTime } from './blocks/HoursOverTime'
import { OvertimeFlextime } from './blocks/OvertimeFlextime'
import { TopProjects } from './blocks/TopProjects'
import { Weekdays } from './blocks/Weekdays'
import { InsightsTopBar } from './InsightsTopBar'
import { defaultPeriod, periodWithToday, type InsightsPeriod } from './logic/period'
import { ProjectPanel } from './panel/ProjectPanel'
import { Figures } from './parts/Figures'
import { PeriodHeader } from './parts/PeriodHeader'
import { setPeriod, useInsightsUi } from './state/insightsUi'
import { ProjectTable } from './table/ProjectTable'
import { useInsightsModel } from './useInsightsModel'
import styles from './InsightsView.module.css'

export function InsightsView() {
  const today = useToday()
  const stored = useInsightsUi((s) => s.period)
  const period = stored ?? defaultPeriod(today)
  useEffect(() => {
    if (!stored) setPeriod(defaultPeriod(today))
  }, [stored, today])

  // Back / Forward show the period the screen had then (otherwise: as left).
  const params = useNav((s) => s.params)
  useNavSnapshot('insights', () => ({ restore: useInsightsUi.getState().period }))
  useLayoutEffect(() => {
    if (params.restore) setPeriod(params.restore as InsightsPeriod)
  }, [params])

  return (
    <div className={styles.view}>
      <InsightsTopBar period={period} />
      <PeriodHeader period={period} />
      <InsightsBody period={period} />
    </div>
  )
}

function InsightsBody({ period }: { period: InsightsPeriod }) {
  const t = useT()
  const today = useToday()
  const model = useInsightsModel(period)
  const categories = useCategories()
  const categoriesById = useCategoriesById()
  const projectsById = useProjectsById()
  const activeCategory = useInsightsUi((s) => s.categoryId)
  const panelProjectId = useInsightsUi((s) => s.panelProjectId)
  const tableRef = useRef<HTMLDivElement>(null)

  if (!model) {
    return (
      <EmptyState
        icon={CalendarClock}
        title={t('insights.empty.futureTitle')}
        text={t('insights.empty.futureText')}
        action={
          <Button onClick={() => setPeriod(periodWithToday(period, today))}>
            {t('common.today')}
          </Button>
        }
      />
    )
  }
  if (model.total.workedHc <= 0) {
    return (
      <EmptyState
        icon={ChartColumn}
        title={t('insights.empty.title')}
        text={t('insights.empty.text')}
      />
    )
  }

  const showTable = (): void => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    tableRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
    tableRef.current?.querySelector<HTMLElement>('input')?.focus({ preventScroll: true })
  }

  return (
    <>
      <Figures model={model} period={period} />
      <HoursOverTime
        model={model}
        categories={categories}
        categoriesById={categoriesById}
        projectsById={projectsById}
      />
      <div className={styles.pair}>
        <ByCategory
          model={model}
          categoriesById={categoriesById}
          activeCategoryId={activeCategory}
        />
        <TopProjects model={model} onShowAll={showTable} />
      </div>
      <div className={styles.pair}>
        <OvertimeFlextime model={model} />
        <Weekdays model={model} />
      </div>
      <div ref={tableRef} className={styles.tableAnchor}>
        <ProjectTable model={model} categories={categories} categoriesById={categoriesById} />
      </div>
      <ProjectPanel model={model} projectId={panelProjectId} categoriesById={categoriesById} />
    </>
  )
}
