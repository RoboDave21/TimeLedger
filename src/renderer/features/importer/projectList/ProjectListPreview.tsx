/**
 * Preview of the read project lists: the files (with several, each can be
 * removed; more can be added), a summary (recognised / new / get a name /
 * already there / small typos), the lines to look at, and one button that
 * takes the new projects and the names over. Planned on the current projects, exactly like
 * the take-over does (@shared/importers).
 */
import { useMemo } from 'react'
import {
  planProjectListImport,
  suggestedCategory,
  type ListKind,
  type ParsedProjectList
} from '@shared/importers'
import { useAppStore } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Banner, Button } from '@renderer/ui'
import { allAnswered, problemRows, subPositionQuestions } from '../logic/projectListModel'
import { ImportFiles } from '../parts/ImportFiles'
import { removeProjectList } from '../state/projectListUi'
import { useProjectListCommands } from '../useProjectListCommands'
import { ProjectListProblems } from './ProjectListProblems'
import { ProjectListSummary } from './ProjectListSummary'
import excel from '../excel/Excel.module.css'

interface Props {
  lists: ParsedProjectList[]
  categories: Partial<Record<ListKind, string>>
  /** Yes / No per list of Settings > Sub-positions (see ProjectListSubQuestions). */
  subPositions: Record<string, boolean>
}

export function ProjectListPreview({ lists, categories, subPositions }: Props) {
  const t = useT()
  const commands = useProjectListCommands()
  const projectsDoc = useAppStore((s) => s.data.projects)
  const plan = useMemo(
    () => planProjectListImport(lists, projectsDoc.projects),
    [lists, projectsDoc.projects]
  )
  const problems = useMemo(() => problemRows(plan), [plan])
  const subSettings = useAppStore((s) => s.data.settings.subPositions)
  const answered = allAnswered(subPositionQuestions(plan, subSettings), subPositions)
  const categoryByKind = useMemo(() => {
    const pick = (kind: ListKind): string => {
      const chosen = categories[kind]
      return chosen && projectsDoc.categories.some((c) => c.id === chosen)
        ? chosen
        : suggestedCategory(projectsDoc, kind)
    }
    return { offer: pick('offer'), execution: pick('execution') }
  }, [categories, projectsDoc])

  const fileLabel = (file: string) => file || t('projectList.pasted')
  const count = plan.newProjects.length
  const named = plan.named.length
  const applyLabel =
    count > 0 && named > 0
      ? t('projectList.applyPlain')
      : count > 0
        ? count === 1
          ? t('projectList.applyOne')
          : t('projectList.apply', { count })
        : named > 0
          ? named === 1
            ? t('projectList.applyNamesOne')
            : t('projectList.applyNames', { count: named })
          : t('projectList.applyNone')

  return (
    <section className={excel.flow} aria-labelledby="project-list-preview-title">
      <header className={excel.previewHeader}>
        <h2 id="project-list-preview-title" className={excel.fileLine}>
          {lists.map((l) => fileLabel(l.file)).join(', ')}
        </h2>
        <Button variant="ghost" size="sm" onClick={() => void commands.addFiles()}>
          {t('importProblems.files.add')}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => void commands.pickFiles()}>
          {t('projectList.chooseOther')}
        </Button>
        <Button variant="ghost" size="sm" onClick={commands.cancel}>
          {t('projectList.cancel')}
        </Button>
      </header>
      {lists.length > 1 && (
        <ImportFiles
          files={lists.map((l, i) => ({
            key: String(i),
            name: fileLabel(l.file),
            problems: l.skipped.length
          }))}
          onRemove={(key) => removeProjectList(Number(key))}
        />
      )}
      {plan.recognised === 0 && (
        <Banner tone="warning">{t('projectList.nothingRecognised')}</Banner>
      )}
      <ProjectListSummary plan={plan} categoryByKind={categoryByKind} fileLabel={fileLabel} />
      {problems.length > 0 && (
        <ProjectListProblems rows={problems} fileLabel={fileLabel} showFile={lists.length > 1} />
      )}
      <div className={excel.footer}>
        <span className={excel.footerNote}>
          {count > 0 && !answered ? t('projectList.answerFirst') : t('projectList.footerNote')}
        </span>
        <Button
          variant="primary"
          disabled={count + named === 0 || !answered}
          onClick={() => commands.apply(lists, categoryByKind, subPositions)}
        >
          {applyLabel}
        </Button>
      </div>
    </section>
  )
}
