import type { Project } from '../types'

/**
 * Projects that are one SAP project in two spellings: at a changeover SAP
 * put an "M" in front of old receivers (AG100123 -> MAG100123, AF -> MAF,
 * EN -> MEN).
 * Data from before the spellings were remembered (0.5.13) can hold both as
 * two projects; the Projects screen offers to merge them (mergeProjects.ts).
 * Doc: docs/features/projects.md ("Merging AG / MAG pairs").
 */

/**
 * The key a receiver is matched by: upper case, no spaces, a leading "M"
 * before AG / AF / EN dropped (the same rule as the imports' matching). EN
 * only before a digit ("MEN3056" = "EN3056"), so a code that merely starts
 * with the letters MEN is not touched.
 */
export function receiverMatchKey(code: string): string {
  return code
    .replace(/\s+/g, '')
    .toUpperCase()
    .replace(/^M(?=A[GF]|EN\d)/, '')
}

const plain = (code: string): string => code.replace(/\s+/g, '').toUpperCase()

/** Whether the receiver is the newer spelling (with the "M" in front). */
export function hasMSpelling(code: string): boolean {
  return plain(code) !== receiverMatchKey(code)
}

/** Two projects are such a pair: the same number, one with and one without the "M". */
export function isMergePair(a: Project, b: Project): boolean {
  if (a.id === b.id || a.code.trim() === '' || b.code.trim() === '') return false
  if (receiverMatchKey(a.code) !== receiverMatchKey(b.code)) return false
  return hasMSpelling(a.code) !== hasMSpelling(b.code)
}

/** Per project id: the projects it could be merged with (projects without a pair are left out). */
export function mergePartners(projects: readonly Project[]): Map<string, Project[]> {
  const byKey = new Map<string, Project[]>()
  for (const p of projects) {
    if (p.code.trim() === '') continue
    const key = receiverMatchKey(p.code)
    byKey.set(key, [...(byKey.get(key) ?? []), p])
  }
  const out = new Map<string, Project[]>()
  for (const group of byKey.values()) {
    if (group.length < 2) continue
    for (const p of group) {
      const partners = group.filter((o) => isMergePair(p, o))
      if (partners.length > 0) out.set(p.id, partners)
    }
  }
  return out
}

/** The pair as [older spelling, newer spelling] (the one with the "M" is newer). */
export function pairInOrder(a: Project, b: Project): [older: Project, newer: Project] {
  return hasMSpelling(a.code) ? [b, a] : [a, b]
}
