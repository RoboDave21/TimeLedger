import { useCallback, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Menu, type MenuEntry } from './Menu'

export type OpenContextMenu = (e: MouseEvent, items: MenuEntry[]) => void

/**
 * Right-click menus. Usage:
 *   const ctx = useContextMenu()
 *   <tr onContextMenu={(e) => ctx.open(e, [{ label: 'Delete', onSelect: ... }])}>
 *   {ctx.menu}
 * Items are passed at open time so they can depend on the clicked row. `open` is
 * stable (safe to pass to many cells). When the menu closes, focus goes back to
 * the element that had it when the menu opened (the row or cell), so keyboard
 * work continues there - also after Shift+F10 and Escape.
 */
export function useContextMenu(): {
  open: OpenContextMenu
  menu: ReactNode
} {
  const [state, setState] = useState<{
    point: { x: number; y: number }
    items: MenuEntry[]
  } | null>(null)
  const returnTo = useRef<HTMLElement | null>(null)

  const open = useCallback<OpenContextMenu>((e, items) => {
    e.preventDefault()
    const active = document.activeElement
    returnTo.current = active instanceof HTMLElement && active !== document.body ? active : null
    setState({ point: { x: e.clientX, y: e.clientY }, items })
  }, [])

  const close = (): void => {
    setState(null)
    const el = returnTo.current
    returnTo.current = null
    if (el?.isConnected) el.focus({ preventScroll: true })
  }

  const menu = (
    <Menu
      open={state !== null}
      onClose={close}
      anchor={state?.point ?? null}
      items={state?.items ?? []}
      placement="bottom-start"
    />
  )
  return { open, menu }
}
