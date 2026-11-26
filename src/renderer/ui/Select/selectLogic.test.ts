import { describe, expect, it } from 'vitest'
import {
  isTyping,
  moveIndex,
  selectKeyAction,
  typeAheadAdd,
  typeAheadIndex,
  TYPE_AHEAD_MS,
  type SelectItem
} from './selectLogic'

const months: SelectItem[] = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember'
].map((label) => ({ label }))

const kinds: SelectItem[] = [
  { label: 'Office' },
  { label: 'Home office', disabled: true },
  { label: 'Business trip' },
  { label: 'Passive travel time' },
  { label: 'Paid absence' },
  { label: 'Vacation', disabled: true }
]

describe('selectKeyAction', () => {
  const key = (k: string, extra: object = {}) => ({ key: k, ...extra })

  it('opens a closed select with Space, Enter, Alt+Down, Alt+Up and F4', () => {
    for (const e of [key(' '), key('Enter'), key('ArrowDown', { altKey: true }), key('F4')]) {
      expect(selectKeyAction(e, false, false)).toEqual({ type: 'open' })
    }
    expect(selectKeyAction(key('ArrowUp', { altKey: true }), false, false)).toEqual({
      type: 'open'
    })
  })

  it('picks in the open list with Enter, Space and Alt+arrow', () => {
    for (const e of [key('Enter'), key(' '), key('ArrowUp', { altKey: true })]) {
      expect(selectKeyAction(e, true, false)).toEqual({ type: 'pick' })
    }
  })

  it('moves with arrows, Home, End and the page keys, open or closed', () => {
    expect(selectKeyAction(key('ArrowDown'), false, false)).toEqual({ type: 'move', move: 'next' })
    expect(selectKeyAction(key('ArrowUp'), true, false)).toEqual({ type: 'move', move: 'prev' })
    expect(selectKeyAction(key('Home'), true, false)).toEqual({ type: 'move', move: 'first' })
    expect(selectKeyAction(key('End'), false, false)).toEqual({ type: 'move', move: 'last' })
    expect(selectKeyAction(key('PageDown'), true, false)).toEqual({
      type: 'move',
      move: 'pageDown'
    })
  })

  it('closes on Escape and Tab only while open; Tab lets the focus move on', () => {
    expect(selectKeyAction(key('Escape'), true, false)).toEqual({ type: 'close' })
    expect(selectKeyAction(key('Escape'), false, false)).toBeNull()
    expect(selectKeyAction(key('Tab'), true, false)).toEqual({ type: 'close', keepDefault: true })
    expect(selectKeyAction(key('Tab'), false, false)).toBeNull()
  })

  it('treats letters as type-ahead and Space as a letter while typing', () => {
    expect(selectKeyAction(key('m'), false, false)).toEqual({ type: 'type', char: 'm' })
    expect(selectKeyAction(key(' '), true, true)).toEqual({ type: 'type', char: ' ' })
  })

  it('leaves shortcuts with Ctrl, Alt+letters and other keys alone', () => {
    expect(selectKeyAction(key('c', { ctrlKey: true }), false, false)).toBeNull()
    expect(selectKeyAction(key('ArrowLeft', { altKey: true }), false, false)).toBeNull()
    expect(selectKeyAction(key('ArrowLeft'), false, false)).toBeNull()
    expect(selectKeyAction(key('Shift'), false, false)).toBeNull()
  })
})

describe('moveIndex', () => {
  it('steps over disabled options and stops at the ends (no wrap)', () => {
    expect(moveIndex(kinds, 0, 'next')).toBe(2)
    expect(moveIndex(kinds, 2, 'prev')).toBe(0)
    expect(moveIndex(kinds, 4, 'next')).toBe(4)
    expect(moveIndex(kinds, 0, 'prev')).toBe(0)
  })

  it('goes to the first / last enabled option', () => {
    expect(moveIndex(kinds, 3, 'first')).toBe(0)
    expect(moveIndex(kinds, 0, 'last')).toBe(4)
  })

  it('starts at an end when nothing is chosen yet', () => {
    expect(moveIndex(kinds, -1, 'next')).toBe(0)
    expect(moveIndex(kinds, -1, 'prev')).toBe(4)
  })

  it('jumps a page and lands on an enabled option', () => {
    expect(moveIndex(months, 0, 'pageDown')).toBe(10)
    expect(moveIndex(months, 10, 'pageDown')).toBe(11)
    expect(moveIndex(months, 11, 'pageUp')).toBe(1)
    expect(moveIndex(kinds, 0, 'pageDown')).toBe(4)
  })

  it('stays put in an empty or all-disabled list', () => {
    expect(moveIndex([], -1, 'next')).toBe(-1)
    expect(moveIndex([{ label: 'x', disabled: true }], -1, 'first')).toBe(-1)
  })
})

describe('type-ahead', () => {
  it('adds letters typed quickly, starts over after a pause', () => {
    const a = typeAheadAdd(null, 'j', 1000)
    const b = typeAheadAdd(a, 'u', 1100)
    expect(b.text).toBe('ju')
    expect(typeAheadAdd(b, 'm', 1100 + TYPE_AHEAD_MS).text).toBe('m')
    expect(isTyping(b, 1200)).toBe(true)
    expect(isTyping(b, 1100 + TYPE_AHEAD_MS)).toBe(false)
    expect(isTyping(null, 0)).toBe(false)
  })

  it('cycles through the options with the same first letter', () => {
    expect(typeAheadIndex(months, 'j', -1)).toBe(0)
    expect(typeAheadIndex(months, 'j', 0)).toBe(5)
    expect(typeAheadIndex(months, 'jj', 5)).toBe(6)
    expect(typeAheadIndex(months, 'jjj', 6)).toBe(0)
  })

  it('finds a word typed letter by letter without moving away from it', () => {
    expect(typeAheadIndex(months, 'm', 0)).toBe(2)
    expect(typeAheadIndex(months, 'mä', 2)).toBe(2)
    expect(typeAheadIndex(months, 'ma', 2)).toBe(4)
    expect(typeAheadIndex(months, 'JUL', 0)).toBe(6)
    expect(typeAheadIndex(months, 'nov', 10)).toBe(10)
  })

  it('takes Space as part of the word and skips disabled options', () => {
    expect(typeAheadIndex(kinds, 'passive t', 0)).toBe(3)
    expect(typeAheadIndex(kinds, 'h', 0)).toBe(-1)
    expect(typeAheadIndex(kinds, 'v', 0)).toBe(-1)
  })

  it('finds nothing for unknown text', () => {
    expect(typeAheadIndex(months, 'x', 0)).toBe(-1)
    expect(typeAheadIndex([], 'a', -1)).toBe(-1)
  })
})
