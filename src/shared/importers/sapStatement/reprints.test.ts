import { describe, expect, it } from 'vitest'
import { dayEntry, iv, testData, withDays } from '../../demo'
import type { StatementDay } from '../../types'
import { compareStatement } from './comparePeriod'
import { isHolidayShortName, sapLabelName, withCalendarHoliday } from './dayLabels'
import { parseSapStatement } from './parse'
import { REPRINT_FIXTURE, THEN_FIXTURE } from './reprintFixture'
import { isLateReprint, pickBalance, withBalancesOfOtherPrints } from './reprints'
import { wholeDayKind } from './tokens'

const reprint = parseSapStatement(REPRINT_FIXTURE)
const then = parseSapStatement(THEN_FIXTURE)
const jan = reprint.periods[0]!
const [december, janThen] = then.periods
const dayOf = (p: typeof jan, date: string): StatementDay => p.days.find((d) => d.date === date)!

describe('public holidays printed with their short name', () => {
  it('recognises every short name SAP prints, also cut', () => {
    const names = ['Neuj', 'Hl.3', 'Ostm', 'Oste', 'Maif', 'Himm', 'Pfin', 'Fron', 'M.Hi', 'Nat.']
    const more = ['Alle', 'Ma.E', '1.We', '2.We', 'Hlga', 'Silv']
    for (const name of [...names, ...more]) {
      expect(isHolidayShortName(name)).toBe(true)
      expect(wholeDayKind(name, { targetHc: 850, creditedHc: 850 })).toBe('holiday')
    }
    expect(wholeDayKind('NeujMA nicht anwesend', { targetHc: 850, creditedHc: 850 })).toBe(
      'holiday'
    )
    for (const other of ['Urlaub', 'Präsenz-/Z', 'Seminar/Ku', 'Mi', 'Dienstreis'])
      expect(isHolidayShortName(other)).toBe(false)
  })

  it('reads them as holidays in the new and the old layout', () => {
    expect(reprint.warnings).toEqual([])
    expect(then.warnings).toEqual([])
    expect(dayOf(jan, '2019-01-01')).toMatchObject({ wholeDay: 'holiday', creditedHc: 850 })
    expect(dayOf(jan, '2019-01-06')).toMatchObject({ wholeDay: 'holiday', targetHc: 0 })
    for (const d of ['24', '25', '26', '31'])
      expect(dayOf(december!, `2018-12-${d}`).wholeDay).toBe('holiday')
    expect(dayOf(janThen!, '2019-01-01').wholeDay).toBe('holiday')
  })

  it('a day without stampings on a holiday of the calendar is that holiday', () => {
    const unknown: StatementDay = {
      ...dayOf(jan, '2019-01-11'),
      dayLabel: 'Xyzw',
      wholeDay: 'other'
    }
    expect(withCalendarHoliday(unknown, true).wholeDay).toBe('holiday')
    expect(withCalendarHoliday(unknown, false)).toBe(unknown)
    const noLabel: StatementDay = { ...unknown, dayLabel: 'Mo' }
    delete noLabel.wholeDay
    expect(withCalendarHoliday(noLabel, true).wholeDay).toBe('holiday')
    // Known labels, vacation, training, a debited day or stampings stay as they are.
    for (const d of ['2019-01-07', '2019-01-09', '2019-01-14', '2019-01-02'])
      expect(withCalendarHoliday(dayOf(jan, d), true)).toBe(dayOf(jan, d))
  })
})

describe('the SAP check on short-name holidays', () => {
  const data = withDays(testData('2026-11-27', [2018, 2019]), [
    dayEntry('2018-12-20', [iv('07:30', '12:00'), iv('12:30', '16:30')]),
    dayEntry('2018-12-27', [iv('07:30', '12:00'), iv('12:30', '16:30')]),
    dayEntry('2019-01-02', [iv('07:30', '12:00'), iv('12:30', '16:30')])
  ])
  const differs = (statement: typeof reprint, date: string): boolean =>
    compareStatement(data, statement, '2026-11-27')
      .flatMap((p) => p.days)
      .find((d) => d.date === date)!.differs

  it('finds no difference on a holiday SAP prints with its short name', () => {
    expect(differs(reprint, '2019-01-01')).toBe(false)
    // Easter Sunday / a holiday on a Sunday: no target, nothing differs.
    expect(differs(reprint, '2019-01-06')).toBe(false)
    for (const d of ['24', '25', '26', '31']) expect(differs(then, `2018-12-${d}`)).toBe(false)
  })

  it('finds no difference on an app holiday SAP labels unknown', () => {
    const odd = parseSapStatement(THEN_FIXTURE.replace('Hlga', 'Xyzw'))
    expect(dayOf(odd.periods[0]!, '2018-12-24').wholeDay).toBe('other')
    expect(differs(odd, '2018-12-24')).toBe(false)
  })
})

describe('whole-day labels the app knows by name', () => {
  it('keeps the label; training for "Seminar/Ku", "other" for the rest', () => {
    expect(dayOf(jan, '2019-01-09')).toMatchObject({ wholeDay: 'other', labelKinds: ['training'] })
    for (const d of ['07', '08', '10', '11', '14'])
      expect(dayOf(jan, `2019-01-${d}`).wholeDay).toBe('other')
  })

  it('names the known cut labels in full words, others as printed', () => {
    expect(sapLabelName('Präsenz-/Z')).toBe('Präsenz-/Zivildienst')
    expect(sapLabelName('Absond. Co')).toBe('Absonderung Corona')
    expect(sapLabelName('Sonst. KV-')).toBe('Sonstige KV-Freistellung')
    expect(sapLabelName('Seminar/Ku')).toBe('Seminar/Kurs')
    expect(sapLabelName(' Corona ohn ')).toBe('Corona ohn')
  })
})

describe('remaining vacation in late reprints', () => {
  it('counts "Resturlaub 0,00" of a print long after the month as unknown', () => {
    expect(jan).toMatchObject({ vacationRemainingHc: null, vacationNotReprinted: true })
    expect(jan).toMatchObject({ flexStartHc: 1200, flexEndHc: 350 })
    expect(december).toMatchObject({ vacationRemainingHc: 16000 })
    expect(december!.vacationNotReprinted).toBeUndefined()
    expect(janThen).toMatchObject({ vacationRemainingHc: 15200, printed: '2019-02-05' })
  })

  it('draws the line six months after the month end', () => {
    expect(isLateReprint('2019-01-31', '2019-07-31')).toBe(false)
    expect(isLateReprint('2019-01-31', '2019-08-01')).toBe(true)
    expect(isLateReprint('2019-01-15', '2019-07-31')).toBe(false)
    expect(isLateReprint('2019-01-31', undefined)).toBe(false)
  })

  it('takes a balance the kept print lacks from the other print; a 0,00 it shows wins', () => {
    expect(pickBalance(null, 500)).toBe(500)
    // Review finding (W3): a real 0,00 in a newer print is no "missing" value.
    expect(pickBalance(0, 500)).toBe(0)
    expect(pickBalance(0, null)).toBe(0)
    expect(pickBalance(300, 500)).toBe(300)
    const kept = withBalancesOfOtherPrints(jan, [janThen!])
    expect(kept).toMatchObject({
      vacationRemainingHc: 15200,
      vacationPrinted: '2019-02-05',
      flexEndHc: 350,
      printed: '2026-11-27'
    })
    expect(withBalancesOfOtherPrints(janThen!, [jan]).vacationPrinted).toBeUndefined()
  })

  it('the SAP check shows no remaining vacation for a late reprint, so offers no fix', () => {
    const data = withDays(testData('2026-11-27', [2019]), [
      dayEntry('2019-01-02', [iv('07:30', '12:00'), iv('12:30', '16:30')])
    ])
    const [check] = compareStatement(data, reprint, '2026-11-27')
    expect(check!.vacationFix ?? null).toBeNull()
  })
})
