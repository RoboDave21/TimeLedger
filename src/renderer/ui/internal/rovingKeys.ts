import type { KeyboardEvent } from 'react'

/**
 * Arrow-key navigation for groups where one item is "current" (segmented
 * controls, tabs): returns the new index for Left/Right/Up/Down/Home/End,
 * skipping disabled items, or null when the key is not a navigation key.
 */
export function nextRovingIndex(
  e: KeyboardEvent,
  current: number,
  count: number,
  isDisabled: (i: number) => boolean = () => false
): number | null {
  let step: number
  let start = current
  switch (e.key) {
    case 'ArrowRight':
    case 'ArrowDown':
      step = 1
      break
    case 'ArrowLeft':
    case 'ArrowUp':
      step = -1
      break
    case 'Home':
      step = 1
      start = -1
      break
    case 'End':
      step = -1
      start = count
      break
    default:
      return null
  }
  for (let n = 1; n <= count; n++) {
    const i = (((start + step * n) % count) + count) % count
    if (!isDisabled(i)) return i
  }
  return null
}
