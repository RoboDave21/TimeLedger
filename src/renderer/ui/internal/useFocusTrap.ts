import { useEffect, type RefObject } from 'react'
import { focusInitial, getFocusable } from './focus'

/**
 * Keeps keyboard focus inside `ref` while active (modals). Focuses the first
 * field on open and gives focus back to whatever had it before on close.
 * Focus may still move into other floating layers (`[data-layer]`), e.g. a
 * picker opened from inside the modal.
 */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    const container = ref.current
    if (!active || !container) return
    const previous = document.activeElement as HTMLElement | null
    focusInitial(container)

    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key !== 'Tab') return
      const items = getFocusable(container)
      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) {
        e.preventDefault()
        return
      }
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    const onFocusIn = (e: FocusEvent): void => {
      const target = e.target as HTMLElement | null
      if (!target || container.contains(target)) return
      if (target.closest('[data-layer]')) return
      focusInitial(container)
    }

    container.addEventListener('keydown', onKeyDown)
    document.addEventListener('focusin', onFocusIn)
    return () => {
      container.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('focusin', onFocusIn)
      if (previous && previous.isConnected) previous.focus({ preventScroll: true })
    }
  }, [active, ref])
}
