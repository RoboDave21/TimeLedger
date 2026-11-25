/**
 * Where a taken-over worked value came from (`workedOverrideSource`): set by
 * the SAP check's "Take SAP value" and by the old Excel import, removed with
 * the value, and the wording the day shows for each source.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { dayEntry, iv, testData } from '@shared/demo'
import { planLegacyImport, takeAbsenceEntry } from '@shared/importers'
import { computeDay, getDayEntry, makeDayContext } from '@shared/rules'
import type { DayEntry, LegacyImportResult } from '@shared/types'
import { calculationLines } from '@renderer/features/timesheet/logic/dayResult'
import { workedExplanation } from '@renderer/features/timesheet/logic/dayTexts'
import { frameCutNotes } from '@renderer/features/timesheet/logic/ruleNotes'
import { undo } from '../history'
import { getData } from '../store'
import { setupStore } from '../testSetup'
import { cleanDay } from './dayData'
import { setWholeDayAbsence, setWorkedOverride } from './dayActions'
import { takeSapValue } from './sapStatementActions'

const DAY = '2026-11-10' // Tuesday
const entry = () => getDayEntry(getData(), DAY)

describe('who sets the source', () => {
  beforeEach(() => {
    setupStore()
  })

  it('"Take SAP value" stores the SAP time statement as source; undo removes both', () => {
    takeSapValue(DAY, 800)
    expect(entry()).toMatchObject({ workedOverrideHc: 800, workedOverrideSource: 'sapStatement' })
    void undo()
    expect(entry()).toBeUndefined()
  })

  it('resetting the value or a whole-day absence removes the source with it', () => {
    takeSapValue(DAY, 800)
    setWorkedOverride(DAY, undefined)
    expect(entry()).toBeUndefined()
    takeSapValue(DAY, 800)
    setWholeDayAbsence(DAY, 'vacation')
    expect(entry()?.workedOverrideSource).toBeUndefined()
  })

  it('keeps SAP’s core-time violation with the value; reset and cleaning remove it', () => {
    takeSapValue(DAY, 782, 18)
    expect(entry()).toMatchObject({ workedOverrideHc: 782, workedOverrideCoreTimeHc: 18 })
    setWorkedOverride(DAY, undefined)
    expect(entry()).toBeUndefined()
    const lonely: DayEntry = { ...dayEntry(DAY, []), workedOverrideCoreTimeHc: 18 }
    expect(cleanDay(lonely).workedOverrideCoreTimeHc).toBeUndefined()
  })

  it('a value set by hand has no known source', () => {
    takeSapValue(DAY, 800)
    setWorkedOverride(DAY, 700)
    expect(entry()).toMatchObject({ workedOverrideHc: 700 })
    expect(entry()?.workedOverrideSource).toBeUndefined()
  })

  it('the old Excel import stores the old workbook as source', () => {
    const result: LegacyImportResult = {
      fileName: 'Demo.xlsx',
      year: 2026,
      profile: {},
      projects: [],
      days: [{ date: '2026-03-03', intervals: [], allocations: [], workedOverrideHc: 450 }],
      holidays: [],
      warnings: []
    }
    const options = { replaceExistingDays: false, replaceProfile: false, applyFlextimeStart: false }
    const plan = planLegacyImport(testData('2026-11-14'), result, options, {
      newId: () => 'x',
      createdAt: '2026-11-14T10:00:00'
    })
    expect(plan.entries[0]).toMatchObject({
      workedOverrideHc: 450,
      workedOverrideSource: 'legacyExcel'
    })
  })

  it('a source without a value is not stored; "take absence" drops both', () => {
    const lonely: DayEntry = { ...dayEntry(DAY, []), workedOverrideSource: 'sapStatement' }
    expect(cleanDay(lonely).workedOverrideSource).toBeUndefined()
    const settled: DayEntry = {
      ...dayEntry(DAY, []),
      workedOverrideHc: 300,
      workedOverrideSource: 'sapStatement'
    }
    const taken = takeAbsenceEntry(DAY, settled, 'vacation')
    expect(taken.workedOverrideHc).toBeUndefined()
    expect(taken.workedOverrideSource).toBeUndefined()
  })
})

describe('the wording by source', () => {
  const data = testData('2026-11-13')
  const ctx = makeDayContext(data, '2026-11-13')
  const rules = data.settings.timeRules
  const day = (source?: DayEntry['workedOverrideSource']) =>
    computeDay(
      DAY,
      {
        ...dayEntry(DAY, [iv('06:30', '15:00')], { workedOverrideHc: 800 }),
        ...(source ? { workedOverrideSource: source } : {})
      },
      ctx
    )
  const settled = (d: ReturnType<typeof day>, lang: 'en' | 'de') =>
    frameCutNotes(lang, d, rules).at(-1)?.text

  it('names the SAP time statement', () => {
    const d = day('sapStatement')
    expect(d.overrideSource).toBe('sapStatement')
    expect(calculationLines(d, [iv('06:30', '15:00')]).at(-1)).toEqual({
      kind: 'taken',
      from: 'sapStatement'
    })
    expect(workedExplanation('de', d)).toContain('aus SAP-Zeitnachweis übernommen 8,00 h')
    expect(settled(d, 'de')).toBe(
      'Erledigt: der Wert wurde aus dem SAP-Zeitnachweis übernommen - zählt nicht zur gestrichenen Zeit'
    )
  })

  it('names the old Excel workbook', () => {
    const d = day('legacyExcel')
    expect(workedExplanation('en', d)).toContain('taken from the old Excel workbook 8.00 h')
    expect(settled(d, 'de')).toContain('aus der alten Excel-Datei übernommen')
  })

  it('stays neutral when the source is not known', () => {
    const d = day()
    expect(d.overrideSource).toBeUndefined()
    expect(calculationLines(d, [iv('06:30', '15:00')]).at(-1)).toEqual({
      kind: 'taken',
      from: 'unknown'
    })
    expect(workedExplanation('de', d)).toContain('übernommen 8,00 h (Regeln:')
    expect(settled(d, 'en')).toBe(
      'Settled: the value was taken over - not counted as uncredited time'
    )
  })

  it('a source without a value does not mark the day', () => {
    const d = computeDay(
      DAY,
      { ...dayEntry(DAY, [iv('08:00', '12:00')]), workedOverrideSource: 'sapStatement' },
      ctx
    )
    expect(d.isOverridden).toBe(false)
    expect(d.overrideSource).toBeUndefined()
  })
})
