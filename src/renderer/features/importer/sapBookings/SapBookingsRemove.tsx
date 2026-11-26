/**
 * The trash button at the end of a period's row (many files) or block (two
 * or three periods): takes the period's file out of this import before
 * anything is taken over - all its files when several of one period add up
 * (the tooltip names them). Choose the file again to bring it back.
 * Doc: docs/features/sap-bookings-import.md ("The file format").
 */
import { Trash2 } from 'lucide-react'
import type { SapFilePlan } from '@shared/importers'
import { useT } from '@renderer/i18n'
import { IconButton } from '@renderer/ui'
import { removeSapBookingsFiles, type SapBookingsFile as FileInput } from '../state/sapBookingsUi'

interface Props {
  file: SapFilePlan
  inputs: readonly FileInput[]
  fileLabel: (file: string) => string
}

export function SapBookingsRemove({ file, inputs, fileLabel }: Props) {
  const t = useT()
  const ids = file.sources.flatMap((s) => (inputs[s.index] ? [inputs[s.index].id] : []))
  const label =
    file.sources.length === 1
      ? t('sapBookingsMany.removeOne')
      : t('sapBookingsMany.removeMany', {
          count: file.sources.length,
          files: file.sources.map((s) => fileLabel(s.file)).join(', ')
        })
  return (
    <IconButton
      size="sm"
      icon={Trash2}
      label={label}
      tooltipPlacement="left"
      onClick={(e) => {
        e.stopPropagation()
        removeSapBookingsFiles(ids)
      }}
    />
  )
}
