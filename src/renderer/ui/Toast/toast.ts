import { create } from 'zustand'

/**
 * Short-lived feedback after an action, shown bottom-right by <ToastViewport/>
 * (mounted once by the app shell):
 *   toast.success('Copied 12 lines')
 *   toast.error('Could not save')
 *   toast.info('Project archived', { action: { label: 'Undo', onClick: undo } })
 * Toasts disappear by themselves (errors stay longer) and pause while hovered.
 */

export type ToastTone = 'success' | 'error' | 'info'

export interface ToastOptions {
  /** One button in the toast; clicking it also closes the toast. */
  action?: { label: string; onClick: () => void }
  /** Milliseconds; default 4000 (error 8000, with action 6000). 0 = stays until closed. */
  duration?: number
}

export interface ToastItem extends ToastOptions {
  id: number
  tone: ToastTone
  text: string
  duration: number
}

const MAX_VISIBLE = 4

export const useToastStore = create<{ toasts: ToastItem[] }>()(() => ({ toasts: [] }))

let nextId = 1

function show(tone: ToastTone, text: string, opts: ToastOptions = {}): number {
  const id = nextId++
  const fallback = tone === 'error' ? 8000 : opts.action ? 6000 : 4000
  const item: ToastItem = { ...opts, id, tone, text, duration: opts.duration ?? fallback }
  useToastStore.setState((s) => ({ toasts: [...s.toasts, item].slice(-MAX_VISIBLE) }))
  return id
}

export function dismissToast(id: number): void {
  useToastStore.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
}

export const toast = {
  success: (text: string, opts?: ToastOptions) => show('success', text, opts),
  error: (text: string, opts?: ToastOptions) => show('error', text, opts),
  info: (text: string, opts?: ToastOptions) => show('info', text, opts),
  dismiss: dismissToast
}
