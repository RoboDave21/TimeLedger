/**
 * The tooltip of a row's name (week rows and rows of the "Whole month" card):
 * the full name, the full receiver as SAP spelled it in that month, and
 * "Sub-position without a name yet" for a sub-position named only by its number.
 */
import { fullReceiver, type ResolvedTarget } from '@shared/projects'
import { useT } from '@renderer/i18n'
import type { RowLabelParts } from '../logic/rowLabel'

export function RowTitle({
  target,
  parts
}: {
  target: ResolvedTarget | undefined
  parts: RowLabelParts
}) {
  const t = useT()
  const project = target?.project
  const sub = target?.subPosition
  const tipName = parts.subName ? `${parts.name} · ${parts.subName}` : parts.name
  const receiver = project && !parts.nameIsCode ? fullReceiver(project, sub, parts.base) : ''
  return (
    <>
      <b>{tipName}</b>
      {receiver && <div className="code">{receiver}</div>}
      {sub && !parts.subName && !parts.nameIsCode && <div>{t('timesheet.row.subUnnamed')}</div>}
    </>
  )
}
