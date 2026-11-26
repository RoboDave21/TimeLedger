/**
 * Makes a row of additions fit (the collapsed week line, the week header):
 * when the element is "too full", it shortens step by step - only as far as
 * needed - by setting `data-fit="1"`, `"2"`, ... on it; the CSS of the
 * element says what each step hides (WeekLine.module.css). Measured again
 * after every render (the content may have changed) and whenever the element
 * changes its size (window, day panel). See docs/features/timesheet.md
 * ("Booked in SAP").
 */
import { useLayoutEffect, type RefObject } from 'react'

/** A bar narrower than this counts as too full (owner's sketch, 1.1 A in the test). */
export const MIN_BAR_PX = 40

/** Something sticks out of `el`, or a shrinking part (`bar`) got narrower than MIN_BAR_PX. */
export function tooFull(el: HTMLElement, barSelector?: string): boolean {
  if (el.scrollWidth > el.clientWidth + 0.5) return true
  if (!barSelector) return false
  const bar = el.querySelector(barSelector)
  return bar !== null && bar.getBoundingClientRect().width < MIN_BAR_PX
}

export function useFit(
  ref: RefObject<HTMLElement | null>,
  steps: number,
  isTooFull: (el: HTMLElement) => boolean
): void {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    let width = -1
    const run = (): void => {
      let step = 0
      el.dataset.fit = '0'
      while (step < steps && isTooFull(el)) el.dataset.fit = String(++step)
    }
    run()
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? 0
      if (w !== width) {
        width = w
        run()
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  })
}
