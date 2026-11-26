/**
 * "By category": one bar per category with hours and share of the worked
 * time, then the rest on the own cost center (neutral, not clickable).
 * Clicking a category filters the project table; clicking it again clears
 * the filter.
 */
import type { Category } from '@shared/types'
import { CategoryDot } from '@renderer/common'
import { categoryDisplayName, useFormat, useLanguage, useT } from '@renderer/i18n'
import { BarList, type BarListItem } from '../charts/BarList'
import { categoryColor, CHART } from '../charts/chartTheme'
import type { InsightsModel } from '../logic/insightsModel'
import { Block } from '../parts/Block'
import { sharePct } from '@shared/stats'
import { toggleCategoryFilter } from '../state/insightsUi'

export interface ByCategoryProps {
  model: InsightsModel
  categoriesById: Map<string, Category>
  activeCategoryId: string | null
}

export function ByCategory({ model, categoriesById, activeCategoryId }: ByCategoryProps) {
  const t = useT()
  const fmt = useFormat()
  const lang = useLanguage()
  const { total } = model

  const items: BarListItem[] = model.categories.map((c) => {
    const category = categoriesById.get(c.categoryId)
    const name = category ? categoryDisplayName(category, lang) : t('insights.noCategory')
    const color = categoryColor(c.categoryId, categoriesById)
    const numbers = `${fmt.hours(c.hc, { trimZeros: true, unit: true })}, ${fmt.percent(c.sharePct ?? 0)}`
    return {
      key: c.categoryId,
      label: (
        <>
          <CategoryDot color={color} />
          <span>{name}</span>
        </>
      ),
      hc: c.hc,
      sharePct: c.sharePct,
      color,
      pressed: activeCategoryId === c.categoryId,
      actionLabel: `${t('insights.byCategory.filterTip', { category: name })} (${numbers})`,
      onClick: () => toggleCategoryFilter(c.categoryId)
    }
  })
  if (total.restHc > 0) {
    items.push({
      key: 'rest',
      label: t('insights.byCategory.rest'),
      hc: total.restHc,
      sharePct: sharePct(total.restHc, total.workedHc),
      color: CHART.restLine,
      quiet: true
    })
  }

  const active = activeCategoryId !== null ? categoriesById.get(activeCategoryId) : undefined
  return (
    <Block
      title={t('insights.byCategory.title')}
      subtitle={
        active
          ? t('insights.byCategory.filterOn', { category: categoryDisplayName(active, lang) })
          : undefined
      }
      info={t('insights.byCategory.info')}
    >
      <BarList items={items} label={t('insights.byCategory.title')} />
    </Block>
  )
}
