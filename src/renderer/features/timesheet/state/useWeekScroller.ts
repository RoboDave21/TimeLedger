/**
 * The loaded weeks and the scrolling of the timesheet list: grows the window
 * when the user scrolls near either end, and scrolls to a week on request
 * (Today, previous/next, date field, "To assign" chip). The view stays in
 * place while weeks are added or cards change size (see scrollAnchor.ts).
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { mondayOf } from '@shared/calendar'
import type { IsoDate } from '@shared/types'
import {
  extendAfter,
  extendBefore,
  windowAround,
  windowShowing,
  type WeekWindow
} from '../logic/weekWindow'
import { scrollParent, useScrollAnchor } from './scrollAnchor'

/** Distance (px) from an end of the list at which more weeks are loaded. */
const LOAD_MARGIN_PX = 800
/** Space left above a week scrolled to the top. */
const TOP_OFFSET_PX = 12

export interface WeekScroller {
  win: WeekWindow
  listRef: RefObject<HTMLDivElement | null>
  topSentinel: RefObject<HTMLDivElement | null>
  bottomSentinel: RefObject<HTMLDivElement | null>
  /** Loads the week of `date` if needed and scrolls it to the top. */
  scrollToDate: (date: IsoDate) => void
  /** Week at the top of the view; `partial` when its top is scrolled out of view. */
  topWeek: () => { monday: IsoDate; partial: boolean } | null
}

export function useWeekScroller(initialDate: IsoDate): WeekScroller {
  const [win, setWin] = useState(() => windowAround(initialDate))
  const listRef = useRef<HTMLDivElement>(null)
  const topSentinel = useRef<HTMLDivElement>(null)
  const bottomSentinel = useRef<HTMLDivElement>(null)
  const pending = useRef<IsoDate | null>(mondayOf(initialDate))
  const winRef = useRef(win)
  winRef.current = win
  const setAnchor = useScrollAnchor(listRef, `${win.first}|${win.count}`)

  // Jumps instantly: a smooth scroll would be cut short whenever a card that
  // scrolls into view gets its real height and the anchor corrects the position.
  const scrollNow = useCallback(
    (monday: IsoDate): boolean => {
      const list = listRef.current
      const root = scrollParent(list)
      const card = list?.querySelector<HTMLElement>(`[data-week="${monday}"]`)
      if (!root || !card) return false
      const top =
        root.scrollTop +
        card.getBoundingClientRect().top -
        root.getBoundingClientRect().top -
        TOP_OFFSET_PX
      // The target becomes the anchor right away (cards above it may still
      // change size before the scroll event arrives).
      setAnchor(monday, TOP_OFFSET_PX)
      root.scrollTop = top
      return true
    },
    [setAnchor]
  )

  // Scroll requests made while the window was changing run after the render.
  useLayoutEffect(() => {
    const p = pending.current
    if (p && scrollNow(p)) pending.current = null
  })

  const scrollToDate = useCallback(
    (date: IsoDate) => {
      const next = windowShowing(winRef.current, date)
      const monday = mondayOf(date)
      if (next === winRef.current && scrollNow(monday)) return
      // The week is not rendered yet: scroll after the window has grown.
      pending.current = monday
      setWin(next)
    },
    [scrollNow]
  )

  const topWeek = useCallback((): { monday: IsoDate; partial: boolean } | null => {
    const list = listRef.current
    const root = scrollParent(list)
    if (!list || !root) return null
    const limit = root.getBoundingClientRect().top + TOP_OFFSET_PX + 4
    for (const card of list.querySelectorAll<HTMLElement>('[data-week]')) {
      const rect = card.getBoundingClientRect()
      if (rect.bottom > limit) {
        const monday = card.dataset.week
        return monday ? { monday, partial: rect.top < limit - 8 } : null
      }
    }
    return null
  }, [])

  // Load more weeks when a sentinel at either end comes near the view. The
  // observer is renewed after every change, so its first report re-checks and
  // loading continues while a sentinel is still near.
  useEffect(() => {
    const root = scrollParent(listRef.current)
    const top = topSentinel.current
    const bottom = bottomSentinel.current
    if (!root || !top || !bottom) return
    let done = false
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting || done || pending.current) continue
          done = true
          setWin((w) => (e.target === top ? extendBefore(w) : extendAfter(w)))
        }
      },
      { root, rootMargin: `${LOAD_MARGIN_PX}px 0px` }
    )
    io.observe(top)
    io.observe(bottom)
    return () => io.disconnect()
  }, [win.first, win.count])

  return { win, listRef, topSentinel, bottomSentinel, scrollToDate, topWeek }
}
