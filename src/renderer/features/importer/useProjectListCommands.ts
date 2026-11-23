/**
 * What the project list buttons do: choose files (several at once), read
 * pasted text instead, take the new projects over (one undo step, confirmed
 * by a toast with "Undo"), cancel. Doc: docs/features/project-list-import.md.
 */
import { parseProjectList, type ListKind, type ParsedProjectList } from '@shared/importers'
import { errorMessage, importProjectLists, pickTextFiles, undo } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { toast } from '@renderer/ui'
import { setProjectList, setProjectListDone, useProjectListUi } from './state/projectListUi'

export interface ProjectListCommands {
  pickFiles: () => Promise<void>
  readText: (text: string) => void
  apply: (lists: ParsedProjectList[], categoryByKind: Record<ListKind, string>) => void
  cancel: () => void
}

export function useProjectListCommands(): ProjectListCommands {
  const t = useT()

  return {
    pickFiles: async () => {
      const before = useProjectListUi.getState().list
      setProjectList({ status: 'reading' })
      try {
        const files = await pickTextFiles()
        if (!files) {
          setProjectList(before.status === 'reading' ? { status: 'idle' } : before)
          return
        }
        const lists = files.map((f) => parseProjectList(f.text, f.fileName))
        setProjectList({ status: 'ready', lists, categories: {} })
        setProjectListDone(null)
      } catch (err) {
        setProjectList({
          status: 'error',
          message: t('projectList.readFailed', { error: errorMessage(err) })
        })
      }
    },

    readText: (text) => {
      setProjectList({ status: 'ready', lists: [parseProjectList(text, '')], categories: {} })
      setProjectListDone(null)
    },

    apply: (lists, categoryByKind) => {
      let ids: string[]
      try {
        ids = importProjectLists(lists, categoryByKind, (names) =>
          t('projectList.otherNamesNote', { names: names.join('; ') })
        )
      } catch (err) {
        toast.error(errorMessage(err))
        return
      }
      if (ids.length === 0) {
        toast.info(t('projectList.applyNone'))
        return
      }
      setProjectList({ status: 'idle' })
      setProjectListDone({ ids })
      const count = ids.length
      toast.success(
        count === 1 ? t('projectList.appliedOne') : t('projectList.applied', { count }),
        // The note hides by itself after undo (the projects are gone).
        { action: { label: t('importer.undo'), onClick: () => void undo() } }
      )
    },

    cancel: () => setProjectList({ status: 'idle' })
  }
}
