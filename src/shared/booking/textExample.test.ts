import { describe, expect, it } from 'vitest'
import { defaultSettings } from '../defaults'
import { missingProfileFields } from './profileGaps'
import { unknownPlaceholders } from './text'
import { exampleBookingText } from './textExample'

const base = {
  periodLabel: 'Oktober 2026',
  projectName: 'Training',
  appendProjectName: true
}

describe('exampleBookingText', () => {
  it('shows the real result while the profile is empty', () => {
    expect(exampleBookingText(defaultSettings('2026-11-13'), base)).toBe(
      ': Oktober 2026 - Training'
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

describe('missingProfileFields', () => {
  it('lists empty fields the template and the copied columns use', () => {
    const s = defaultSettings('2026-11-13')
    s.booking.textTemplate = '{lastName}: {period}'
    s.booking.copyColumns = ['name', 'receiver', 'hours', 'personnelNo', 'text']
    expect(missingProfileFields(s)).toEqual(['lastName', 'personnelNo'])
    s.profile.lastName = ' Doe '
    s.profile.personnelNo = '1234'
    expect(missingProfileFields(s)).toEqual([])
  })

  it('ignores empty fields nothing uses', () => {
    const s = defaultSettings('2026-11-13')
    s.booking.textTemplate = '{period}'
    s.booking.copyColumns = ['receiver', 'hours']
    expect(missingProfileFields(s)).toEqual([])
  })
})

describe('unknownPlaceholders', () => {
  it('lists placeholders the template does not know, once each', () => {
    expect(unknownPlaceholders('{lastName} {unknown}: {period} {unknown} {x}')).toEqual([
      '{unknown}',
      '{x}'
    ])
    expect(unknownPlaceholders('{lastName}: {period}')).toEqual([])
  })
})
