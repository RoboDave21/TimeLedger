/**
 * One right-click menu for the whole timesheet (instead of one per cell).
 * Cells call `useTimesheetMenu()(event, items)`. When the menu closes, the
 * focus goes back to the element that had it (e.g. the hour cell), so the
 * keyboard flow continues where it was (the shared `useContextMenu` does that).
 */
import { createContext, useContext, type ReactNode } from 'react'
import { useContextMenu, type OpenContextMenu } from '@renderer/ui'

const MenuContext = createContext<OpenContextMenu>(() => {})

export function useTimesheetMenu(): OpenContextMenu {
  return useContext(MenuContext)
}

export function TimesheetMenuProvider({ children }: { children: ReactNode }) {
  // `open` is stable: providing a new one each render would re-render every cell.
  const ctx = useContextMenu()
  return (
    <MenuContext.Provider value={ctx.open}>
      {children}
      {ctx.menu}
    </MenuContext.Provider>
  )
}
