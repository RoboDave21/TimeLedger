import { useState, type MouseEvent, type ReactNode } from 'react'
import { Menu, type MenuEntry } from './Menu'

/**
 * Right-click menus. Usage:
 *   const ctx = useContextMenu()
 *   <tr onContextMenu={(e) => ctx.open(e, [{ label: 'Delete', onSelect: ... }])}>
 *   {ctx.menu}
 * Items are passed at open time so they can depend on the clicked row.
 */
export function useContextMenu(): {
  open: (e: MouseEvent, items: MenuEntry[]) => void
  menu: ReactNode
} {
  const [state, setState] = useState<{
    point: { x: number; y: number }
    items: MenuEntry[]
  } | null>(null)
  const open = (e: MouseEvent, items: MenuEntry[]): void => {
    e.preventDefault()
    setState({ point: { x: e.clientX, y: e.clientY }, items })
  }
  const menu = (
    <Menu
      open={state !== null}
      onClose={() => setState(null)}
      anchor={state?.point ?? null}
      items={state?.items ?? []}
      placement="bottom-start"
    />
  )
  return { open, menu }
}
