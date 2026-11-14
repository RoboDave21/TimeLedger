/**
 * Note after an import was written: which days, and a button that opens the
 * Timesheet at the first of them. Stays until dismissed or the next paste.
 */
import { useFormat, useT } from '@renderer/i18n'
import { Banner, Button } from '@renderer/ui'
import { setApplied, useImportUi, type ImportSource } from '../state/importUi'
import { useImportCommands } from '../useImportCommands'

export function AppliedBanner({ source }: { source: ImportSource }) {
  const t = useT()
  const fmt = useFormat()
  const applied = useImportUi((s) => s.applied)
  const commands = useImportCommands()
  if (!applied || applied.source !== source) return null
  const { first, last } = applied
  const range =
    first.slice(0, 4) === last.slice(0, 4)
      ? `${fmt.dateRange(first, last)} ${first.slice(0, 4)}`
      : `${fmt.dayMonthYear(first)} - ${fmt.dayMonthYear(last)}`
  const text =
    source === 'gfos'
      ? t('importer.gfos.appliedBanner', { range })
      : t('importer.excel.appliedBanner', { range })
  return (
    <Banner
      tone="success"
      onDismiss={() => setApplied(null)}
      action={
        <Button size="sm" variant="secondary" onClick={() => commands.openTimesheet(first)}>
          {t('importer.openTimesheet')}
        </Button>
      }
    >
      {text}
    </Banner>
  )
}
