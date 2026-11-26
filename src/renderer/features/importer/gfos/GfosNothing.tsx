/**
 * Shown when the pasted text has no usable row: a kind explanation, what a
 * valid row looks like (fictitious example from docs/features/gfos-import.md)
 * and the problems of the lines (shared problem list).
 */
import { SearchX } from 'lucide-react'
import type { ImportProblem } from '@shared/importers'
import { useT } from '@renderer/i18n'
import { EmptyState } from '@renderer/ui'
import { ImportProblems } from '../parts/ImportProblems'
import skippedStyles from './GfosNothing.module.css'

/** Fictitious example row (tab-separated in GFOS; shown with spaces). */
const EXAMPLE_ROW =
  '01.09.2026   1   30T   1234   01.09.2026   1   07:38   16:50   Doe   Jane   Dienstag'

export function GfosNothing({ problems }: { problems: ImportProblem[] }) {
  const t = useT()
  return (
    <div className={skippedStyles.nothing}>
      <EmptyState
        icon={SearchX}
        title={t('importer.gfos.nothingTitle')}
        text={
          <>
            {t('importer.gfos.nothingText')}
            <code className={skippedStyles.example}>{EXAMPLE_ROW}</code>
          </>
        }
      />
      <ImportProblems problems={problems} />
    </div>
  )
}
