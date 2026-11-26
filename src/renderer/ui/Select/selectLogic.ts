/**
 * Pure keyboard logic of Select (tested in selectLogic.test.ts): which key does
 * what, moving between options (disabled ones are skipped, no wrapping, like a
 * Windows select), and type-ahead by first letters.
 */

export interface SelectItem {
  label: string
  disabled?: boolean
}

export type SelectMove = 'next' | 'prev' | 'first' | 'last' | 'pageDown' | 'pageUp'

export type SelectKeyAction =
  | { type: 'open' }
  /** Close without a change (Escape; Tab also lets the focus move on). */
  | { type: 'close'; keepDefault?: boolean }
  /** Pick the highlighted option and close. */
  | { type: 'pick' }
  | { type: 'move'; move: SelectMove }
  | { type: 'type'; char: string }

export interface KeyInput {
  key: string
  altKey?: boolean
  ctrlKey?: boolean
  metaKey?: boolean
}

const MOVES: Record<string, SelectMove> = {
  ArrowDown: 'next',
  ArrowUp: 'prev',
  Home: 'first',
  End: 'last',
  PageDown: 'pageDown',
  PageUp: 'pageUp'
}

/** How many options PageUp / PageDown jump. */
export const PAGE_STEP = 10

/**
 * What a key does. Closed: Space / Enter / Alt+Down / Alt+Up / F4 open, arrows /
 * Home / End / PageUp / PageDown and letters change the value directly (like
 * Windows). Open: arrows ... move the highlight, letters jump to it, Enter /
 * Space / Alt+Up / Alt+Down pick, Escape closes without change, Tab closes and
 * the focus moves on. `typing`: a type-ahead search is running, so Space is a
 * letter of it ("Passive R...").
 */
export function selectKeyAction(
  e: KeyInput,
  open: boolean,
  typing: boolean
): SelectKeyAction | null {
  if (e.ctrlKey || e.metaKey) return null
  const { key } = e
  if (key === ' ' && typing) return { type: 'type', char: ' ' }
  if (e.altKey) {
    if (key === 'ArrowDown' || key === 'ArrowUp') return open ? { type: 'pick' } : { type: 'open' }
    return null
  }
  if (key === 'F4') return open ? { type: 'close' } : { type: 'open' }
  if (key === 'Enter' || key === ' ') return open ? { type: 'pick' } : { type: 'open' }
  if (key === 'Escape') return open ? { type: 'close' } : null
  if (key === 'Tab') return open ? { type: 'close', keepDefault: true } : null
  const move = MOVES[key]
  if (move) return { type: 'move', move }
  if (key.length === 1 && /\S/.test(key)) return { type: 'type', char: key }
  return null
}

function enabled(items: readonly SelectItem[], i: number): boolean {
  return i >= 0 && i < items.length && !items[i]!.disabled
}

/** First (step 1) or last (step -1) enabled index from `start` on, -1 if none. */
function scan(items: readonly SelectItem[], start: number, step: 1 | -1): number {
  for (let i = start; i >= 0 && i < items.length; i += step) if (enabled(items, i)) return i
  return -1
}

/**
 * The option a move lands on, starting at `from` (-1: nothing yet). Stops at
 * the ends; a page jump that lands on a disabled option takes the next enabled
 * one in its direction, else the last enabled one before it. Returns `from`
 * when there is nowhere to go.
 */
export function moveIndex(items: readonly SelectItem[], from: number, move: SelectMove): number {
  const last = items.length - 1
  let found: number
  switch (move) {
    case 'first':
      found = scan(items, 0, 1)
      break
    case 'last':
      found = scan(items, last, -1)
      break
    case 'next':
      found = from < 0 ? scan(items, 0, 1) : scan(items, from + 1, 1)
      break
    case 'prev':
      found = from < 0 ? scan(items, last, -1) : scan(items, from - 1, -1)
      break
    case 'pageDown': {
      const target = Math.min(last, Math.max(from, 0) + PAGE_STEP)
      found = scan(items, target, 1)
      if (found < 0) found = scan(items, target, -1)
      break
    }
    case 'pageUp': {
      const target = Math.max(0, from - PAGE_STEP)
      found = scan(items, target, -1)
      if (found < 0) found = scan(items, target, 1)
      break
    }
  }
  return found >= 0 ? found : from
}

/** The type-ahead text so far: letters typed less than `timeout` ms apart add up. */
export interface TypeAhead {
  text: string
  at: number
}

export const TYPE_AHEAD_MS = 600

export function typeAheadAdd(prev: TypeAhead | null, char: string, now: number): TypeAhead {
  const text = prev && now - prev.at < TYPE_AHEAD_MS ? prev.text + char : char
  return { text, at: now }
}

/** True while a type-ahead search runs (Space then belongs to it). */
export function isTyping(prev: TypeAhead | null, now: number): boolean {
  return !!prev && prev.text.length > 0 && now - prev.at < TYPE_AHEAD_MS
}

const lower = (s: string): string => s.toLocaleLowerCase()

/**
 * The option type-ahead finds, or -1. One letter (or the same letter again and
 * again, "mmm") cycles through the options starting with it, after `from`.
 * Several letters ("mä") search from `from` itself, so the highlight stays put
 * while the word is being typed. Case does not matter; disabled options are skipped.
 */
export function typeAheadIndex(items: readonly SelectItem[], text: string, from: number): number {
  const n = items.length
  if (n === 0 || text === '') return -1
  const query = lower(text)
  const repeated = [...query].every((c) => c === query[0])
  const needle = repeated ? query[0]! : query
  const first = repeated ? from + 1 : Math.max(from, 0)
  for (let k = 0; k < n; k++) {
    const i = (((first + k) % n) + n) % n
    if (enabled(items, i) && lower(items[i]!.label).startsWith(needle)) return i
  }
  return -1
}
