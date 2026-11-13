import { useState, type KeyboardEvent } from 'react'

/**
 * Open/close state for a popup (menu, combobox) plus the props its trigger
 * button needs: ref (the popup anchors to it), click toggles, ArrowDown opens,
 * and the ARIA attributes. Supports controlled `open` / `onOpenChange`.
 */

export interface PopupTriggerProps {
  ref: (el: HTMLElement | null) => void
  onClick: () => void
  onKeyDown: (e: KeyboardEvent<HTMLElement>) => void
  'aria-haspopup': 'menu' | 'listbox' | 'dialog'
  'aria-expanded': boolean
}

export function usePopupTrigger(
  kind: PopupTriggerProps['aria-haspopup'],
  controlled?: { open?: boolean; onOpenChange?: (open: boolean) => void }
) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [ownOpen, setOwnOpen] = useState(false)
  const open = controlled?.open ?? ownOpen
  const setOpen = (next: boolean): void => {
    if (controlled?.open === undefined) setOwnOpen(next)
    controlled?.onOpenChange?.(next)
  }
  const triggerProps: PopupTriggerProps = {
    ref: setAnchor,
    onClick: () => setOpen(!open),
    onKeyDown: (e) => {
      if (e.key === 'ArrowDown' && !open) {
        e.preventDefault()
        setOpen(true)
      }
    },
    'aria-haspopup': kind,
    'aria-expanded': open
  }
  return { open, setOpen, anchor, triggerProps }
}
