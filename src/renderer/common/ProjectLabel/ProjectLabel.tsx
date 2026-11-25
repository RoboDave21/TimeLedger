import { Archive } from 'lucide-react'
import { isUnnamed } from '@shared/projects'
import type { Category, Project } from '@shared/types'
import { useCategoriesById } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import { useProjectColors } from '../ProjectColor/projectColor'
import { CategoryDot } from './CategoryDot'
import styles from './ProjectLabel.module.css'

export interface ProjectLabelProps {
  project: Project
  /** Pass when known (saves a lookup); otherwise it is looked up by `project.categoryId`. */
  category?: Category
  /** Show the SAP code after the name in muted text (default true). */
  showCode?: boolean
  /** Hide the colour dot. */
  hideDot?: boolean
  className?: string
}

/**
 * How a project is shown everywhere: colour dot (the project's colour, the
 * category in its tooltip), name, muted code. A project without a name shows
 * its code in the name's place, muted ("still to be named"). Long names
 * are cut with "…" (full text in the tooltip). Archived projects are muted and
 * get an archive icon.
 */
export function ProjectLabel({
  project,
  category,
  showCode = true,
  hideDot,
  className
}: ProjectLabelProps) {
  const categories = useCategoriesById()
  const colors = useProjectColors()
  const t = useT()
  const cat = category ?? categories.get(project.categoryId)
  const archived = project.status === 'archived'
  const unnamed = isUnnamed(project)
  const named = unnamed
    ? t('ui.projects.unnamedTitle', { code: project.code })
    : `${project.name}${project.code ? ` (${project.code})` : ''}`
  const full = archived ? t('ui.projects.archivedSuffix', { label: named }) : named
  return (
    <span className={cx(styles.label, archived && styles.archived, className)} title={full}>
      {!hideDot && <CategoryDot category={cat} color={colors.get(project.id)} />}
      <span className={cx(styles.name, unnamed && styles.unnamed)}>
        {unnamed ? project.code : project.name}
      </span>
      {showCode && !unnamed && project.code && <span className={styles.code}>{project.code}</span>}
      {archived && (
        <>
          <Archive size={12} className={styles.archiveIcon} aria-hidden />
          <span className="sr-only">({t('ui.projects.archived')})</span>
        </>
      )}
    </span>
  )
}
