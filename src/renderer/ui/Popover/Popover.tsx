import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { cx } from '../internal/cx'
import { focusInitial } from '../internal/focus'
import { Portal } from '../internal/Portal'
import type { Placement } from '../internal/position'
import { useFloatingPosition, type Anchor } from '../internal/useFloatingPosition'
import { useLayer } from '../internal/useLayer'
import styles from './Popover.module.css'

export interface PopoverProps {
  open: boolean
  /** Called on Escape and on a click outside (the anchor itself does not count). */
  onClose: () => void
  /** Element to attach to, or a point (context menus). */
  anchor: Anchor
  placement?: Placement
  /** Where focus goes on open: first focusable child (default), the panel itself, or nowhere. */
  initialFocus?: 'first' | 'container' | 'none'
  /** Make the popover at least as wide as the anchor element. */
  matchAnchorWidth?: boolean
  role?: string
  id?: string
  'aria-label'?: string
  className?: string
  style?: CSSProperties
  children: ReactNode
}

/**
 * A floating panel anchored to an element or a point. Stays inside the window,
 * closes on Escape / outside click, and returns focus to the anchor when it
 * closes while focus was inside. Building block for Menu and Combobox; use it
 * directly for small custom panels (filters, quick editors).
 */
export function Popover({
  open,
  onClose,
  anchor,
  placement = 'bottom-start',
  initialFocus = 'first',
  matchAnchorWidth,
  role,
  id,
  className,
  style,
  children,
  ...aria
}: PopoverProps) {
  const ref = useRef<HTMLDivElement>(null)
  const hadFocus = useRef(false)
  const { style: posStyle } = useFloatingPosition(ref, anchor, open, placement)
  const anchorEl = anchor instanceof HTMLElement ? anchor : null

  useLayer(open, {
    ref,
    ignore: () => [anchorEl],
    onEscape: onClose,
    onOutside: onClose
  })

  useEffect(() => {
    if (!open) return
    const el = ref.current
    if (el && initialFocus === 'first') focusInitial(el)
    else if (el && initialFocus === 'container') el.focus({ preventScroll: true })
    return () => {
      if (hadFocus.current && anchorEl?.isConnected) anchorEl.focus({ preventScroll: true })
      hadFocus.current = false
    }
  }, [open])

  if (!open) return null
  const minWidth = matchAnchorWidth && anchorEl ? anchorEl.offsetWidth : undefined
  return (
    <Portal>
      <div
        ref={ref}
        id={id}
        role={role}
        aria-label={aria['aria-label']}
        tabIndex={-1}
        data-layer=""
        className={cx(styles.popover, className)}
        style={{ ...posStyle, minWidth, ...style }}
        onFocus={() => {
          hadFocus.current = true
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hadFocus.current = false
        }}
      >
        {children}
      </div>
    </Portal>
  )
}
