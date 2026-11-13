import { useEffect } from 'react'
import { redo, undo } from '@renderer/data'
import { hasModalLayer } from '@renderer/ui'
import { goTo } from './navStore'
import { availableViews } from './views'

/**
 * Global keyboard shortcuts, all in one place:
 *   Ctrl+1..6           switch views (from the registry in views.ts)
 *   Ctrl+Z              undo
 *   Ctrl+Y, Ctrl+Shift+Z redo
 * Undo/redo are left to the text field when the focus is in a field with its
 * own pending edit (so Ctrl+Z undoes typing first). Nothing fires while a modal
 * dialog is open.
 */

const TEXT_INPUT_TYPES = new Set([
  'text',
  'search',
  'email',
  'url',
  'tel',
  'password',
  'number',
  ''
])

/** Value of each text field when it received focus, to tell whether it was edited since. */
const valueAtFocus = new WeakMap<Element, string>()

function onFocusIn(e: FocusEvent): void {
  const el = e.target
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
    valueAtFocus.set(el, el.value)
}

function hasPendingTextEdit(target: EventTarget | null): boolean {
  if (target instanceof HTMLElement && target.isContentEditable) return true
  const isText =
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLInputElement && TEXT_INPUT_TYPES.has(target.type))
  if (!isText) return false
  // HoursInput/ClockInput say it themselves; other fields: edited since focus?
  const pending = target.getAttribute('data-pending')
  if (pending !== null) return pending === 'true'
  return valueAtFocus.get(target) !== target.value
}

function shortcutOf(e: KeyboardEvent): string {
  const key = e.key.length === 1 ? e.key.toUpperCase() : e.key
  return `Ctrl+${e.shiftKey ? 'Shift+' : ''}${key}`
}

function onKeyDown(e: KeyboardEvent): void {
  if (e.defaultPrevented || !(e.ctrlKey || e.metaKey) || e.altKey) return
  if (hasModalLayer()) return
  const combo = shortcutOf(e)

  const view = availableViews().find((v) => v.shortcut === combo)
  if (view) {
    e.preventDefault()
    goTo(view.id)
    return
  }

  const isUndo = combo === 'Ctrl+Z'
  const isRedo = combo === 'Ctrl+Y' || combo === 'Ctrl+Shift+Z'
  if (!isUndo && !isRedo) return
  if (hasPendingTextEdit(e.target)) return
  e.preventDefault()
  if (isUndo) undo()
  else redo()
}

/** Installs the global shortcuts while the shell is mounted. */
export function useGlobalShortcuts(): void {
  useEffect(() => {
    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('focusin', onFocusIn)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('focusin', onFocusIn)
    }
  }, [])
}
