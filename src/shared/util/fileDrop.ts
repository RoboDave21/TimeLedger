/**
 * Checks for files dropped onto a drop area (drag and drop), without the
 * DOM: which file name endings a place takes, how many files, and whether a
 * drag carries files at all. The drop area (renderer ui/FileDrop) checks a
 * drop with these before anything is read; the main process checks the
 * paths again. The places and their endings: importers/droppedFiles.ts.
 */

export interface FileDropRule {
  /** Lower-case endings without the dot, like an open dialog's filter. */
  extensions: readonly string[]
  /** Several files at once (as the open dialog allows). */
  multiple: boolean
  /** Most files one drop may hold when `multiple` (default MAX_DROPPED_FILES). */
  max?: number
}

/** More files than this in one drop is not a sensible import. */
export const MAX_DROPPED_FILES = 20

/** Why a drop is not taken: a file of another type, or more files than the place takes. */
export type DropProblem = 'wrongType' | 'tooMany'

/** "Report.TXT" -> "txt"; "" when the name has no ending. Works on names and paths. */
export function fileExtension(name: string): string {
  const base = name.slice(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1)
  const dot = base.lastIndexOf('.')
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : ''
}

/** null when the dropped names fit the rule, else what is wrong (nothing is read then). */
export function dropProblem(rule: FileDropRule, names: readonly string[]): DropProblem | null {
  if (names.length === 0) return 'wrongType'
  if (names.length > (rule.multiple ? (rule.max ?? MAX_DROPPED_FILES) : 1)) return 'tooMany'
  const fits = names.every((n) => rule.extensions.includes(fileExtension(n)))
  return fits ? null : 'wrongType'
}

/** True when a drag carries files (not text or a link): `DataTransfer.types` holds "Files". */
export function isFileDrag(types: readonly string[] | null | undefined): boolean {
  return types?.includes('Files') ?? false
}
