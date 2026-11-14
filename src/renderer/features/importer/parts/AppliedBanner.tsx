/**
 * Note after an import was written: which days, and a button that opens the
 * Timesheet at the first of them. Shown while the import is in effect (gone
 * after undo or when all data is replaced, back after redo), until dismissed
 * or the next paste. A few GFOS days are listed one by one, more are counted
 * ("12 days between ..."), so the note never suggests a full range.
 */
import type { IsoDate } from '@shared/types'
import { useAppStore, useHistoryStore } from '@renderer/data'
import { useFormat, useT, type Format } from '@renderer/i18n'
import { Banner, Button } from '@renderer/ui'
import { importInEffect, LIST_DAYS_MAX } from '../logic/appliedNote'
import { setApplied, useImportUi, type ImportSource } from '../state/importUi'
import { useImportCommands } from '../useImportCommands'

/** "9 - 13 Nov 2026" or "28 Dec 2026 - 3 Jan 2027". */
function rangeText(fmt: Format, first: IsoDate, last: IsoDate): string {
  if (first === last) return fmt.dayMonthYear(first)
  return first.slice(0, 4) === last.slice(0, 4)
    ? `${fmt.dateRange(first, last)} ${first.slice(0, 4)}`
    : `${fmt.dayMonthYear(first)} - ${fmt.dayMonthYear(last)}`
}

/** "9 Nov, 17 Nov, 19 Nov 2026" (the year once when all share it). */
function listText(fmt: Format, dates: IsoDate[]): string {
  const year = dates[0]!.slice(0, 4)
  if (dates.some((d) => d.slice(0, 4) !== year))
    return dates.map((d) => fmt.dayMonthYear(d)).join(', ')
  return `${dates.map((d) => fmt.dayAndMonth(d)).join(', ')} ${year}`
}

export function AppliedBanner({ source }: { source: ImportSource }) {
  const t = useT()
  const fmt = useFormat()
  const applied = useImportUi((s) => s.applied)
  const currentDays = useAppStore((s) => s.data.days)
  const past = useHistoryStore((s) => s.past)
  const commands = useImportCommands()
  if (!applied || applied.source !== source || applied.dates.length === 0) return null
  if (!importInEffect(applied.days, currentDays, past)) return null

  const { dates } = applied
  const first = dates[0]!
  const last = dates[dates.length - 1]!
  let text: string
  if (source === 'excel') {
    text = t('importer.excel.appliedBanner', { range: rangeText(fmt, first, last) })
  } else if (dates.length <= LIST_DAYS_MAX) {
    text = t('importer.gfos.appliedBannerDays', { dates: listText(fmt, dates) })
  } else {
    text = t('importer.gfos.appliedBannerCount', {
      count: dates.length,
      range: rangeText(fmt, first, last)
    })
  }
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
