/**
 * The "New" line of the project list preview: how many projects are created
 * (archived), where to find them, one category picker per kind that gets new
 * projects (preselected, see suggestedCategory), and per list of Settings >
 * Sub-positions the question whether its new projects get its entries.
 */
import { defaultCategories } from '@shared/defaults'
import type { ListKind, ProjectListPlan } from '@shared/importers'
import type { Category } from '@shared/types'
import { useAppStore } from '@renderer/data'
import { categoryDisplayName, subPositionKindName, useLanguage, useT } from '@renderer/i18n'
import { Select } from '@renderer/ui'
import { newBySubPositionKind, newKinds, subPositionQuestions } from '../logic/projectListModel'
import { setProjectListCategory, useProjectListUi } from '../state/projectListUi'
import { SummaryRow } from '../excel/SummaryRow'
import { ProjectListSubQuestions } from './ProjectListSubQuestions'
import styles from './ProjectList.module.css'

const NO_ANSWERS: Record<string, boolean> = {}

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
  const questions = subPositionQuestions(plan, subSettings)
  const answers = useProjectListUi((s) =>
    s.list.status === 'ready' ? s.list.subPositions : NO_ANSWERS
  )

  const options = (kind: ListKind) => {
    const list: Category[] = [...categories].sort((a, b) => a.sortIndex - b.sortIndex)
    // A deleted built-in category is offered too (it is created again).
    const chosen = categoryByKind[kind]
    const builtIn = defaultCategories().find((c) => c.id === chosen)
    if (!list.some((c) => c.id === chosen) && builtIn) list.push(builtIn)
    return list.map((c) => ({ value: c.id, label: categoryDisplayName(c, lang), dot: c.color }))
  }

  // Lists with entries ask (ProjectListSubQuestions); an empty list only says so.
  const subNotes = withSubs
    .filter(({ kind }) => kind.defaults.length === 0)
    .map(({ kind }) => ({
      id: kind.id,
      text: t('projectList.noSubPositions', { kind: subPositionKindName(kind, lang) })
    }))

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
            <ProjectListSubQuestions questions={questions} answers={answers} />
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
