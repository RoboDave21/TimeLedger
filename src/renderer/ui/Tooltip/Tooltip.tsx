import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type HTMLAttributes,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref
} from 'react'
import { Kbd } from '../Kbd/Kbd'
import { Portal } from '../internal/Portal'
import type { Placement } from '../internal/position'
import { useFloatingPosition } from '../internal/useFloatingPosition'
import { useMergedRef } from '../internal/useMergedRef'
import styles from './Tooltip.module.css'

type TriggerProps = HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLElement> }

export interface TooltipProps {
  /** Short text; keep it to one line. */
  content: ReactNode
  /** Optional shortcut shown as key caps, e.g. "Ctrl+Z". */
  shortcut?: string
  placement?: Placement
  /**
   * Link the tooltip as description of the trigger (aria-describedby). Turn off
   * when the trigger's aria-label already says the same (IconButton does).
   */
  describe?: boolean
  disabled?: boolean
  /** Exactly one element that accepts a ref and mouse/focus handlers. */
  children: ReactElement<TriggerProps>
}

const SHOW_DELAY_MS = 450

/**
 * Small text label shown on hover (after a short delay) and on keyboard focus.
 * Not for essential information - touch and screen-reader users may not see it.
 */
export function Tooltip({
  content,
  shortcut,
  placement = 'top',
  describe = true,
  disabled = false,
  children
}: TooltipProps) {
  const id = useId()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [open, setOpen] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const floatingRef = useRef<HTMLDivElement>(null)
  const { style } = useFloatingPosition(floatingRef, anchor, open, placement, 6)
  const childProps = children.props
  const ref = useMergedRef<HTMLElement>(setAnchor, childProps.ref)

  const show = (delay: number): void => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOpen(true), delay)
  }
  const hide = (): void => {
    window.clearTimeout(timer.current)
    setOpen(false)
  }

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') hide()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [open])

  const visible = open && !disabled && content !== '' && content != null

  const trigger = cloneElement(children, {
    ref,
    'aria-describedby': describe && visible ? id : childProps['aria-describedby'],
    onMouseEnter: (e: MouseEvent<HTMLElement>) => {
      childProps.onMouseEnter?.(e)
      show(SHOW_DELAY_MS)
    },
    onMouseLeave: (e: MouseEvent<HTMLElement>) => {
      childProps.onMouseLeave?.(e)
      hide()
    },
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      childProps.onPointerDown?.(e)
      hide()
    },
    onFocus: (e: FocusEvent<HTMLElement>) => {
      childProps.onFocus?.(e)
      // Only keyboard focus shows the tooltip immediately; mouse focus waits for hover.
      if (e.currentTarget.matches(':focus-visible')) show(0)
    },
    onBlur: (e: FocusEvent<HTMLElement>) => {
      childProps.onBlur?.(e)
      hide()
    }
  })

  return (
    <>
      {trigger}
      {visible && (
        <Portal>
          <div ref={floatingRef} id={id} role="tooltip" className={styles.tooltip} style={style}>
            <span>{content}</span>
            {shortcut && <Kbd keys={shortcut} className={styles.kbd} />}
          </div>
        </Portal>
      )}
    </>
  )
}
