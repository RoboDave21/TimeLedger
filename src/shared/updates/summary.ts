/**
 * The update state in one plain answer for Settings > Updates (and the dot on
 * Settings): what to say and what the one button does. The installer comes first:
 * it brings newer screen files itself.
 */
import type { UpdateState } from '../types'

export type UpdateSummary =
  | { kind: 'notSetUp' }
  | { kind: 'ready'; version: string; action: 'install' | 'restart' }
  | { kind: 'downloading'; version: string }
  | { kind: 'checking' }
  | { kind: 'error' }
  | { kind: 'upToDate' }
  | { kind: 'notChecked' }

export function summarizeUpdates(s: UpdateState): UpdateSummary {
  if (!s.enabled) return { kind: 'notSetUp' }
  const { app, screen } = s
  if (app.status === 'ready') return { kind: 'ready', version: app.version, action: 'install' }
  if (screen.status === 'ready')
    return { kind: 'ready', version: screen.version, action: 'restart' }
  if (app.status === 'downloading') return { kind: 'downloading', version: app.version }
  if (screen.status === 'downloading') return { kind: 'downloading', version: screen.version }
  if (s.checking || app.status === 'checking' || screen.status === 'checking')
    return { kind: 'checking' }
  if (app.status === 'error' || screen.status === 'error') return { kind: 'error' }
  if (app.status === 'none' || screen.status === 'none') return { kind: 'upToDate' }
  return { kind: 'notChecked' }
}

/** True when an update waits for its restart (the dot on Settings and on "Updates"). */
export function updateIsReady(s: UpdateState | null): boolean {
  return !!s && summarizeUpdates(s).kind === 'ready'
}
