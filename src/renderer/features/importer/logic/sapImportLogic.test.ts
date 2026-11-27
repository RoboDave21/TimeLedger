import { describe, expect, it } from 'vitest'
import { createDemoData, demoSapHistoryFiles } from '@shared/demo'
import {
  applySapImport,
  planSapImport,
  type DayCounts,
  type MonthPreview,
  type YearPreview
} from '@shared/importers'
import {
  agreementPercent,
  importChangesSomething,
  sapImportInEffect,
  stripCells,
  stripKindOf,
  stripKindsUsed
} from './sapImportModel'
import { otherSections } from './sapImportOther'
import {
  flexNoteText,
  missingMonthText,
  monthStepText,
  rulesText,
  sapImportTexts,
  skippedCellText,
  skippedTotalText
} from './sapImportText'

const TODAY = '2026-11-14'

function counts(patch: Partial<DayCounts> = {}): DayCounts {
  return {
    timesDays: 0,
    absenceDays: {},
    existingDays: 0,
    existingDiffer: 0,
    skipped: { provisional: 0, warning: 0, unknownLabel: 0, noLabel: 0 },
    ruleDiffDays: 0,
    labelDays: { businessTrip: 0, passiveTravel: 0, training: 0 },
    ...patch
  }
}

function month(m: string, patch: Partial<MonthPreview> = {}): MonthPreview {
  return {
    ...counts({ timesDays: 18 }),
    month: m,
    state: 'imported',
    duplicate: false,
    ruleDiffs: [],
    flex: null,
    vacationYear: null,
    ...patch
  }
}

describe('SAP import preview: the month strip', () => {
  it('gives each month its form; provisional days win over the rest', () => {
    expect(stripKindOf(month('2019-01'))).toBe('filled')
    expect(stripKindOf(month('2019-02', { state: 'missing' }))).toBe('missing')
    expect(stripKindOf(month('2019-03', { state: 'existing' }))).toBe('existing')
    expect(stripKindOf(month('2019-04', { state: 'mixed' }))).toBe('mixed')
    const provisional = counts({
      skipped: { provisional: 3, warning: 0, unknownLabel: 0, noLabel: 0 }
    })
    expect(stripKindOf(month('2019-05', { ...provisional }))).toBe('provisional')
  })

  it('keeps twelve places so the years line up; months outside the statements stay empty', () => {
    const year: YearPreview = {
      ...counts(),
      year: '2017',
      months: [month('2017-10'), month('2017-11', { state: 'missing' }), month('2017-12')]
    }
    const cells = stripCells(year)
    expect(cells).toHaveLength(12)
    expect(cells.slice(8).map((c) => c.kind)).toEqual([null, 'filled', 'missing', 'filled'])
  })
})

describe('SAP import preview: sentences', () => {
  it('rounds the agreement down, so a differing day never shows 100 %', () => {
    expect(agreementPercent(counts({ timesDays: 1661, ruleDiffDays: 2 }))).toBe(99)
    expect(agreementPercent(counts({ timesDays: 10 }))).toBe(100)
    expect(agreementPercent(counts())).toBeNull()
  })

  it('says what was skipped per year and in total', () => {
    const c = counts({ skipped: { provisional: 4, warning: 1, unknownLabel: 0, noLabel: 0 } })
    expect(skippedCellText('de', c, ['2019-02'])).toBe(
      'Februar fehlt · 4 vorläufige Tage · 1 Tag übersprungen'
    )
    expect(skippedCellText('en', counts(), [])).toBe('–')
    expect(skippedTotalText('de', c, 1)).toBe('5 Tage, 1 Monat')
  })

  it('says how the rules calculate', () => {
    expect(rulesText('de', counts({ timesDays: 20 }))).toBe('alle gleich')
    expect(rulesText('de', counts({ timesDays: 20, ruleDiffDays: 3 }))).toBe('3 Tage anders')
    expect(rulesText('en', counts({ timesDays: 20, ruleDiffDays: 1 }))).toBe('1 day differs')
    expect(rulesText('en', counts())).toBe('')
  })

  it('words the flextime step at the month boundary and the September entitlement', () => {
    const april = month('2019-04', {
      flex: {
        month: '2019-04',
        payoutHc: 2000,
        skipped: false,
        corrections: [{ date: '2019-04-01', hc: -820, reason: 'resetTo40' }],
        sapStartHc: 4000,
        sapEndHc: 4100,
        appEndHc: 2100
      }
    })
    expect(monthStepText('de', april, 19250)).toBe(
      'Auszahlung 20 h · Zurücksetzen auf 40 h -8,20 h'
    )
    const september = month('2019-09', {
      vacationYear: {
        startYear: 2019,
        from: '2019-09-01',
        to: '2020-08-31',
        status: 'set',
        oldCarryOverHc: null,
        carryOverHc: 1000,
        extraHc: 0,
        grantedHc: 19250,
        differences: []
      }
    })
    expect(monthStepText('de', september, 19250)).toBe('Urlaubsanspruch 192,50 h')
  })

  it('names a missing month and where its correction goes', () => {
    const march = month('2019-03', {
      flex: {
        month: '2019-03',
        payoutHc: 0,
        skipped: false,
        corrections: [{ date: '2019-03-01', hc: 310, reason: 'missingMonth', months: ['2019-02'] }],
        sapStartHc: null,
        sapEndHc: null,
        appEndHc: 0
      }
    })
    const feb = month('2019-02', { state: 'missing' })
    expect(missingMonthText('de', feb, march)).toBe(
      'Kein Zeitnachweis - die Tage bleiben leer. Was SAP im Februar gerechnet hat, kommt als eine Korrektur „Februar 2019 fehlt“ in den März.'
    )
    expect(missingMonthText('en', feb)).toBe('No time statement - the days stay empty.')
  })

  it('writes the notes the import stores', () => {
    const two = { date: '2019-04-01', hc: 100, reason: 'missingMonth' as const }
    expect(flexNoteText('de', { ...two, months: ['2019-02', '2019-03'] })).toBe(
      'Februar 2019 – März 2019 fehlen'
    )
    expect(flexNoteText('de', { ...two, reason: 'recalculation' })).toBe('Nachberechnung laut SAP')
    const texts = sapImportTexts('de')
    expect(texts.holidayName('2019-06-21', 'BetrMA nicht anwesend')).toBe(
      'Feiertag laut SAP (Betr)'
    )
    expect(texts.vacationExtraNote(2019)).toBe('laut SAP')
  })
})

describe('SAP import preview: the browser example end to end', () => {
  const data = createDemoData(TODAY)
  const files = demoSapHistoryFiles(TODAY)
  // The user confirmed SAP's vacation year start (1 September) in the preview.
  const SAP_START = { vacationYearStart: { month: 9, day: 1 } }
  const plan = planSapImport(data, files, TODAY, SAP_START)

  it('describes flextime, vacation and the skipped days in words', () => {
    const sections = otherSections('de', plan.preview, [], ['notiz.txt'])
    const text = (key: string) => sections.find((s) => s.key === key)!
    expect(text('flextime').main).toContain('Startet am 1. Okt 2023 mit SAPs Stand +12,40 h')
    expect(text('flextime').details.join(' ')).toContain('1 × Zurücksetzen auf 40 h')
    expect(text('vacation').main).toContain('beginnt künftig am 1. Sep statt am 1. Jän')
    expect(text('skipped').main).toContain('Es fehlt: Februar 2025')
    expect(text('skipped').details.join(' ')).toContain('notiz.txt')
    expect(stripKindsUsed(plan.preview)).toEqual(['filled', 'provisional', 'missing'])
  })

  it('changes something the first time and nothing when the same files come again', () => {
    expect(importChangesSomething(data, plan)).toBe(true)
    const after = applySapImport(data, plan, sapImportTexts('en'))
    expect(importChangesSomething(after, planSapImport(after, files, TODAY, SAP_START))).toBe(false)
  })

  it('knows whether the take-over is still in effect (undo hides the done state)', () => {
    const after = applySapImport(data, plan, sapImportTexts('en'))
    const done = { days: 10, written: { days: after.days, sapBalances: after.sapBalances } }
    expect(sapImportInEffect(done, after, [])).toBe(true)
    expect(sapImportInEffect(done, data, [])).toBe(false)
    expect(sapImportInEffect(done, { ...after, days: {} }, [{ data: after }])).toBe(true)
  })
})
