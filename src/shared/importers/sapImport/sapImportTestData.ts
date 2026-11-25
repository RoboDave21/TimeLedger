import { endOfMonth } from '../../calendar/dates'
import { dayEntry, iv, testData, withDays } from '../../demo/fixtures'
import type {
  AppData,
  Hc,
  SapStatementFile,
  StatementDay,
  StatementPeriod,
  StatementStamping,
  StatementTransfer,
  StatementWholeDay
} from '../../types'
import { OLD_LAYOUT_FIXTURE } from '../sapStatement/oldStatementFixture'
import { parseSapStatement } from '../sapStatement/parse'
import { labelKindOf, stampingKind } from '../sapStatement/tokens'

/**
 * Fictitious statements (Jane Doe, 1234) for the import tests, March 2019 to
 * September 2020, default rules (Mon-Thu 8,50 h, Fri 4,50 h):
 *   2019-03 old layout, printed twice (15. and 22.03.), planned days 27./28.;
 *   2019-04 starts at 40,00 h (reset), 01.04. credited beyond 19:00, 02.04.
 *     business trip, 03.04. short-time work, 04.04. whole day of training,
 *     05.04. vacation, 08.04. an unknown label SAP credits (other paid),
 *     09.04. an unknown label SAP does not credit, 10.04. a parser warning,
 *     11.04. core-time violation 0,25 h, 22.04. Easter Monday;
 *   2019-05 missing;
 *   2019-06 / 07 / 08: payout of 10 h without transfer at the end of June and
 *     July, none in August; 21.06. a company holiday SAP has, 15.08. worked
 *     (SAP: no holiday); 15.07. a transfer of +2,00 h;
 *   2019-09 vacation year: SAP grants 192,50 h + 12,00 h extra; the payout is
 *     printed (30.09. -10,00);
 *   2019-10, then nothing until 2020-09: TimeLedger's own period (flextime
 *     start 1 Sep 2020 at 6,00 h - SAP has 5,00 h), never changed.
 */

const clock = (t: string): number => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))

function st(start: string, end: string, label = ''): StatementStamping {
  const labelKind = labelKindOf(label)
  return {
    start: clock(start),
    end: clock(end),
    label,
    kind: stampingKind(label),
    ...(labelKind ? { labelKind } : {})
  }
}

function day(
  date: string,
  stampings: StatementStamping[],
  [targetHc, creditedHc, flexHc]: [Hc, Hc, Hc],
  extra: Partial<StatementDay> = {}
): StatementDay {
  const labelKinds = [...new Set(stampings.flatMap((s) => (s.labelKind ? [s.labelKind] : [])))]
  return {
    date,
    lineNo: 0,
    stampings,
    targetHc,
    creditedHc,
    workedUncutHc: null,
    flexHc,
    ...(labelKinds.length > 0 ? { labelKinds } : {}),
    ...extra
  }
}

const whole = (date: string, wholeDay: StatementWholeDay, label: string, f: [Hc, Hc, Hc]) =>
  day(date, [], f, { wholeDay, dayLabel: label })

const normal = (date: string): StatementDay =>
  day(date, [st('07:30', '12:00'), st('12:30', '16:30')], [850, 850, 0])

function period(
  month: string,
  days: StatementDay[],
  [flexStartHc, flexEndHc, vacationRemainingHc]: [Hc, Hc, Hc],
  transfers: StatementTransfer[] = [],
  extra: Partial<StatementPeriod> = {}
): StatementPeriod {
  return {
    from: `${month}-01`,
    to: endOfMonth(`${month}-01`),
    days,
    flexStartHc,
    flexEndHc,
    vacationRemainingHc,
    transfers,
    wageTypes: [],
    layout: 'new',
    printed: `${month}-28`,
    ...extra
  }
}

const transfer = (date: string, hc: Hc): StatementTransfer => ({
  from: date,
  to: date,
  code: '0005',
  text: 'Umbuchung: GLZ-Saldo',
  hc
})

const APRIL = period(
  '2019-04',
  [
    day('2019-04-01', [st('07:30', '12:00', 'Mo'), st('12:30', '19:30')], [850, 1150, 300]),
    day('2019-04-02', [st('07:30', '12:00', 'Dienstreis'), st('12:30', '16:00')], [850, 800, -50]),
    whole('2019-04-03', 'shortTime', 'Mi  MA nicht anwesend', [850, 0, -850]),
    day('2019-04-04', [], [850, 850, 0], {
      wholeDay: 'other',
      dayLabel: 'Seminar/Ku',
      labelKinds: ['training']
    }),
    whole('2019-04-05', 'vacation', 'Urlaub', [450, 450, 0]),
    whole('2019-04-08', 'other', 'Dienstgang', [850, 850, 0]),
    whole('2019-04-09', 'other', 'Unbez.Url', [850, 0, 0]),
    normal('2019-04-10'),
    day('2019-04-11', [st('07:30', '12:00'), st('12:30', '16:00')], [850, 775, -75]),
    whole('2019-04-22', 'holiday', 'OsteMA nicht anwesend', [850, 850, 0])
  ],
  [4000, 3325, 15550],
  [],
  { wageTypes: [{ code: '0KZV', text: 'Kernzeitverletzung', date: '2019-04-11', hc: 25 }] }
)

const JUNE = period(
  '2019-06',
  [
    normal('2019-06-03'),
    whole('2019-06-20', 'holiday', 'FronMA nicht anwesend', [850, 850, 0]),
    whole('2019-06-21', 'holiday', 'BetrMA nicht anwesend', [450, 450, 0])
  ],
  [2875, 2875, 15550]
)
const JULY = period(
  '2019-07',
  [normal('2019-07-01')],
  [1875, 2075, 15550],
  [transfer('2019-07-15', 200)]
)
const AUGUST = period(
  '2019-08',
  [normal('2019-08-15'), whole('2019-08-16', 'vacation', 'Urlaub', [450, 450, 0])],
  [1075, 1075, 15100]
)
const SEPTEMBER = period(
  '2019-09',
  [whole('2019-09-02', 'vacation', 'Urlaub', [850, 850, 0])],
  [1075, 75, 34700],
  [transfer('2019-09-30', -1000)]
)
const OCTOBER = period('2019-10', [normal('2019-10-01')], [75, 75, 34700])
const SEPTEMBER_2020 = period(
  '2020-09',
  [
    normal('2020-09-01'),
    day('2020-09-02', [st('07:30', '12:00'), st('12:30', '17:30')], [850, 950, 100]),
    normal('2020-09-03')
  ],
  [500, 600, 30000]
)

const file = (fileName: string, periods: StatementPeriod[], warnings = []): SapStatementFile => ({
  fileName,
  statement: { periods, warnings }
})

export function importFiles(): SapStatementFile[] {
  return [
    // March 2019 twice: the later print (22.03.) is kept.
    {
      fileName: '2019-03 a.txt',
      statement: parseSapStatement(OLD_LAYOUT_FIXTURE.replace('22.03.2019', '15.03.2019'))
    },
    { fileName: '2019-03 b.txt', statement: parseSapStatement(OLD_LAYOUT_FIXTURE) },
    {
      fileName: '2019-04.txt',
      statement: {
        periods: [APRIL],
        warnings: [{ code: 'endBeforeStart', lineNo: 9, date: '2019-04-10' }]
      }
    },
    file('2019-06.txt', [JUNE]),
    file('2019-07.txt', [JULY]),
    file('2019-08.txt', [AUGUST]),
    file('2019-09.txt', [SEPTEMBER]),
    file('2019-10.txt', [OCTOBER]),
    file('2020-09.txt', [SEPTEMBER_2020])
  ]
}

export const TODAY = '2020-09-25'

/**
 * TimeLedger before the import: its own period from 1 Sep 2020 (start 6,00 h,
 * payout 15 h from September 2020, no payout in October 2020), two days, a
 * correction by HR in it, and an old correction from July 2019.
 */
export function existingData(): AppData {
  const data = testData(TODAY, [2020])
  data.settings.flextime = {
    startDate: '2020-09-01',
    startBalanceHc: 600,
    payouts: [{ fromMonth: '2020-09', hcPerMonth: 1500 }],
    payoutSkips: ['2019-01', '2020-10']
  }
  data.adjustments.flextime = [
    { id: 'adj-hr', date: '2020-09-15', hc: -200, note: 'HR' },
    { id: 'adj-old', date: '2019-07-10', hc: 100, note: 'old' }
  ]
  return withDays(data, [
    dayEntry('2020-09-01', [iv('07:30', '12:00'), iv('12:30', '16:30')]),
    dayEntry('2020-09-02', [iv('07:30', '12:00'), iv('12:30', '17:30')])
  ])
}
