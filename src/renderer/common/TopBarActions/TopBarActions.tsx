import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * Lets a view put its own controls into the app's top bar (between the title
 * and the status chips), e.g. the timesheet's week navigation:
 *   <TopBarActions><Button ...>Today</Button></TopBarActions>
 * The shell provides the slot element; the controls disappear with the view.
 */

export const TopBarSlotContext = createContext<HTMLElement | null>(null)

export function TopBarActions({ children }: { children: ReactNode }) {
  const slot = useContext(TopBarSlotContext)
  return slot ? createPortal(children, slot) : null
}
