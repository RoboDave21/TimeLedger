/**
 * One project in the merge dialog: which spelling it is (older / newer),
 * name with its colour, receiver, category, hours with their first and last
 * month, what is booked in SAP, and its note.
 */
import { Archive } from 'lucide-react'
import { isUnnamed } from '@shared/projects'
import type { Project } from '@shared/types'
import { CategoryDot, useProjectColors } from '@renderer/common'
import { useCategoriesById } from '@renderer/data'
import { categoryDisplayName, useFormat, useLanguage, useT } from '@renderer/i18n'
import { Badge } from '@renderer/ui'
import type { SideFacts } from '../logic/mergeFacts'
import { monthRangeText } from './mergeText'
import styles from './MergeDialog.module.css'

export interface MergeSideProps {
  project: Project
  facts: SideFacts
  newer: boolean
}

export function MergeSide({ project, facts, newer }: MergeSideProps) {
  const t = useT()
  const fmt = useFormat()
  const language = useLanguage()
  const colors = useProjectColors()
  const category = useCategoriesById().get(project.categoryId)
  const hours = (hc: number): string => fmt.hours(hc, { trimZeros: true })
  return (
    <section className={styles.side} aria-label={project.code}>
      <p className={styles.sideLabel}>
        {newer ? t('projects.merge.newer') : t('projects.merge.older')}
      </p>
      <p className={styles.sideName}>
        <CategoryDot color={colors.get(project.id)} />
        {isUnnamed(project) ? (
          <span className={styles.muted}>{t('projects.merge.unnamed')}</span>
        ) : (
          <span>{project.name}</span>
        )}
      </p>
      <p className={styles.code}>{project.code}</p>
      <p className={styles.fact}>
        {category ? categoryDisplayName(category, language) : t('projects.noCategory')}
        {project.status === 'archived' && (
          <Badge tone="neutral" icon={Archive} className={styles.badge}>
            {t('projects.archivedBadge')}
          </Badge>
        )}
      </p>
      <p className={styles.fact}>
        {facts.hc > 0
          ? t('projects.merge.hours', { hours: hours(facts.hc) })
          : t('projects.merge.noHours')}
      </p>
      {facts.firstMonth && facts.lastMonth && (
        <p className={styles.fact}>
          {t('projects.merge.months', {
            range: monthRangeText(fmt, facts.firstMonth, facts.lastMonth)
          })}
        </p>
      )}
      <p className={styles.fact}>
        {facts.bookedHc !== 0
          ? t('projects.merge.booked', { hours: hours(facts.bookedHc) })
          : t('projects.merge.notBooked')}
      </p>
      <p className={project.notes?.trim() ? styles.note : styles.muted}>
        {project.notes?.trim() || t('projects.merge.noNote')}
      </p>
    </section>
  )
}
