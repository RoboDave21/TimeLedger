/**
 * The SAP time statement check (the Check screen): the entry until a
 * statement is read, then the results. See docs/features/sap-statement-check.md.
 */
import { useImportUi } from '../state/importUi'
import { SapEntry } from './SapEntry'
import { SapResults } from './SapResults'

export function SapFlow() {
  const sap = useImportUi((s) => s.sap)
  if (sap.status === 'ready')
    return (
      <SapResults
        fileName={sap.fileName}
        statement={sap.statement}
        initial={sap.initial}
        confirmed={sap.confirmed}
      />
    )
  return <SapEntry />
}
