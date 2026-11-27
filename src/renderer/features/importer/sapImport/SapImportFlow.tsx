/**
 * Import > SAP time statements: the entry until statements are read, then the
 * preview; after the take-over a short done state (while the take-over is in
 * effect - after undo the preview shows again). Doc:
 * docs/features/sap-old-years-import.md.
 */
import { useAppStore, useHistoryStore } from '@renderer/data'
import { sapImportInEffect } from '../logic/sapImportModel'
import { useSapImportUi } from '../state/sapImportUi'
import { SapImportDone } from './SapImportDone'
import { SapImportEntry } from './SapImportEntry'
import { SapImportPreview } from './SapImportPreview'

export function SapImportFlow() {
  const state = useSapImportUi((s) => s.state)
  const done = useSapImportUi((s) => s.done)
  const days = useAppStore((s) => s.data.days)
  const sapBalances = useAppStore((s) => s.data.sapBalances)
  const past = useHistoryStore((s) => s.past)

  if (done && sapImportInEffect(done, { days, sapBalances }, past))
    return <SapImportDone done={done} />
  if (state.status === 'ready')
    return (
      <SapImportPreview files={state.files} unreadable={state.unreadable} tooMany={state.tooMany} />
    )
  return <SapImportEntry />
}
