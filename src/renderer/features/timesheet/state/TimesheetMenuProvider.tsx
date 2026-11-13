/**
 * One right-click menu for the whole timesheet (instead of one per cell).
 * Cells call `useTimesheetMenu()(event, items)`. When the menu closes, the
 * focus goes back to the element that had it (e.g. the hour cell), so the
 * keyboard flow continues where it was.
 */
import { createContext, useContext, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Menu, type MenuEntry } from '@renderer/ui'

type OpenMenu = (e: MouseEvent, items: MenuEntry[]) => void

const MenuContext = createContext<OpenMenu>(() => {})

export function useTimesheetMenu(): OpenMenu {
  return useContext(MenuContext)
}

export function TimesheetMenuProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{
    point: { x: number; y: number }
    items: MenuEntry[]
  } | null>(null)
  const returnTo = useRef<HTMLElement | null>(null)
  // Stable function: providing a new one each render would re-render every cell.
  const open = useRef<OpenMenu>((e, items) => {
    e.preventDefault()
    const active = document.activeElement
    returnTo.current = active instanceof HTMLElement ? active : null
    setState({ point: { x: e.clientX, y: e.clientY }, items })
  })

  const close = (): void => {
    setState(null)
    const el = returnTo.current
    returnTo.current = null
    if (el?.isConnected) el.focus({ preventScroll: true })
  }

  return (
    <MenuContext.Provider value={open.current}>
      {children}
      <Menu
        open={state !== null}
        onClose={close}
        anchor={state?.point ?? null}
        items={state?.items ?? []}
        placement="bottom-start"
      />
    </MenuContext.Provider>
  )
}
