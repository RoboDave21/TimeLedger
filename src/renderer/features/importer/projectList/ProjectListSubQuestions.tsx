/**
 * The questions of the project list preview, one per list of Settings >
 * Sub-positions that gets new projects and has entries: "Should the 23 new
 * AF projects get these sub-positions: Construction, Plant design?" with Yes
 * / No, nothing preselected. "Take over" waits until each one is answered
 * (ProjectListPreview). Doc: docs/features/project-list-import.md.
 */
import type { SubPositionKind } from '@shared/types'
import { useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { setProjectListSubPositions } from '../state/projectListUi'
import styles from './ProjectList.module.css'

interface Props {
  questions: { kind: SubPositionKind; count: number }[]
  answers: Readonly<Record<string, boolean>>
}

export function ProjectListSubQuestions({ questions, answers }: Props) {
  const t = useT()
  return (
    <>
      {questions.map(({ kind, count }) => {
        const vars = {
          count,
          prefix: kind.prefixes[0] ?? '',
          names: kind.defaults.map((d) => d.name).join(', ')
        }
        const answer = answers[kind.id]
        return (
          <div key={kind.id} className={styles.question} role="group">
            <span className={styles.questionText}>
              {count === 1
                ? t('projectList.subQuestionOne', vars)
                : t('projectList.subQuestion', vars)}
            </span>
            <span className={styles.answers}>
              <Button
                size="sm"
                variant={answer === true ? 'primary' : 'secondary'}
                aria-pressed={answer === true}
                onClick={() => setProjectListSubPositions(kind.id, true)}
              >
                {t('projectList.subYes')}
              </Button>
              <Button
                size="sm"
                variant={answer === false ? 'primary' : 'secondary'}
                aria-pressed={answer === false}
                onClick={() => setProjectListSubPositions(kind.id, false)}
              >
                {t('projectList.subNo')}
              </Button>
            </span>
          </div>
        )
      })}
    </>
  )
}
