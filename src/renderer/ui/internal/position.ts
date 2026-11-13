/**
 * Pure placement maths for floating layers (popover, menu, tooltip): put the
 * floating box next to an anchor, flip to the other side when it does not fit
 * (or to the side with more room when neither fits), limit its height to the
 * room on that side, and clamp it inside the window. Tested in position.test.ts.
 */

export type Side = 'top' | 'bottom' | 'left' | 'right'
export type Align = 'start' | 'center' | 'end'
export type Placement = Side | `${Side}-${Exclude<Align, 'center'>}`

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface Size {
  width: number
  height: number
}

export interface PositionOptions {
  placement: Placement
  /** Gap between anchor and floating box. */
  offset?: number
  /** Minimum distance to the window edge. */
  padding?: number
}

export interface Position {
  x: number
  y: number
  side: Side
  /**
   * Room available on the chosen side. Applied as max-height so a tall list
   * scrolls instead of covering its anchor. Depends only on the anchor and the
   * window (never on the content), so applying it cannot cause a resize loop.
   */
  maxHeight: number
}

const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }

export function splitPlacement(p: Placement): { side: Side; align: Align } {
  const [side, align] = p.split('-') as [Side, Align | undefined]
  return { side, align: align ?? 'center' }
}

function place(anchor: Rect, size: Size, side: Side, align: Align, offset: number) {
  let x: number
  let y: number
  if (side === 'top' || side === 'bottom') {
    y = side === 'bottom' ? anchor.y + anchor.height + offset : anchor.y - size.height - offset
    if (align === 'start') x = anchor.x
    else if (align === 'end') x = anchor.x + anchor.width - size.width
    else x = anchor.x + (anchor.width - size.width) / 2
  } else {
    x = side === 'right' ? anchor.x + anchor.width + offset : anchor.x - size.width - offset
    if (align === 'start') y = anchor.y
    else if (align === 'end') y = anchor.y + anchor.height - size.height
    else y = anchor.y + (anchor.height - size.height) / 2
  }
  return { x, y }
}

/** Free space between the anchor and the window edge on one side. */
function room(anchor: Rect, view: Size, side: Side, offset: number, pad: number): number {
  if (side === 'bottom') return view.height - (anchor.y + anchor.height) - offset - pad
  if (side === 'top') return anchor.y - offset - pad
  if (side === 'right') return view.width - (anchor.x + anchor.width) - offset - pad
  return anchor.x - offset - pad
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(v, Math.max(min, max)))
}

/** Returns the top-left corner (viewport coordinates), the side used and the height limit. */
export function computePosition(
  anchor: Rect,
  size: Size,
  view: Size,
  opts: PositionOptions
): Position {
  const offset = opts.offset ?? 4
  const pad = opts.padding ?? 8
  const { side: wanted, align } = splitPlacement(opts.placement)
  const vertical = wanted === 'top' || wanted === 'bottom'
  const needed = vertical ? size.height : size.width
  const roomOf = (s: Side) => room(anchor, view, s, offset, pad)

  let side = wanted
  if (needed > roomOf(wanted)) {
    const other = OPPOSITE[wanted]
    if (needed <= roomOf(other) || roomOf(other) > roomOf(wanted)) side = other
  }

  const maxHeight = Math.max(0, vertical ? roomOf(side) : view.height - 2 * pad)
  const effective = { width: size.width, height: Math.min(size.height, maxHeight) }
  const pos = place(anchor, effective, side, align, offset)
  return {
    x: Math.round(clamp(pos.x, pad, view.width - effective.width - pad)),
    y: Math.round(clamp(pos.y, pad, view.height - effective.height - pad)),
    side,
    maxHeight: Math.floor(maxHeight)
  }
}
