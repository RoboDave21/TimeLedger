/**
 * Whether a file is being dragged over the window right now, for every drop
 * area (FileDropZone) at once, and the guard that a file dropped anywhere
 * else never opens in the window. Installed once at start (main.tsx).
 *
 * `dragover` fires about every 50 ms while a drag is over the window, even
 * when the mouse rests; when it stops (left the window, Esc) the drag is over.
 */
import { useSyncExternalStore } from 'react'
import { isFileDrag } from '@shared/util'

const END_AFTER_MS = 200

let dragging = false
let endTimer: ReturnType<typeof setTimeout> | undefined
let installed = false
const listeners = new Set<() => void>()

function setDragging(next: boolean): void {
  if (dragging === next) return
  dragging = next
  for (const listener of listeners) listener()
}

function onDragOver(event: DragEvent): void {
  if (!isFileDrag(event.dataTransfer?.types)) return
  setDragging(true)
  clearTimeout(endTimer)
  endTimer = setTimeout(() => setDragging(false), END_AFTER_MS)
  // Not over a drop area (it would have taken the event): show "no drop here".
  if (!event.defaultPrevented && event.dataTransfer) {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'none'
  }
}

function onDrop(event: DragEvent): void {
  // Never let the browser / Electron open the file in place of the app.
  if (isFileDrag(event.dataTransfer?.types)) event.preventDefault()
  clearTimeout(endTimer)
  setDragging(false)
}

/** Adds the window listeners once. */
export function installFileDropGuard(): void {
  if (installed) return
  installed = true
  window.addEventListener('dragenter', onDragOver)
  window.addEventListener('dragover', onDragOver)
  window.addEventListener('drop', onDrop)
}

function subscribe(listener: () => void): () => void {
  installFileDropGuard()
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** True while a file is dragged over the window. */
export function useFileDragActive(): boolean {
  return useSyncExternalStore(subscribe, () => dragging)
}
