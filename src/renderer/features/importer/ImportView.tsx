import { Import } from 'lucide-react'
import { EmptyState } from '@renderer/ui'

/** Placeholder until work package 7 builds the Import screen. Replace this file. */
export function ImportView() {
  return (
    <EmptyState
      icon={Import}
      title="Import"
      text="Bring in clock times from the time system (paste) and your old Excel workbook."
    />
  )
}
