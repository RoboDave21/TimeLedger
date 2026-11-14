/**
 * The "Projects" line of the workbook summary: new / already there in total
 * and per category, re-created categories, and the new projects on request.
 */
import { useMemo, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { LegacyImportPlan } from '@shared/importers'
import type { AppData, LegacyImportResult } from '@shared/types'
import { CategoryDot } from '@renderer/common'
import { categoryDisplayName, useLanguage, useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { existingProjectCount, projectsByCategory } from '../logic/excelSummary'
import { SummaryRow } from './SummaryRow'
import styles from './Excel.module.css'

interface Props {
  data: AppData
  result: LegacyImportResult
  plan: LegacyImportPlan
}

export function ExcelProjects({ data, result, plan }: Props) {
  const t = useT()
  const lang = useLanguage()
  const [open, setOpen] = useState(false)
  const byCategory = useMemo(() => projectsByCategory(data, result, plan), [data, result, plan])
  const created = plan.projects.newProjects
  const categoryOf = (id: string) => byCategory.find((c) => c.category.id === id)?.category

  const detail = (
    <>
      <ul className={styles.categoryList}>
        {byCategory.map(({ category, newCount, existingCount }) => (
          <li key={category.id} className={styles.categoryItem}>
            <CategoryDot category={category} />
            {t('importer.excel.projectsCategory', {
              category: categoryDisplayName(category, lang),
              new: newCount,
              existing: existingCount
            })}
          </li>
        ))}
      </ul>
      {plan.projects.recreatedCategories.map((c) => (
        <p key={c.id} className={styles.note}>
          {t('importer.excel.categoryRecreated', { category: categoryDisplayName(c, lang) })}
        </p>
      ))}
    </>
  )

  return (
    <SummaryRow
      label={t('importer.excel.rows.projects')}
      detail={detail}
      extra={
        created.length > 0 && (
          <div className={styles.disclosure}>
            <Button
              variant="ghost"
              size="sm"
              icon={open ? ChevronDown : ChevronRight}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? t('importer.excel.hideNewProjects') : t('importer.excel.showNewProjects')}
            </Button>
            {open && (
              <ul className={styles.projectList}>
                {created.map((p) => {
                  const category = categoryOf(p.categoryId)
                  return (
                    <li key={p.id} className={styles.projectItem}>
                      {category && <CategoryDot category={category} />}
                      <span>{p.name}</span>
                      <span className={styles.muted}>{p.code || t('importer.excel.noCode')}</span>
                      {p.status === 'archived' && (
                        <span className={styles.muted}>{t('importer.excel.archived')}</span>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )
      }
    >
      {t('importer.excel.projectsValue', {
        new: created.length,
        existing: existingProjectCount(plan)
      })}
    </SummaryRow>
  )
}
