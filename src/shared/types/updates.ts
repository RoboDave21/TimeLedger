/**
 * What the main process tells the UI about updates (Settings > Updates, the
 * "ready" question, the dot on Settings). Two layers, see docs/features/updates.md:
 * `app` = the installer (the whole program), `screen` = the small package of the
 * screen files (the built UI).
 */

/** off = not possible in this copy; none = up to date; error = the last check failed. */
export type UpdateLayerStatus =
  'idle' | 'off' | 'checking' | 'none' | 'downloading' | 'ready' | 'error'

export interface UpdateLayerState {
  status: UpdateLayerStatus
  /** The version being downloaded or ready ('' otherwise). */
  version: string
}

export interface UpdateState {
  /** False when this copy has no update key and no local test feed (any local build). */
  enabled: boolean
  app: UpdateLayerState
  screen: UpdateLayerState
  /** The version of the installed program. */
  appVersion: string
  /** The version of the screen files in use when they come from a package, else ''. */
  screenVersion: string
  /** A check is under way. */
  checking: boolean
  /** When the last check ended (ms since 1970), 0 = never. */
  lastCheck: number
  /** "Check for updates automatically at start". */
  autoCheck: boolean
}

/** Settings > Updates changes only this (stored in `<userData>/app-settings.json`). */
export interface UpdatePrefsPatch {
  autoCheck?: boolean
}
