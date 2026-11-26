import { useLayoutEffect, type RefObject } from 'react'
import { useNav } from './navStore'
import { registerContentScroll } from './screenMemory'
import { getView } from './views'

/**
 * The content area's scroll position per screen: it is read whenever a screen
 * is left (screenMemory.ts) and, on every change of screen, set to where the
 * new screen was left (or to the top for a link that asks for a place). A
 * screen that restores its own position (`ownScroll`, Booking) is left alone.
 */
export function useContentScroll(content: RefObject<HTMLElement | null>): void {
  const arrival = useNav((s) => s.arrival)

  useLayoutEffect(() => registerContentScroll(() => content.current?.scrollTop ?? 0), [content])

  // Runs after the new screen's own layout effects, before paint. Content that
  // is measured after the first paint (charts) gets a second try one frame later.
  useLayoutEffect(() => {
    const el = content.current
    if (!arrival || !el || getView(useNav.getState().view).ownScroll) return
    const top = arrival.scrollTop
    el.scrollTop = top
    if (el.scrollTop === top) return
    const id = window.requestAnimationFrame(() => {
      el.scrollTop = top
    })
    return () => window.cancelAnimationFrame(id)
  }, [arrival, content])
}
