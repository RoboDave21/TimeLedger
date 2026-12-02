import type { ReceiverSpelling } from '../types'
import { isMSpellingOf, sameSpelling, shiftMonthKey, spellingIn, tidySpellings } from './spellings'

/**
 * Learning a project's spellings from SAP bookings files: each file belongs
 * to a month (a calendar week: the month of its Thursday) and writes the
 * receiver as SAP had it then - a fact. The facts of one import are merged
 * into the spellings the project has:
 * - the months the facts cover take the facts' spellings (a change between
 *   two facts at the first month of the newer one; of two facts in the same
 *   month the later one in the list wins);
 * - before them the project's own spellings stay;
 * - after them, as before spellings were remembered, the newest file's
 *   spelling becomes the receiver - unless the project has hours after the
 *   files (`newest` false: those were entered with its own spelling) or
 *   its own spellings reach further: then its own spellings stay;
 * - a project without a history yet (one spelling, no dates) knows its
 *   receiver but not since when. It counts as the older spelling before the
 *   files when the newest file changes it ("AG..." learning "MAG..." from
 *   April 2025 keeps "AG..." before); when it stays (later hours) it only
 *   counts before the files if the files show it with an "M" in front (the
 *   changeover added the "M").
 * The last spelling of the result is the project's receiver.
 * Doc: docs/features/sap-bookings-import.md ("Spellings in SAP").
 */

export interface SpellingFact {
  /** "YYYY-MM": the month of the file's period. */
  month: string
  /** The receiver (a project with sub-positions: its number) as SAP wrote it. */
  code: string
}

interface Run {
  code: string
  first: string
  last: string
}

/** Facts as runs of one spelling, oldest first. */
function runsOf(facts: readonly SpellingFact[]): Run[] {
  const byMonth = new Map<string, string>()
  for (const f of facts) if (f.code.trim() !== '') byMonth.set(f.month, f.code.trim())
  const runs: Run[] = []
  for (const month of [...byMonth.keys()].sort()) {
    const code = byMonth.get(month)!
    const last = runs[runs.length - 1]
    if (last && sameSpelling(last.code, code)) last.last = month
    else runs.push({ code, first: month, last: month })
  }
  return runs
}

/**
 * The spellings after learning `facts` (`current`: the project's spellings,
 * at least one; see `spellingsOf`). `newest`: the project has no hours after
 * the files' periods. Without facts: `current` as it is.
 */
export function learnSpellings(
  current: readonly ReceiverSpelling[],
  facts: readonly SpellingFact[],
  newest: boolean
): ReceiverSpelling[] {
  const runs = runsOf(facts)
  if (runs.length === 0) return [...current]
  const first = runs[0].first
  const last = runs[runs.length - 1]
  const after = shiftMonthKey(last.last, 1)
  const middle = runs.map((r) => ({ code: r.code, from: r.first }))
  const own = current[0]?.code ?? ''
  const single = current.length <= 1
  const lastFrom = current[current.length - 1]?.from ?? ''
  // After the files: the newest spelling, or the project's own ones.
  const later: ReceiverSpelling[] =
    newest && last.last >= lastFrom
      ? []
      : [
          { code: spellingIn(current, after), from: after },
          ...current.filter((s) => s.from !== undefined && s.from > after)
        ]
  // Before the files: the project's own ones (see above for one without dates).
  let before: ReceiverSpelling[]
  if (!single) before = current.filter((s) => (s.from ?? '') < first)
  else if (own === '' || sameSpelling(own, runs[0].code)) before = []
  else if (later.length === 0) before = sameSpelling(own, last.code) ? [] : [{ code: own }]
  else before = isMSpellingOf(runs[0].code, own) ? [{ code: own }] : []
  // The first entry of `middle` keeps its month only when something comes before it.
  return tidySpellings([...before, ...middle, ...later])
}

/** Whether two lists say the same (same spellings from the same months). */
export function sameSpellings(
  a: readonly ReceiverSpelling[],
  b: readonly ReceiverSpelling[]
): boolean {
  return (
    a.length === b.length &&
    a.every((s, i) => sameSpelling(s.code, b[i].code) && s.from === b[i].from)
  )
}
