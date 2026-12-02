import { addDays } from '../../calendar/dates'
import { mondayOfIsoWeek } from '../../calendar/isoWeek'
import { learnSpellings, sameSpellings, type SpellingFact } from '../../projects/spellingFacts'
import { shiftMonthKey, spellingsOf } from '../../projects/spellings'
import type { AppData, IsoDate, Project, ReceiverSpelling } from '../../types'
import type { SapPeriod, SapSpellingChange, SapSpellingNote } from './types'

/**
 * The spellings of the receivers the SAP files show, per project: each file's
 * month and the spelling SAP wrote are facts (spellingFacts.ts), learned
 * into the project's spellings - the newest still becomes the receiver as
 * before, but the old one is kept with its months. Also what a row says
 * about it. Doc: docs/features/sap-bookings-import.md ("Spellings in SAP").
 */

/** The month a period's spelling counts for: the month, or the month of the week's Thursday. */
export function periodMonth(period: SapPeriod): string {
  if (period.kind === 'month') return `${period.year}-${String(period.month).padStart(2, '0')}`
  return addDays(mondayOfIsoWeek(period.year, period.week), 3).slice(0, 7)
}

/** The facts of one project (or of one new project) from the files. */
export interface ProjectFacts {
  facts: SpellingFact[]
  /** Last day of the newest file's period ('' = none). */
  periodEnd: IsoDate | ''
}

export function addFact(
  map: Map<string, ProjectFacts>,
  id: string,
  fact: SpellingFact,
  periodEnd: IsoDate | ''
): void {
  const entry = map.get(id) ?? { facts: [], periodEnd: '' }
  entry.facts.push(fact)
  if (periodEnd > entry.periodEnd) entry.periodEnd = periodEnd
  map.set(id, entry)
}

/** Per existing project: its spellings before and after learning the facts (only changes). */
export function spellingChanges(
  projects: readonly Project[],
  facts: ReadonlyMap<string, ProjectFacts>,
  lastHours: ReadonlyMap<string, IsoDate>
): SapSpellingChange[] {
  const out: SapSpellingChange[] = []
  for (const project of projects) {
    const entry = facts.get(project.id)
    if (!entry) continue
    const before = spellingsOf(project)
    // Without a period yet the file counts as oldest: then any later hours keep the receiver.
    const newest = (lastHours.get(project.id) ?? '') <= entry.periodEnd
    const after = learnSpellings(before, entry.facts, newest)
    if (
      !sameSpellings(before, after) ||
      before[before.length - 1].code !== after[after.length - 1].code
    )
      out.push({ projectId: project.id, before, after })
  }
  return out
}

/** The spellings of a new project from its facts (undefined with only one). */
export function newProjectSpellings(
  entry: ProjectFacts | undefined
): ReceiverSpelling[] | undefined {
  if (!entry) return undefined
  const list = learnSpellings([{ code: '' }], entry.facts, true)
  return list.length > 1 ? list : undefined
}

/** What a project's rows say about a change of its spellings (none when nothing to say). */
export function spellingNote(change: SapSpellingChange): SapSpellingNote | undefined {
  const { before, after } = change
  const last = after[after.length - 1]
  const previous = after[after.length - 2]
  const was = before[before.length - 1].code
  if (last.code !== was)
    return {
      kind: 'newCode',
      code: last.code,
      earlier: previous?.code ?? was,
      ...(previous && last.from ? { from: last.from } : {})
    }
  if (!previous || !last.from) return undefined
  return { kind: 'earlier', code: previous.code, until: shiftMonthKey(last.from, -1) }
}

/** A project with learned spellings: the receiver is the last one. */
export function projectWithSpellings(
  project: Project,
  after: readonly ReceiverSpelling[]
): Project {
  const next: Project = { ...project, code: after[after.length - 1].code }
  if (after.length > 1) next.spellings = [...after]
  else delete next.spellings
  return next
}

/**
 * "Only learn the spellings": the spellings of the changed projects (and with
 * them maybe the receiver) - no hour, booking, project or sub-position else.
 */
export function withSpellings(data: AppData, changes: readonly SapSpellingChange[]): AppData {
  if (changes.length === 0) return data
  const byId = new Map(changes.map((c) => [c.projectId, c.after]))
  const projects = data.projects.projects.map((p) => {
    const after = byId.get(p.id)
    return after ? projectWithSpellings(p, after) : p
  })
  return { ...data, projects: { ...data.projects, projects } }
}
