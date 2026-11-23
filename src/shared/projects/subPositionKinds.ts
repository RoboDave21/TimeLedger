import type { Project, SubPositionKind, SubPositionSettings, SubPositionTemplate } from '../types'
import { hasSubPositions, subPositionsFromTemplates } from './targets'

/**
 * Kinds of projects that are booked on sub-positions (Settings >
 * Sub-positions, one block per kind): which receivers belong to a kind
 * (its beginnings, longest wins) and the sub-positions new such projects get.
 * Plus the load-time conversion of the 0.3.0 settings shape.
 * See docs/features/projects.md ("Sub-positions").
 */

/** A typed beginning as stored: spaces removed, upper case ("maf " -> "MAF"). */
export function cleanPrefix(text: string): string {
  return text.replace(/\s+/g, '').toUpperCase()
}

/**
 * The kind a receiver belongs to: the kind with the longest beginning the
 * receiver starts with (case ignored). Undefined when none fits.
 */
export function kindForReceiver(
  code: string,
  settings: SubPositionSettings
): SubPositionKind | undefined {
  const c = code.trim().toUpperCase()
  let best: SubPositionKind | undefined
  let bestLength = 0
  for (const kind of settings.kinds) {
    for (const prefix of kind.prefixes) {
      if (prefix.length > bestLength && c.startsWith(prefix)) {
        best = kind
        bestLength = prefix.length
      }
    }
  }
  return best
}

/** The kind that already has this beginning (other than `exceptKindId`). */
export function kindWithPrefix(
  settings: SubPositionSettings,
  prefix: string,
  exceptKindId?: string
): SubPositionKind | undefined {
  const p = cleanPrefix(prefix)
  return settings.kinds.find((k) => k.id !== exceptKindId && k.prefixes.includes(p))
}

/** The default sub-positions of all kinds, each ending once (the first kind's name wins). */
export function allDefaultTemplates(settings: SubPositionSettings): SubPositionTemplate[] {
  const seen = new Set<string>()
  const result: SubPositionTemplate[] = []
  for (const kind of settings.kinds) {
    for (const t of kind.defaults) {
      const key = t.ending.toUpperCase()
      if (seen.has(key)) continue
      seen.add(key)
      result.push(t)
    }
  }
  return result
}

/**
 * A project without sub-positions whose receiver belongs to a kind gets a
 * copy of that kind's default sub-positions; any other project comes back unchanged.
 */
export function withDefaultSubPositions(project: Project, settings: SubPositionSettings): Project {
  if (hasSubPositions(project)) return project
  const kind = kindForReceiver(project.code, settings)
  if (!kind || kind.defaults.length === 0) return project
  return { ...project, subPositions: subPositionsFromTemplates(kind.defaults) }
}

/** Projects of the kind that have no sub-positions yet (Settings offers the defaults). */
export function projectsWithoutSubPositions(
  projects: readonly Project[],
  settings: SubPositionSettings,
  kindId: string
): Project[] {
  return projects.filter(
    (p) => !hasSubPositions(p) && kindForReceiver(p.code, settings)?.id === kindId
  )
}

/** For new users: AF projects (also with an "M" in front), no sub-positions yet. */
export function defaultSubPositionSettings(): SubPositionSettings {
  return { kinds: [{ id: 'kind-1', prefixes: ['AF', 'MAF'], defaults: [] }] }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function templatesOf(value: unknown, at: string): SubPositionTemplate[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((t, i) =>
    isObject(t) && typeof t.name === 'string' && typeof t.ending === 'string'
      ? [{ id: typeof t.id === 'string' ? t.id : `sub-${at}-${i}`, name: t.name, ending: t.ending }]
      : []
  )
}

/**
 * Stored sub-position settings made ready to use (on load; settings are
 * deep-merged over the defaults, which would keep stale keys):
 * - `{ kinds }` (this version): cleaned - beginnings upper case, each once;
 * - `{ prefix, defaults }` (0.3.0): one kind with the beginnings prefix and
 *   "M" + prefix - exactly what matched before - and the same defaults. A
 *   missing prefix was "AF" (the old default). An empty prefix matched
 *   nothing: no kind, or a kind without beginnings that keeps the defaults;
 * - nothing stored: the defaults for new users.
 */
export function normalizeSubPositionSettings(raw: unknown): SubPositionSettings {
  if (!isObject(raw)) return defaultSubPositionSettings()
  if (Array.isArray(raw.kinds)) {
    const used = new Set<string>()
    const kinds = raw.kinds.filter(isObject).map((k, i): SubPositionKind => {
      const prefixes: string[] = []
      for (const p of Array.isArray(k.prefixes) ? k.prefixes : []) {
        const clean = typeof p === 'string' ? cleanPrefix(p) : ''
        if (clean === '' || used.has(clean)) continue
        used.add(clean)
        prefixes.push(clean)
      }
      const id = typeof k.id === 'string' && k.id !== '' ? k.id : `kind-n${i + 1}`
      return { id, prefixes, defaults: templatesOf(k.defaults, id) }
    })
    return { kinds }
  }
  const prefix = cleanPrefix(typeof raw.prefix === 'string' ? raw.prefix : 'AF')
  const defaults = templatesOf(raw.defaults, 'kind-1')
  if (prefix === '')
    return { kinds: defaults.length ? [{ id: 'kind-1', prefixes: [], defaults }] : [] }
  return { kinds: [{ id: 'kind-1', prefixes: [prefix, `M${prefix}`], defaults }] }
}
