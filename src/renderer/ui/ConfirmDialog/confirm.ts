import type { ReactNode } from 'react'
import { create } from 'zustand'

/**
 * Promise API for yes/no questions:
 *   if (await confirm({ title: 'Delete project?', message: '...', confirmLabel: 'Delete', tone: 'danger' })) ...
 * Rendered by <ConfirmHost/>, which the app shell mounts once. Requests queue up
 * if several are asked at once.
 */

export interface ConfirmOptions {
  title: ReactNode
  message?: ReactNode
  /** Default "OK"; use a verb that names the action ("Delete", "Replace"). */
  confirmLabel?: string
  cancelLabel?: string
  /** 'danger' = destructive (red button, Cancel is focused first). */
  tone?: 'default' | 'danger'
}

interface ConfirmRequest extends ConfirmOptions {
  id: number
  resolve: (ok: boolean) => void
}

interface ConfirmState {
  queue: ConfirmRequest[]
}

export const useConfirmStore = create<ConfirmState>()(() => ({ queue: [] }))

let nextId = 1

export function confirm(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const request: ConfirmRequest = { ...options, id: nextId++, resolve }
    useConfirmStore.setState((s) => ({ queue: [...s.queue, request] }))
  })
}

/** Answers the current (first) request. Used by ConfirmHost. */
export function answerConfirm(id: number, ok: boolean): void {
  const { queue } = useConfirmStore.getState()
  const request = queue.find((r) => r.id === id)
  if (!request) return
  useConfirmStore.setState({ queue: queue.filter((r) => r.id !== id) })
  request.resolve(ok)
}
