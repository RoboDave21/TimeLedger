import type { NavParams, ViewId } from './navStore'

/**
 * How each screen was last left in this session, so the sidebar and Ctrl+1..7
 * bring it back exactly like that (docs/features/app-shell.md, "Every screen
 * keeps its place"). In memory only: an app start begins every screen at its
 * start position. Used by navStore (which records it when a screen is left)
 * and AppShell (which lends the content area's scroll position).
 */

/** The snapshot params of each screen when it was last left (no back link). */
const lastParams = new Map<ViewId, NavParams>()
/** The content area's scroll position of each screen when it was last left. */
const lastScroll = new Map<ViewId, number>()
/** Reads the content area's scroll position (set by AppShell). */
let readScroll: (() => number) | null = null

/** AppShell lends the content area; returns the function that ends it. */
export function registerContentScroll(read: () => number): () => void {
  readScroll = read
  return () => {
    if (readScroll === read) readScroll = null
  }
}

/** Called by navStore whenever a screen is left (any way). */
export function rememberLeft(view: ViewId, params: NavParams): void {
  lastParams.set(view, params)
  if (readScroll) lastScroll.set(view, readScroll())
}

/** The params a screen was last left with ({} before its first visit). */
export function lastParamsOf(view: ViewId): NavParams {
  return { ...lastParams.get(view) }
}

/** Where the content area of a screen was scrolled when it was last left (0 before). */
export function lastScrollOf(view: ViewId): number {
  return lastScroll.get(view) ?? 0
}

/** For tests: forget everything, like an app start. */
export function resetScreenMemory(): void {
  lastParams.clear()
  lastScroll.clear()
  readScroll = null
}
