import { useLayoutEffect, useState, type CSSProperties, type RefObject } from 'react'
import { computePosition, type Placement, type Position, type Side } from './position'

/**
 * Positions a fixed floating element next to an anchor (an element, or a point
 * for context menus) and keeps it inside the window while scrolling/resizing.
 * The element is transparent until it has been measured (no jump on open);
 * transparent rather than hidden so focus can already move into it.
 */

export type Anchor = HTMLElement | { x: number; y: number } | null

function anchorRect(anchor: Exclude<Anchor, null>) {
  if (anchor instanceof HTMLElement) {
    const r = anchor.getBoundingClientRect()
    return { x: r.left, y: r.top, width: r.width, height: r.height }
  }
  return { x: anchor.x, y: anchor.y, width: 0, height: 0 }
}

export function useFloatingPosition(
  floatingRef: RefObject<HTMLElement | null>,
  anchor: Anchor,
  open: boolean,
  placement: Placement,
  offset = 4
): { style: CSSProperties; side: Side } {
  const [pos, setPos] = useState<Position | null>(null)

  useLayoutEffect(() => {
    if (!open || !anchor) {
      setPos(null)
      return
    }
    const update = (): void => {
      const el = floatingRef.current
      if (!el) return
      const size = { width: el.offsetWidth, height: el.offsetHeight }
      const view = { width: window.innerWidth, height: window.innerHeight }
      const next = computePosition(anchorRect(anchor), size, view, { placement, offset })
      setPos((prev) =>
        prev &&
        prev.x === next.x &&
        prev.y === next.y &&
        prev.side === next.side &&
        prev.maxHeight === next.maxHeight
          ? prev
          : next
      )
    }
    update()
    const observer = new ResizeObserver(update)
    if (floatingRef.current) observer.observe(floatingRef.current)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open, anchor, placement, offset, floatingRef])

  const style: CSSProperties = pos
    ? { position: 'fixed', left: pos.x, top: pos.y, maxHeight: pos.maxHeight }
    : { position: 'fixed', left: 0, top: 0, opacity: 0, pointerEvents: 'none' }
  return { style, side: pos?.side ?? 'bottom' }
}
