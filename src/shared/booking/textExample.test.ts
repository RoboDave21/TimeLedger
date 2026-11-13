import { describe, expect, it } from 'vitest'
import { defaultSettings } from '../defaults'
import { exampleBookingText } from './textExample'

const base = {
  periodLabel: 'Oktober 2026',
  projectName: 'Training',
  appendProjectName: true,
  sampleLastName: 'Doe',
  sampleFirstName: 'Jane'
}

describe('exampleBookingText', () => {
  it('uses sample names while the profile is empty', () => {
    expect(exampleBookingText(defaultSettings('2026-11-13'), base)).toBe(
      'Doe: Oktober 2026 - Training'
    )
  })

  it('uses the real profile and template', () => {
    const s = defaultSettings('2026-11-13')
    s.profile.lastName = 'Muster'
    s.profile.firstName = 'Max'
    s.booking.textTemplate = '{firstName} {lastName} {period}'
    expect(exampleBookingText(s, { ...base, appendProjectName: false })).toBe(
      'Max Muster Oktober 2026'
    )
  })
})
