/**
 * "What stays" in the merge dialog: for every field the two projects differ
 * in (name, category, colour, note) a choice between them - the note also
 * "Both". Fields that are the same are not asked; one sentence says so.
 */
import type { MergeChoices as Choices, MergePlan } from '@shared/projects'
import type { Project } from '@shared/types'
import { useCategoriesById } from '@renderer/data'
import { categoryDisplayName, useLanguage, useT } from '@renderer/i18n'
import { Field, SegmentedControl } from '@renderer/ui'
import { differingFields } from '../logic/mergeFacts'
import styles from './MergeDialog.module.css'

export interface MergeChoicesProps {
  plan: MergePlan
  choices: Choices
  onChange: (choices: Choices) => void
}

const short = (text: string): string => (text.length > 36 ? `${text.slice(0, 35)}…` : text)

export function MergeChoices({ plan, choices, onChange }: MergeChoicesProps) {
  const t = useT()
  const language = useLanguage()
  const categories = useCategoriesById()
  const { older, newer } = plan
  const fields = differingFields(older, newer)
  if (fields.length === 0) return <p className={styles.quiet}>{t('projects.merge.allSame')}</p>

  const labelOf: Record<keyof Choices, (p: Project) => string> = {
    name: (p) => short(p.name.trim() || t('projects.merge.unnamed')),
    categoryId: (p) => {
      const c = categories.get(p.categoryId)
      return c ? categoryDisplayName(c, language) : t('projects.noCategory')
    },
    color: (p) => (p.color ? p.code : `${p.code} · ${t('projects.merge.colourLike')}`),
    notes: (p) => p.code
  }
  const titleOf: Record<keyof Choices, string> = {
    name: t('ui.projects.name'),
    categoryId: t('ui.projects.category'),
    color: t('ui.projects.colour'),
    notes: t('projects.merge.note')
  }
  return (
    <div className={styles.choices}>
      {fields.map((field) => {
        const options = [older, newer].map((p) => ({ value: p.id, label: labelOf[field](p) }))
        if (field === 'notes') options.push({ value: 'both', label: t('projects.merge.bothNotes') })
        return (
          <Field key={field} label={titleOf[field]}>
            <SegmentedControl
              size="sm"
              value={choices[field]}
              onChange={(value) => onChange({ ...choices, [field]: value })}
              options={options}
              aria-label={titleOf[field]}
            />
          </Field>
        )
      })}
    </div>
  )
}
