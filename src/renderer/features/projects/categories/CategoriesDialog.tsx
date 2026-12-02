/**
 * Dialog to manage categories: rename, recolour, reorder, add, delete (only
 * when empty). Every change applies at once and is one undo step, so there is
 * no Save button. Opened from the category filter's "Edit categories…".
 * Mount only while open.
 */
import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import type { Category } from '@shared/types'
import { nextFreeColor } from '@renderer/common'
import { addCategory, deleteCategory, undo, useCategories, useProjects } from '@renderer/data'
import { categoryDisplayName, useLanguage, useT } from '@renderer/i18n'
import { Button, Modal, toast } from '@renderer/ui'
import { CategoryItem } from './CategoryItem'
import styles from './CategoriesDialog.module.css'

export function CategoriesDialog({ onClose }: { onClose: () => void }) {
  const t = useT()
  const language = useLanguage()
  const categories = useCategories()
  const projects = useProjects()
  const [addedId, setAddedId] = useState<string | null>(null)

  const countByCategory = useMemo(() => {
    const map = new Map<string, number>()
    for (const p of projects) map.set(p.categoryId, (map.get(p.categoryId) ?? 0) + 1)
    return map
  }, [projects])

  const add = (): void => {
    const id = addCategory({
      name: t('projects.categories.newName'),
      color: nextFreeColor(categories.map((c) => c.color))
    })
    setAddedId(id)
  }

  const remove = (category: Category): void => {
    const name = categoryDisplayName(category, language)
    const count = countByCategory.get(category.id) ?? 0
    if (count > 0) {
      toast.info(t('projects.categories.notEmpty', { name, count }))
      return
    }
    if (deleteCategory(category.id))
      toast.info(t('projects.categories.deleted', { name }), {
        action: { label: t('projects.undo'), onClick: () => void undo() }
      })
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={t('projects.categories.title')}
      description={t('projects.categories.description')}
      footer={
        <>
          <Button icon={Plus} onClick={add} className={styles.addButton}>
            {t('projects.categories.add')}
          </Button>
          <Button variant="primary" onClick={onClose} data-autofocus="">
            {t('projects.categories.done')}
          </Button>
        </>
      }
    >
      <ul className={styles.list}>
        {categories.map((c, i) => (
          <CategoryItem
            key={c.id}
            category={c}
            projectCount={countByCategory.get(c.id) ?? 0}
            first={i === 0}
            last={i === categories.length - 1}
            autoFocus={c.id === addedId}
            onDelete={() => remove(c)}
          />
        ))}
      </ul>
    </Modal>
  )
}
