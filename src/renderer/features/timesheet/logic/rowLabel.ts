/**
 * What the label of a week row shows (owner's decisions 5A / 6A, 2026-11-26):
 * the name left - the project's name, plus the sub-position's own name only
 * when it says more than its number - and the receiver right-aligned at the
 * end of the label column, never cut (the name is cut first; in a narrow
 * column a sub-position shows only its ending). A project without a name
 * shows its receiver once, muted, in the name's place.
 * See docs/features/timesheet.md ("Project rows").
 */
import { fullReceiver, isUnnamed, projectName } from '@shared/projects'
import type { Project, SubPosition } from '@shared/types'

export interface RowLabelParts {
  /** The project's name; its receiver when it has none (then `nameIsCode`). */
  name: string
  nameIsCode: boolean
  /** The sub-position's own name, only when it says more than its number. */
  subName: string | null
  /** Receiver shown at the right: the project's part and the sub-position's ending ('' = none). */
  base: string
  ending: string
}

/** Digits and dots only, without spaces: ".3.00.05" -> "3.00.05". */
function bareNumber(text: string): string {
  return text.replace(/\s+/g, '').replace(/^\./, '')
}

/**
 * False for a sub-position named only by its number (the SAP bookings import
 * names new ones by their ending, ".3.00.05") or not named at all.
 */
export function subNameSaysMore(sub: SubPosition): boolean {
  const name = sub.name.trim()
  if (name === '') return false
  const bare = bareNumber(name)
  return bare !== bareNumber(sub.ending) && !/^[\d.]+$/.test(bare)
}

export function rowLabelParts(
  project: Project | undefined,
  sub: SubPosition | undefined,
  unknownName: string
): RowLabelParts {
  if (!project) return { name: unknownName, nameIsCode: false, subName: null, base: '', ending: '' }
  const subName = sub && subNameSaysMore(sub) ? sub.name.trim() : null
  if (isUnnamed(project))
    return { name: fullReceiver(project, sub), nameIsCode: true, subName, base: '', ending: '' }
  return {
    name: projectName(project),
    nameIsCode: false,
    subName,
    base: project.code.trim(),
    ending: sub?.ending ?? ''
  }
}
