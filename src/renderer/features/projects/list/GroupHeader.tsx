/** Heading row of one category group: a button that collapses / expands it, with the number of projects. */
import type { KeyboardEvent } from 'react'
import { ChevronRight } from 'lucide-react'
import { CategoryDot } from '@renderer/common'
import { categoryDisplayName, useLanguage, useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import type { ProjectGroup } from '../logic/projectList'
import styles from './ProjectList.module.css'

export interface GroupHeaderProps {
  group: ProjectGroup
  open: boolean
  onToggle: () => void
}

export function GroupHeader({ group, open, onToggle }: GroupHeaderProps) {
  const t = useT()
  const language = useLanguage()
  const name = group.category
    ? categoryDisplayName(group.category, language)
    : t('projects.noCategory')
  const count = group.rows.length
  const countText = count === 1 ? t('projects.countOne') : t('projects.countMany', { count })
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>): void => {
    if ((e.key === 'ArrowLeft' && open) || (e.key === 'ArrowRight' && !open)) {
      e.preventDefault()
      onToggle()
    }
  }
  return (
    <tr>
      <th colSpan={5} scope="colgroup" className={styles.groupCell}>
        <button
          type="button"
          className={styles.groupButton}
          aria-expanded={open}
          title={
            open
              ? t('projects.collapseGroup', { category: name })
              : t('projects.expandGroup', { category: name })
          }
          onClick={onToggle}
          onKeyDown={onKeyDown}
        >
          <ChevronRight
            size={14}
            className={cx(styles.chevron, open && styles.chevronOpen)}
            aria-hidden
          />
          <CategoryDot category={group.category} />
          <span className={styles.groupName}>{name}</span>
          <span className={styles.groupCount}>{countText}</span>
        </button>
      </th>
    </tr>
  )
}
