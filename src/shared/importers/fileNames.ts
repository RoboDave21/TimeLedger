/**
 * Read files with the same name from different folders (two "Zeitnachweis.txt"
 * in "2024-01" and "2024-02") are different files: when files are added to
 * the read ones, a file from the same place (its path; without one - the
 * browser preview, pasted text - its name) is read again in its place,
 * while a file of the same name from another folder is kept next to it. All
 * files sharing a name are then shown with their folder ("2024-01/Zeitnachweis.txt"),
 * so the preview and the problem list tell them apart. Used by the SAP
 * statements, SAP bookings and project list imports. Doc:
 * docs/features/import-problems.md ("Same file name").
 */

/** Where a read file comes from: its own name and, in the desktop app, its path. */
export interface FileOrigin {
  /** The file's own name (without folder). */
  name: string
  path?: string
}

/** "C:\data\2024-01\Zeitnachweis.txt" -> "2024-01"; '' when there is no folder. */
export function folderName(path: string): string {
  const parts = path.split(/[\\/]+/).filter((p) => p !== '')
  return parts.length >= 2 ? parts[parts.length - 2] : ''
}

/** "C:\data\2024-01\Zeitnachweis.txt" -> "Zeitnachweis.txt". */
export function baseName(path: string): string {
  const parts = path.split(/[\\/]+/).filter((p) => p !== '')
  return parts[parts.length - 1] ?? path
}

/** A read file's origin: its path's own name, else its (never renamed) name. */
export function originOf(fileName: string, path: string | undefined): FileOrigin {
  return path ? { name: baseName(path), path } : { name: fileName }
}

/** The name a file is shown with: with its folder when another read file has the same name. */
function shownName(origin: FileOrigin, all: readonly FileOrigin[]): string {
  const sameName = all.filter((o) => o.name === origin.name)
  const places = new Set(sameName.map((o) => o.path ?? o.name))
  const folder = origin.path ? folderName(origin.path) : ''
  return places.size > 1 && folder !== '' ? `${folder}/${origin.name}` : origin.name
}

const samePlace = (a: FileOrigin, b: FileOrigin): boolean =>
  a.path !== undefined && b.path !== undefined ? a.path === b.path : a.name === b.name

/**
 * `added` after `kept`: a kept file from the same place as an added one goes
 * (the added one is read again in its place), the rest stays; every file is
 * renamed (`rename`) to its shown name.
 */
export function mergeReadFiles<T>(
  kept: readonly T[],
  added: readonly T[],
  originOf: (item: T) => FileOrigin,
  rename: (item: T, shown: string) => T
): T[] {
  const fresh = added.filter(
    (a, i) => !added.slice(i + 1).some((b) => samePlace(originOf(a), originOf(b)))
  )
  const all = [
    ...kept.filter((k) => !fresh.some((a) => samePlace(originOf(k), originOf(a)))),
    ...fresh
  ]
  const origins = all.map(originOf)
  return all.map((item, i) => rename(item, shownName(origins[i], origins)))
}
