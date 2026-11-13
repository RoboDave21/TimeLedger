/**
 * Keeps the week list from jumping. Cards off screen are only estimated
 * (content-visibility) and get their real height when they come near the view;
 * weeks are also added above while scrolling. The browser's own scroll
 * anchoring does not cover these cases reliably, so the list turns it off
 * (overflow-anchor: none) and this module does it by hand: remember which
 * week is at the top of the view and where, and restore that position after
 * any size change or newly added weeks.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import type { IsoDate } from '@shared/types'

export function scrollParent(el: HTMLElement | null): HTMLElement | null {
  for (let p = el?.parentElement ?? null; p; p = p.parentElement) {
    const { overflowY } = getComputedStyle(p)
    if (overflowY === 'auto' || overflowY === 'scroll') return p
  }
  return null
}

interface Anchor {
  week: IsoDate
  /** Distance of the card's top from the top of the scroll area (px). */
  offset: number
}

function cardOf(list: HTMLElement, week: IsoDate): HTMLElement | null {
  return list.querySelector<HTMLElement>(`[data-week="${week}"]`)
}

/** The first card whose bottom is below the top of the scroll area. */
function currentAnchor(list: HTMLElement, root: HTMLElement): Anchor | null {
  const rootTop = root.getBoundingClientRect().top
  for (const card of list.querySelectorAll<HTMLElement>('[data-week]')) {
    const rect = card.getBoundingClientRect()
    if (rect.bottom > rootTop) return { week: card.dataset.week ?? '', offset: rect.top - rootTop }
  }
  return null
}

/**
 * `layoutKey` changes whenever cards are added or removed; the position is
 * restored right after such a render. Returns `setAnchor` for programmatic
 * scrolling (the target week becomes the anchor).
 */
export function useScrollAnchor(
  listRef: RefObject<HTMLElement | null>,
  layoutKey: string
): (week: IsoDate, offset: number) => void {
  const anchor = useRef<Anchor | null>(null)

  const restore = useCallback(() => {
    const list = listRef.current
    const root = scrollParent(list)
    const a = anchor.current
    if (!list || !root || !a) return
    const card = cardOf(list, a.week)
    if (!card) return
    const delta = card.getBoundingClientRect().top - root.getBoundingClientRect().top - a.offset
    if (Math.abs(delta) > 0.5) root.scrollTop += delta
  }, [listRef])

  // Remember the anchor on every scroll (the restore above also scrolls; harmless).
  useEffect(() => {
    const list = listRef.current
    const root = scrollParent(list)
    if (!list || !root) return
    const onScroll = (): void => {
      anchor.current = currentAnchor(list, root) ?? anchor.current
    }
    root.addEventListener('scroll', onScroll, { passive: true })
    return () => root.removeEventListener('scroll', onScroll)
  }, [listRef])

  // Card heights change (rendered for the first time, rows added, panel opened).
  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const ro = new ResizeObserver(restore)
    for (const card of list.querySelectorAll('[data-week]')) ro.observe(card)
    return () => ro.disconnect()
  }, [listRef, layoutKey, restore])

  // Weeks added or removed.
  useLayoutEffect(restore, [layoutKey, restore])

  return useCallback((week, offset) => {
    anchor.current = { week, offset }
  }, [])
}
