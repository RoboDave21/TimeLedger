import { cleanPrefix, kindWithPrefix } from '@shared/projects'
import type { SubPositionKind, SubPositionTemplate } from '@shared/types'
import { newId } from '@shared/util'
import { UserError } from '../errors'
import type { UndoLabel } from '../history'
import { getData } from '../store'
import { updateSettings } from './settingsActions'
import { cleanSubPositions } from './subPositionActions'

/**
 * Settings > Sub-positions: the kinds of projects with sub-positions, their
 * receiver beginnings and their default sub-positions
 * (docs/features/settings.md, docs/features/projects.md "Sub-positions").
 * Every change is one undo step.
 */

function updateKinds(
  fn: (kinds: SubPositionKind[]) => SubPositionKind[],
  label: UndoLabel = 'changeSubPositions'
): boolean {
  return updateSettings(
    (s) => ({ ...s, subPositions: { ...s.subPositions, kinds: fn(s.subPositions.kinds) } }),
    label
  )
}

function updateKind(kindId: string, fn: (kind: SubPositionKind) => SubPositionKind): boolean {
  return updateKinds((kinds) => kinds.map((k) => (k.id === kindId ? fn(k) : k)))
}

function defaultsOf(kindId: string): SubPositionTemplate[] {
  return getData().settings.subPositions.kinds.find((k) => k.id === kindId)?.defaults ?? []
}

/**
 * A typed beginning made ready to store ("maf" -> "MAF"). Throws a UserError
 * when it is empty or already belongs to a kind (each beginning in one kind only).
 */
function checkedPrefix(text: string): string {
  const prefix = cleanPrefix(text)
  if (prefix === '') throw new UserError('errors.subPositionPrefixMissing')
  const owner = kindWithPrefix(getData().settings.subPositions, prefix)
  if (owner)
    throw new UserError('errors.subPositionPrefixTaken', {
      prefix,
      kind: owner.prefixes.join(' / ')
    })
  return prefix
}

/** A new kind with its first beginning and no sub-positions yet; returns its id. */
export function addSubPositionKind(firstPrefix: string): string {
  const prefix = checkedPrefix(firstPrefix)
  const id = newId('kind')
  updateKinds((kinds) => [...kinds, { id, prefixes: [prefix], defaults: [] }], 'addSubPositionKind')
  return id
}

/** Removes a kind with its beginnings and default sub-positions (projects keep theirs). */
export function removeSubPositionKind(kindId: string): boolean {
  return updateKinds((kinds) => kinds.filter((k) => k.id !== kindId), 'removeSubPositionKind')
}

export function addSubPositionPrefix(kindId: string, text: string): boolean {
  const prefix = checkedPrefix(text)
  return updateKind(kindId, (k) => ({ ...k, prefixes: [...k.prefixes, prefix] }))
}

export function removeSubPositionPrefix(kindId: string, prefix: string): boolean {
  return updateKind(kindId, (k) => ({ ...k, prefixes: k.prefixes.filter((p) => p !== prefix) }))
}

/** Adds a default sub-position at the end of the kind's list; returns its id. */
export function addDefaultSubPosition(kindId: string, name: string, ending: string): string {
  const id = newId('sub')
  const defaults = cleanSubPositions([...defaultsOf(kindId), { id, name, ending }])
  updateKind(kindId, (k) => ({ ...k, defaults }))
  return id
}

/** Renames a default sub-position or changes its ending. */
export function updateDefaultSubPosition(
  kindId: string,
  id: string,
  patch: Partial<Pick<SubPositionTemplate, 'name' | 'ending'>>
): boolean {
  const defaults = cleanSubPositions(
    defaultsOf(kindId).map((t) => (t.id === id ? { ...t, ...patch } : t))
  )
  return updateKind(kindId, (k) => ({ ...k, defaults }))
}

export function removeDefaultSubPosition(kindId: string, id: string): boolean {
  return updateKind(kindId, (k) => ({ ...k, defaults: k.defaults.filter((t) => t.id !== id) }))
}

/** Moves a default sub-position one place up (-1) or down (+1). */
export function moveDefaultSubPosition(kindId: string, id: string, step: -1 | 1): boolean {
  return updateKind(kindId, (k) => {
    const list = [...k.defaults]
    const i = list.findIndex((t) => t.id === id)
    const j = i + step
    if (i < 0 || j < 0 || j >= list.length) return k
    ;[list[i], list[j]] = [list[j], list[i]]
    return { ...k, defaults: list }
  })
}
