import type { SapBookingsFileInput, SapBookingsPlan } from '../sapBookings/types'
import { sapBookingsProblems } from './fromParsers'
import type { ImportProblem } from './types'

/**
 * Everything an SAP bookings import does not take over, per file: the lines
 * that are no booking lines (`sapBookingsProblems`), a file without any
 * readable booking line (its period then removes nothing), and a file that
 * repeats an earlier file's document number - a copy (counted once) or
 * another content (nothing can be taken over). Doc:
 * docs/features/import-problems.md.
 */
export function sapBookingsImportProblems(
  files: readonly SapBookingsFileInput[],
  plan: Pick<SapBookingsPlan, 'files' | 'documents'>
): ImportProblem[] {
  const out: ImportProblem[] = []
  files.forEach((f, index) => {
    out.push(...sapBookingsProblems(f.parsed))
    if (f.parsed.lines.length === 0) {
      const period = plan.files.find((p) => p.sources.some((s) => s.index === index))
      out.push({
        file: f.parsed.file,
        reason: 'noBookingLines',
        consequence: period?.noBookingLines ? 'nothingRemoved' : 'fileSkipped'
      })
    }
    const issue = plan.documents.find((d) => d.index === index)
    if (issue)
      out.push({
        file: f.parsed.file,
        reason: issue.kind === 'copy' ? 'documentCopy' : 'documentConflict',
        params: { documentNo: issue.documentNo, other: issue.other },
        consequence: issue.kind === 'copy' ? 'countedOnce' : 'nothingTakenOver'
      })
  })
  return out
}
