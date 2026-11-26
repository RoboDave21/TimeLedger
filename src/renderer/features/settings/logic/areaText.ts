/**
 * Sentences of Settings › Data › "Your data": how much an area holds, what a
 * delete takes away, what an import does. Pure, language first.
 */
import type {
  AreaFileSummary,
  AreaKind,
  DataSummary,
  DeleteScope,
  ImportCounts,
  ImportPreview
} from '@shared/dataAreas'
import { formatFor, translate, type Messages } from '@renderer/i18n'
import type { Language } from '@shared/types'

type Unit = keyof Messages['dataAreas']['units']

/** "1 project" / "52 projects". */
export function unit(lang: Language, key: Unit, n: number): string {
  return translate(lang, `dataAreas.units.${key}.${n === 1 ? 'one' : 'other'}`, { n })
}

/** "a", "a and b", "a, b and c". */
export function joinList(lang: Language, parts: readonly string[]): string {
  if (parts.length <= 1) return parts.join('')
  return `${parts.slice(0, -1).join(', ')} ${translate(lang, 'dataAreas.and')} ${parts[parts.length - 1]}`
}

function yearsText(lang: Language, years: readonly number[]): string {
  if (years.length === 0) return ''
  const first = String(years[0])
  const last = String(years[years.length - 1])
  return first === last ? first : formatFor(lang).range(first, last)
}

const hoursText = (lang: Language, hc: number): string =>
  formatFor(lang).hours(hc, { unit: true, trimZeros: true })

/** The count on an area's row: "52 projects · 6 categories", "202 days · 2025 – 2026", "24 SAP bookings". */
export function areaCountLine(lang: Language, area: AreaKind, s: DataSummary): string {
  if (area === 'projects') {
    if (s.projects === 0) return translate(lang, 'dataAreas.empty.projects')
    return `${unit(lang, 'projects', s.projects)} · ${unit(lang, 'categories', s.categories)}`
  }
  if (area === 'times') {
    if (s.days === 0 && s.weeks === 0) return translate(lang, 'dataAreas.empty.times')
    return [unit(lang, 'days', s.days), yearsText(lang, s.years)].filter(Boolean).join(' · ')
  }
  if (s.records === 0) return translate(lang, 'dataAreas.empty.bookings')
  return unit(lang, 'bookings', s.records)
}

/** Whether an area (or everything) holds anything to export or delete. */
export function hasContent(scope: DeleteScope, s: DataSummary): boolean {
  if (scope === 'projects') return s.projects > 0
  if (scope === 'times') return s.days > 0 || s.weeks > 0
  if (scope === 'bookings') return s.records > 0
  return (
    s.projects > 0 ||
    s.days > 0 ||
    s.weeks > 0 ||
    s.records > 0 ||
    s.corrections > 0 ||
    s.sapMonths > 0
  )
}

/** The parts that go with a delete; zero counts are left out. */
function goesParts(
  lang: Language,
  scope: DeleteScope,
  s: DataSummary
): { text: string; n: number }[] {
  const parts: { text: string; n: number }[] = []
  const add = (n: number, text: string) => {
    if (n > 0) parts.push({ text, n })
  }
  const days = () => {
    const text = unit(lang, 'days', s.days)
    const years = yearsText(lang, s.years)
    add(s.days, years ? translate(lang, 'dataAreas.daysWithYears', { days: text, years }) : text)
  }
  if (scope === 'projects') {
    add(s.projects, unit(lang, 'projects', s.projects))
    add(s.categories, unit(lang, 'categories', s.categories))
    add(
      s.projectHc,
      translate(lang, 'dataAreas.onProjects', { hours: hoursText(lang, s.projectHc) })
    )
    const r = s.projectsImpact.recordsRemoved
    add(r, unit(lang, 'projectBookings', r))
  } else if (scope === 'times') {
    days()
    add(
      s.projectHc,
      translate(lang, 'dataAreas.onProjects', { hours: hoursText(lang, s.projectHc) })
    )
    add(s.weeks, unit(lang, 'weeks', s.weeks))
  } else if (scope === 'bookings') {
    add(s.records, unit(lang, 'bookings', s.records))
  } else {
    add(s.projects, unit(lang, 'projects', s.projects))
    add(s.categories, unit(lang, 'categories', s.categories))
    days()
    add(s.weeks, unit(lang, 'weeks', s.weeks))
    add(s.records, unit(lang, 'bookings', s.records))
    add(s.corrections, unit(lang, 'corrections', s.corrections))
    add(s.sapMonths, unit(lang, 'sapMonths', s.sapMonths))
  }
  return parts
}

/** "52 projects, 6 categories, 1840 h on projects and 24 SAP bookings of these projects are deleted." */
export function deleteSentence(lang: Language, scope: DeleteScope, s: DataSummary): string {
  const parts = goesParts(lang, scope, s)
  const one = parts.length === 1 && parts[0].n === 1
  return translate(
    lang,
    one ? 'dataAreas.deleteDialog.goesOne' : 'dataAreas.deleteDialog.goesMany',
    {
      list: joinList(
        lang,
        parts.map((p) => p.text)
      )
    }
  )
}

/** "3 new · 2 changed · 47 unchanged" (+ " · 4 deleted"). */
export function countsText(lang: Language, c: ImportCounts): string {
  const text = translate(lang, 'dataAreas.importDialog.counts', {
    added: c.added,
    updated: c.updated,
    unchanged: c.unchanged
  })
  return c.removed > 0
    ? `${text} · ${translate(lang, 'dataAreas.importDialog.removed', { n: c.removed })}`
    : text
}

/** The rows "Projects: 3 new · ..." of the import preview, per kind of item. */
export function previewRows(lang: Language, p: ImportPreview): [string, string][] {
  const row = (
    key: 'countsProjects' | 'countsDays' | 'countsWeeks' | 'countsBookings',
    c: ImportCounts
  ) => [translate(lang, `dataAreas.importDialog.${key}`), countsText(lang, c)] as [string, string]
  if (p.area === 'projects') return [row('countsProjects', p.projects)]
  if (p.area === 'times') return [row('countsDays', p.days!), row('countsWeeks', p.weeks!)]
  return [row('countsBookings', p.records!)]
}

/** Sentences under the rows: projects carried along, categories added, what removed projects take along. */
export function previewNotes(lang: Language, p: ImportPreview): string[] {
  const notes: string[] = []
  const form = (n: number) => (n === 1 ? 'one' : 'other')
  if (p.area !== 'projects') {
    const key = p.area === 'times' ? 'carriedAdded' : 'carriedAddedBookings'
    if (p.projects.added > 0)
      notes.push(
        translate(lang, `dataAreas.importDialog.${key}.${form(p.projects.added)}`, {
          n: p.projects.added
        })
      )
    if (p.projects.updated > 0)
      notes.push(
        translate(lang, `dataAreas.importDialog.carriedUpdated.${form(p.projects.updated)}`, {
          n: p.projects.updated
        })
      )
  }
  if (p.categoriesAdded > 0)
    notes.push(
      translate(lang, `dataAreas.importDialog.categoriesAdded.${form(p.categoriesAdded)}`, {
        n: p.categoriesAdded
      })
    )
  const impact = p.removedImpact
  if (impact && (impact.hoursHc > 0 || impact.recordsRemoved > 0)) {
    notes.push(
      translate(lang, 'dataAreas.importDialog.removedImpact', {
        hours: hoursText(lang, impact.hoursHc),
        records: unit(lang, 'bookings', impact.recordsRemoved)
      })
    )
  }
  return notes
}

/** Whether applying the preview changes anything. */
export function changesAnything(p: ImportPreview): boolean {
  const all = [p.projects, p.days, p.weeks, p.records].filter((c): c is ImportCounts => !!c)
  return p.categoriesAdded > 0 || all.some((c) => c.added + c.updated + c.removed > 0)
}

/** "52 projects · 6 categories", "202 days (3 Jan 2025 – 26 Nov 2026) · 12 weeks ...", "24 SAP bookings". */
export function fileContentText(lang: Language, area: AreaKind, f: AreaFileSummary): string {
  if (area === 'projects')
    return `${unit(lang, 'projects', f.projects)} · ${unit(lang, 'categories', f.categories)}`
  const range =
    f.firstDate && f.lastDate ? ` (${formatFor(lang).dateRange(f.firstDate, f.lastDate)})` : ''
  if (area === 'bookings') return unit(lang, 'bookings', f.records) + range
  const parts = [unit(lang, 'days', f.days) + range]
  if (f.weeks > 0) parts.push(unit(lang, 'weeks', f.weeks))
  return parts.join(' · ')
}

/** The toast after an import: "Times imported: 3 new · 2 changed · 0 unchanged." */
export function importedText(lang: Language, p: ImportPreview): string {
  const area = translate(lang, `dataAreas.areas.${p.area}.name`)
  const counts = p.area === 'projects' ? p.projects : p.area === 'times' ? p.days! : p.records!
  return translate(lang, 'dataAreas.importDialog.imported', {
    area,
    counts: countsText(lang, counts)
  })
}
