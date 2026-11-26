/**
 * The "New" line of the project list preview: how many projects are created
 * (archived), where to find them, one category picker per kind that gets new
 * projects (preselected, see suggestedCategory), and per kind with
 * sub-positions (Settings > Sub-positions) which sub-positions its new projects get.
 */
import { defaultCategories } from '@shared/defaults'
import type { ListKind, ProjectListPlan } from '@shared/importers'
import type { Category } from '@shared/types'
import { useAppStore } from '@renderer/data'
import { categoryDisplayName, subPositionKindName, useLanguage, useT } from '@renderer/i18n'
import { Select } from '@renderer/ui'
import { newBySubPositionKind, newKinds } from '../logic/projectListModel'
import { setProjectListCategory } from '../state/projectListUi'
import { SummaryRow } from '../excel/SummaryRow'
import styles from './ProjectList.module.css'

/** The number prefix that names a kind ("AG" / "AF" are written as they are in both languages). */
const KIND_PREFIX: Record<ListKind, string> = { offer: 'AG', execution: 'AF' }

interface Props {
  plan: ProjectListPlan
  categoryByKind: Record<ListKind, string>
}

export function ProjectListNew({ plan, categoryByKind }: Props) {
  const t = useT()
  const lang = useLanguage()
  const categories = useAppStore((s) => s.data.projects.categories)
  const subSettings = useAppStore((s) => s.data.settings.subPositions)
  const count = plan.newProjects.length
  const kinds = newKinds(plan)
  const withSubs = newBySubPositionKind(plan, subSettings)

  const options = (kind: ListKind) => {
    const list: Category[] = [...categories].sort((a, b) => a.sortIndex - b.sortIndex)
    // A deleted built-in category is offered too (it is created again).
    const chosen = categoryByKind[kind]
    const builtIn = defaultCategories().find((c) => c.id === chosen)
    if (!list.some((c) => c.id === chosen) && builtIn) list.push(builtIn)
    return list.map((c) => ({ value: c.id, label: categoryDisplayName(c, lang), dot: c.color }))
  }

  const subNotes = withSubs.map(({ kind }) => {
    const name = subPositionKindName(kind, lang)
    const text =
      kind.defaults.length === 0
        ? t('projectList.noSubPositions', { kind: name })
        : t('projectList.subPositions', {
            kind: name,
            names: kind.defaults.map((d) => d.name).join(', ')
          })
    return { id: kind.id, text }
  })

  return (
    <SummaryRow
      label={t('projectList.rows.new')}
      detail={count > 0 && t('projectList.newHint')}
      extra={
        count > 0 && (
          <div className={styles.newExtra}>
            <div className={styles.pickers}>
              {kinds.map((kind) => (
                <label key={kind} className={styles.picker}>
                  <span className={styles.pickerLabel}>
                    {t(
                      kind === kinds[0] ? 'projectList.categoryFirst' : 'projectList.categoryNext',
                      {
                        kind: KIND_PREFIX[kind]
                      }
                    )}
                  </span>
                  <Select
                    size="sm"
                    value={categoryByKind[kind]}
                    onChange={(id) => setProjectListCategory(kind, id)}
                    options={options(kind)}
                  />
                </label>
              ))}
            </div>
            {subNotes.map((n) => (
              <p key={n.id} className={styles.muted}>
                {n.text}
              </p>
            ))}
          </div>
        )
      }
    >
      {count === 0 ? (
        t('projectList.newNone')
      ) : (
        <span>
          {count === 1 ? t('projectList.newValueOne') : t('projectList.newValue', { count })}
        </span>
      )}
    </SummaryRow>
  )
}
