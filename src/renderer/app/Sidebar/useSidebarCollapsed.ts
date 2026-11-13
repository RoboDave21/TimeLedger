import { useState } from 'react'

/** Collapsed (icons only) or expanded sidebar, remembered in localStorage. */

const KEY = 'timeledger.sidebarCollapsed'

function read(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export function useSidebarCollapsed(): [boolean, (collapsed: boolean) => void] {
  const [collapsed, setCollapsed] = useState(read)
  const set = (next: boolean): void => {
    setCollapsed(next)
    try {
      localStorage.setItem(KEY, next ? '1' : '0')
    } catch {
      // Not remembered, but still works for this session.
    }
  }
  return [collapsed, set]
}
