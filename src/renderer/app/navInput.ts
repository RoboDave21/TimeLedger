import { useEffect } from 'react'
import type { NavigateDirection } from '@shared/ipc'
import { onWindowNavigate } from '@renderer/data'
import { hasModalLayer } from '@renderer/ui'
import { goBack, goForward } from './navStore'

/**
 * Back / forward between screens, like a browser (history: navStore.ts):
 *   mouse back / forward buttons   mouseup with button 3 / 4 in the page, and
 *                                  in the desktop app also Windows' app-command
 *                                  (main/window.ts -> onNavigate)
 *   Alt+Left / Alt+Right           not while typing in a field
 * The same press can arrive both ways in the desktop app, so a second request
 * in the same direction within a moment is ignored. Nothing happens while a
 * modal dialog is open.
 */

const SAME_PRESS_MS = 400
const MOUSE_BACK = 3
const MOUSE_FORWARD = 4

let last: { direction: NavigateDirection; source: string; at: number } | null = null

function navigate(direction: NavigateDirection, source: string): void {
  const now = Date.now()
  if (
    last &&
    last.direction === direction &&
    last.source !== source &&
    now - last.at < SAME_PRESS_MS
  )
    return
  last = { direction, source, at: now }
  if (hasModalLayer()) return
  if (direction === 'back') goBack()
  else goForward()
}

function mouseDirection(e: MouseEvent): NavigateDirection | null {
  if (e.button === MOUSE_BACK) return 'back'
  if (e.button === MOUSE_FORWARD) return 'forward'
  return null
}

/** Stops the browser's own back / forward (browser preview) for the side buttons. */
function onMouseDown(e: MouseEvent): void {
  if (mouseDirection(e)) e.preventDefault()
}

function onMouseUp(e: MouseEvent): void {
  const direction = mouseDirection(e)
  if (!direction) return
  e.preventDefault()
  navigate(direction, 'mouse')
}

/** Fields where Alt+arrow belongs to the field (text, choices incl. the app's Select, editable content). */
function isField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.getAttribute('role') === 'combobox'
  )
}

function onKeyDown(e: KeyboardEvent): void {
  if (e.defaultPrevented || !e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
  if (isField(e.target)) return
  e.preventDefault()
  navigate(e.key === 'ArrowLeft' ? 'back' : 'forward', 'keyboard')
}

/** Installs the back / forward inputs while the shell is mounted. */
export function useNavInput(): void {
  useEffect(() => {
    window.addEventListener('mousedown', onMouseDown)
    window.addEventListener('mouseup', onMouseUp)
    window.addEventListener('keydown', onKeyDown)
    const unsubscribe = onWindowNavigate((direction) => navigate(direction, 'window'))
    return () => {
      window.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('keydown', onKeyDown)
      unsubscribe()
    }
  }, [])
}
