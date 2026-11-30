import { afterEach, describe, expect, it } from 'vitest'
import {
  goBack,
  goBackTo,
  goForward,
  goTo,
  registerNavSnapshot,
  resetNavForTests,
  useNav
} from './navStore'
import { registerContentScroll } from './screenMemory'

const state = () => useNav.getState()

describe('navigation history', () => {
  afterEach(() => resetNavForTests())

  it('makes an entry only when the screen changes', () => {
    goTo('booking')
    goTo('timesheet', { date: '2026-10-05' })
    goTo('timesheet', { date: '2026-10-12' })
    expect(state().past.map((e) => e.view)).toEqual(['timesheet', 'booking'])
    expect(goBack()).toBe(true)
    expect(state().view).toBe('booking')
    expect(goBack()).toBe(true)
    expect(state().view).toBe('timesheet')
    expect(goBack()).toBe(false)
  })

  it('goes forward again, and a new screen drops the way forward', () => {
    goTo('booking')
    goTo('insights')
    goBack()
    expect(goForward()).toBe(true)
    expect(state().view).toBe('insights')
    goBack()
    goTo('projects')
    expect(state().future).toEqual([])
    expect(goForward()).toBe(false)
  })

  it('remembers how a screen was left through its snapshot', () => {
    let month = '2026-10'
    const remove = registerNavSnapshot('booking', () => ({ restore: month }))
    goTo('booking')
    month = '2026-09'
    goTo('timesheet', { date: '2026-09-03', from: 'booking' })
    remove()
    goBack()
    expect(state().view).toBe('booking')
    expect(state().params).toEqual({ restore: '2026-09' })
  })

  it('keeps the back link inside the screen and drops it via the sidebar', () => {
    goTo('booking')
    goTo('timesheet', { date: '2026-10-05', from: 'booking' })
    goTo('timesheet', { date: '2026-10-20' })
    expect(state().params.from).toBe('booking')
    goTo('timesheet')
    expect(state().params.from).toBeUndefined()
  })

  it('brings the back link back with Forward', () => {
    goTo('booking')
    goTo('timesheet', { date: '2026-10-05', from: 'booking' })
    goBack()
    goForward()
    expect(state().params.from).toBe('booking')
  })

  it('follows a back link with Back, or opens the origin when it is not the last screen', () => {
    goTo('booking')
    goTo('timesheet', { date: '2026-10-05', from: 'booking' })
    goBackTo('booking')
    expect(state().view).toBe('booking')
    expect(state().future.map((e) => e.view)).toEqual(['timesheet'])

    resetNavForTests()
    goTo('timesheet', { date: '2026-10-05', from: 'sapCheck' })
    goBackTo('sapCheck')
    expect(state().view).toBe('check')
  })
})

describe('every screen keeps its place for the session', () => {
  afterEach(() => resetNavForTests())

  it('brings a screen back as it was left when opened without params', () => {
    let month = '2026-01'
    registerNavSnapshot('timesheet', () => ({ restore: month }))
    goTo('import')
    goTo('timesheet')
    expect(state().params).toEqual({ restore: '2026-01' })
    month = '2025-12'
    goTo('import')
    goTo('timesheet')
    expect(state().params).toEqual({ restore: '2025-12' })
  })

  it('gives a link exactly the place it asks for, and drops the back link via the sidebar', () => {
    registerNavSnapshot('timesheet', () => ({ restore: '2026-01' }))
    goTo('booking')
    goTo('timesheet', { date: '2026-03-02', from: 'booking' })
    expect(state().params).toEqual({ date: '2026-03-02', from: 'booking' })
    goTo('booking')
    goTo('timesheet')
    expect(state().params).toEqual({ restore: '2026-01' })
  })

  it('brings the Timesheet back as it was left after "Edit project" of a week row', () => {
    let top = 0
    registerContentScroll(() => top)
    registerNavSnapshot('timesheet', () => ({ restore: { year: 2026, month: 3 } }))
    top = 640
    goTo('projects', { projectId: 'p-1' })
    expect(state().params).toEqual({ projectId: 'p-1' })
    expect(state().arrival).toEqual({ scrollTop: 0 })
    top = 0
    expect(goBack()).toBe(true)
    expect(state().view).toBe('timesheet')
    expect(state().params).toEqual({ restore: { year: 2026, month: 3 } })
    expect(state().arrival).toEqual({ scrollTop: 640 })
  })

  it('starts a screen without memory at its start position', () => {
    goTo('insights')
    expect(state().params).toEqual({})
    expect(state().arrival).toEqual({ scrollTop: 0 })
  })

  it('remembers the scroll position per screen; a link starts at the top', () => {
    let top = 0
    registerContentScroll(() => top)
    top = 480
    goTo('projects')
    top = 120
    goTo('import')
    goTo('timesheet')
    expect(state().arrival).toEqual({ scrollTop: 480 })
    goTo('projects')
    expect(state().arrival).toEqual({ scrollTop: 120 })
    goTo('timesheet', { date: '2026-03-02' })
    expect(state().arrival).toEqual({ scrollTop: 0 })
    goBack()
    expect(state().view).toBe('projects')
    expect(state().arrival).toEqual({ scrollTop: 120 })
  })
})
