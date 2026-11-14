import { describe, expect, it } from 'vitest'
import { customPeriod, periodForMonth, periodLabel } from '@shared/booking'
import { periodTitle } from './periodTitle'

describe('periodTitle (SAP Booking screen title)', () => {
  it('writes custom ranges with the shared range style', () => {
    expect(periodTitle(customPeriod('2026-10-01', '2026-11-30'), 'de')).toBe(
      'Oktober – November 2026'
    )
    expect(periodTitle(customPeriod('2026-12-01', '2027-01-31'), 'de')).toBe(
      'Dezember 2026 – Jänner 2027'
    )
    expect(periodTitle(customPeriod('2026-08-17', '2026-09-04'), 'de')).toBe('KW 34 – 36 2026')
    expect(periodTitle(customPeriod('2026-08-17', '2026-09-04'), 'en')).toBe('Week 34 – 36 2026')
    expect(periodTitle(customPeriod('2026-12-21', '2027-01-08'), 'de')).toBe(
      'KW 52 2026 – KW 1 2027'
    )
    expect(periodTitle(customPeriod('2026-08-21', '2026-08-25'), 'en')).toBe('21 – 25 Aug 2026')
  })

  it('keeps the SAP label of a custom range unchanged', () => {
    expect(periodLabel(customPeriod('2026-08-17', '2026-09-04'), 'de')).toBe('KW34-36 2026')
  })

  it('uses the booking label for a month', () => {
    expect(periodTitle(periodForMonth('2026-11-14'), 'en')).toBe('November 2026')
  })
})
