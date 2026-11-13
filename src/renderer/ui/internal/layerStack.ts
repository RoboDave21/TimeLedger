/**
 * Stack of open floating layers (popovers, menus, modals, comboboxes).
 * Only the TOP layer reacts to Escape and to clicks outside it, so a picker
 * inside a modal closes first and the modal stays open. One document listener
 * serves all layers. Elements of layers carry `data-layer` so focus traps can
 * recognise them.
 */

export interface LayerEntry {
  /** Modal layers block global shortcuts and trap focus. */
  modal: boolean
  getElement: () => HTMLElement | null
  /** Elements that count as "inside" (e.g. the button that opened a popover). */
  getIgnored: () => (Element | null | undefined)[]
  onEscape?: () => void
  onOutside?: () => void
}

const stack: LayerEntry[] = []
let listening = false

function top(): LayerEntry | undefined {
  return stack[stack.length - 1]
}

function handleKeyDown(e: KeyboardEvent): void {
  if (e.key !== 'Escape' || e.defaultPrevented) return
  const layer = top()
  if (!layer?.onEscape) return
  e.preventDefault()
  layer.onEscape()
}

function handlePointerDown(e: PointerEvent): void {
  const layer = top()
  if (!layer?.onOutside) return
  const target = e.target as Node | null
  if (!target) return
  if (layer.getElement()?.contains(target)) return
  for (const el of layer.getIgnored()) if (el?.contains(target)) return
  layer.onOutside()
}

function listen(on: boolean): void {
  if (on === listening) return
  listening = on
  if (on) {
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('pointerdown', handlePointerDown, true)
  } else {
    document.removeEventListener('keydown', handleKeyDown)
    document.removeEventListener('pointerdown', handlePointerDown, true)
  }
}

/** Registers a layer as the new top; returns the function that removes it. */
export function pushLayer(entry: LayerEntry): () => void {
  stack.push(entry)
  listen(true)
  return () => {
    const i = stack.indexOf(entry)
    if (i >= 0) stack.splice(i, 1)
    if (stack.length === 0) listen(false)
  }
}

/** True while a modal (Modal, ConfirmDialog, modal Drawer) is open. */
export function hasModalLayer(): boolean {
  return stack.some((l) => l.modal)
}
