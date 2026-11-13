import { useEffect, useRef, type RefObject } from 'react'
import { pushLayer } from './layerStack'

/** Registers an element as a floating layer while `active` (see layerStack.ts). */

export interface UseLayerOptions {
  modal?: boolean
  ref: RefObject<HTMLElement | null>
  /** Elements that do not count as "outside" (e.g. the trigger button). */
  ignore?: () => (Element | null | undefined)[]
  onEscape?: () => void
  onOutside?: () => void
}

export function useLayer(active: boolean, opts: UseLayerOptions): void {
  // Keep the latest callbacks without re-registering (which would change the order).
  const latest = useRef(opts)
  latest.current = opts

  useEffect(() => {
    if (!active) return
    const o = latest.current
    return pushLayer({
      modal: o.modal ?? false,
      getElement: () => latest.current.ref.current,
      getIgnored: () => latest.current.ignore?.() ?? [],
      onEscape: o.onEscape ? () => latest.current.onEscape?.() : undefined,
      onOutside: o.onOutside ? () => latest.current.onOutside?.() : undefined
    })
  }, [active])
}
