/**
 * One category in the categories dialog: colour, name (saved on Enter / leaving
 * the field), number of projects, move up / down, delete. (Whether the SAP
 * booking text gets the project name is set in Settings > SAP booking format.)
 */
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import type { Category } from '@shared/types'
import { ColourPicker } from '@renderer/common'
import { moveCategory, updateCategory } from '@renderer/data'
import { categoryDisplayName, useLanguage, useT } from '@renderer/i18n'
import { CommitTextInput, IconButton } from '@renderer/ui'
import styles from './CategoriesDialog.module.css'

export interface CategoryItemProps {
  category: Category
  projectCount: number
  first: boolean
  last: boolean
  autoFocus?: boolean
  onDelete: () => void
}

export function CategoryItem({
  category,
  projectCount,
  first,
  last,
  autoFocus,
  onDelete
}: CategoryItemProps) {
  const t = useT()
  const language = useLanguage()
  const name = categoryDisplayName(category, language)
  const countText =
    projectCount === 1 ? t('projects.countOne') : t('projects.countMany', { count: projectCount })
  return (
    <li className={styles.item}>
      <div className={styles.itemLine}>
        <ColourPicker
          value={category.color}
          label={t('projects.categories.colour', { name })}
          onChange={(color) => color && updateCategory(category.id, { color })}
        />
        <CommitTextInput
          size="sm"
          className={styles.nameInput}
          value={name}
          allowEmpty={false}
          refusedReason={t('projects.categories.nameMissing')}
          aria-label={t('projects.categories.name')}
          autoFocus={autoFocus}
          // A new category: "New category" is selected, so typing replaces it.
          onFocus={autoFocus ? (e) => e.currentTarget.select() : undefined}
          onCommit={(text) => updateCategory(category.id, { name: text })}
        />
        <span className={styles.count}>{countText}</span>
        <span className={styles.itemActions}>
          <IconButton
            size="sm"
            icon={ArrowUp}
            label={t('projects.categories.moveUp')}
            disabled={first}
            onClick={() => moveCategory(category.id, 'up')}
          />
          <IconButton
            size="sm"
            icon={ArrowDown}
            label={t('projects.categories.moveDown')}
            disabled={last}
            onClick={() => moveCategory(category.id, 'down')}
          />
          <IconButton
            size="sm"
            icon={Trash2}
            label={t('projects.categories.delete')}
            onClick={onDelete}
          />
        </span>
      </div>
    </li>
  )
}
