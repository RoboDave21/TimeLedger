/**
 * PageUp / PageDown go to the previous / next month, unless a text field has
 * the focus (it may be edited) or a dialog is open.
 */
import { useEffect, useRef } from 'react'
import { hasModalLayer } from '@renderer/ui'

function isTextField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    // The app's Select: PageUp / PageDown move in its list.
    target.getAttribute('role') === 'combobox' ||
    target.isContentEditable
  )
}

export function useMonthKeys(step: (dir: 1 | -1) => void): void {
  const latest = useRef(step)
  latest.current = step
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key !== 'PageUp' && e.key !== 'PageDown') return
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return
      if (isTextField(e.target) || hasModalLayer()) return
      e.preventDefault()
      latest.current(e.key === 'PageUp' ? -1 : 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
