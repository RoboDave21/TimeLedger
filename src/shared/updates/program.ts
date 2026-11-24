/**
 * Which program a screen package may run on (docs/features/updates.md). The
 * screen files call the preload and main by name, so a package runs only on a
 * program part it was built with. Since 0.4 every installed program knows its
 * own fingerprint and every package names the fingerprint it needs; older
 * packages and programs only know the exact program version.
 */
import { cleanHash } from './releaseFiles'

/** The running program: its version and its fingerprint ('' = unknown: a local build or an old copy). */
export interface ProgramId {
  version: string
  hash: string
}

/** What a package (manifest or unpacked folder) says it needs. */
export interface ProgramNeeds {
  /** The program version it was built with (every package has it). */
  needsApp: string
  /** The fingerprint of the program part it was built with ('' = an old package without one). */
  needsHash: string
}

/**
 * True when a package may run on `program`: the same fingerprint when both are
 * known (the version does not matter then), else exactly the same program version
 * (the rule before 0.4, still safe: a release's own installer has that program).
 */
export function fitsProgram(needs: ProgramNeeds, program: ProgramId): boolean {
  const theirs = cleanHash(needs.needsHash)
  const own = cleanHash(program.hash)
  if (theirs && own) return theirs === own
  return needs.needsApp === program.version
}
