import { writeSapStatement } from '../../demo/statementWriter'
import type { Hc, StatementDay, StatementPeriod, StatementStamping } from '../../types'
import { OLD_LAYOUT_FIXTURE, SHORT_TIME_FIXTURE } from '../sapStatement/oldStatementFixture'
import type { HistoryFile } from './types'

/**
 * Fictitious statement files for the history-analysis tests (Jane Doe, 1234):
 * March 2019 twice (an earlier print with the same days), April 2020 with
 * short-time work, and May / June 2020 written by the statement writer with
 * one designed difference per reason (default rules):
 *   04.05. 07:00-16:00 without break: SAP deducts no break (+0,50)
 *   05.05. from 06:00: SAP cuts nothing before the frame start (+0,75)
 *   06.05. until 19:45: SAP cuts from 18:30 (-0,50)
 *   07.05. SAP's core-time violation of 0,25 (-0,25)
 *   08.05. business trip, SAP credits 1,00 less for no rule (other)
 *   11.05. an overnight stamping (skipped), 12.05. short-time work,
 *   29.05. the monthly payout, 30.06. the reset to 40 h, a new vacation
 *   entitlement in June.
 */

const clock = (t: string): number => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))
const st = (start: string, end: string, label = ''): StatementStamping => ({
  start: clock(start),
  end: clock(end),
  label,
  kind: null
})

function day(
  date: string,
  stampings: StatementStamping[],
  [targetHc, creditedHc, flexHc]: [Hc, Hc, Hc],
  dayLabel?: string
): StatementDay {
  return {
    date,
    lineNo: 0,
    stampings,
    targetHc,
    creditedHc,
    workedUncutHc: null,
    flexHc,
    ...(dayLabel ? { dayLabel } : {})
  }
}

function period(
  from: string,
  to: string,
  days: StatementDay[],
  extra: Partial<StatementPeriod>
): StatementPeriod {
  return {
    from,
    to,
    days,
    flexStartHc: null,
    flexEndHc: null,
    vacationRemainingHc: null,
    transfers: [],
    wageTypes: [],
    ...extra
  }
}

const MAY = period(
  '2020-05-01',
  '2020-05-31',
  [
    day('2020-05-04', [st('07:00', '16:00', 'Mo')], [850, 900, 50]),
    day('2020-05-05', [st('06:00', '12:00', 'Di'), st('12:30', '15:00')], [850, 850, 0]),
    day('2020-05-06', [st('07:00', '12:00', 'Mi'), st('12:30', '19:45')], [850, 1100, 250]),
    day('2020-05-07', [st('07:30', '12:00', 'Do'), st('12:30', '16:00')], [850, 775, -75]),
    day('2020-05-08', [st('07:30', '12:00', 'Dienstreis'), st('12:30', '16:00')], [450, 700, 250]),
    day('2020-05-11', [st('07:30', '12:00', 'Mo'), st('20:00', '02:00')], [850, 450, -400]),
    day('2020-05-12', [], [850, 0, -850], 'Di  MA nicht anwesend')
  ],
  {
    flexStartHc: 1850,
    flexEndHc: 75,
    vacationRemainingHc: 19200,
    transfers: [
      {
        from: '2020-05-29',
        to: '2020-05-29',
        code: '0005',
        text: 'Umbuchung: GLZ-Saldo',
        hc: -1000
      }
    ],
    wageTypes: [{ code: '0KZV', text: 'Kernzeitverletzung', date: '2020-05-07', hc: 25 }]
  }
)

const JUNE = period(
  '2020-06-01',
  '2020-06-30',
  [day('2020-06-02', [st('07:30', '12:00', 'Di'), st('12:30', '16:00')], [850, 800, -50])],
  {
    flexStartHc: 75,
    flexEndHc: 4000,
    vacationRemainingHc: 39200,
    transfers: [
      { from: '2020-06-30', to: '2020-06-30', code: '0005', text: 'Umbuchung: GLZ-Saldo', hc: 3975 }
    ]
  }
)

export function historyFiles(): HistoryFile[] {
  const header = {
    printed: '05.07.2020',
    name: 'Doe Jane',
    personnelNo: '00001234',
    costCenter: '4711'
  }
  return [
    // Same days, printed earlier: the later print (b) is kept.
    { name: '2019-03 a.txt', text: OLD_LAYOUT_FIXTURE.replace('22.03.2019', '15.03.2019') },
    { name: '2019-03 b.txt', text: OLD_LAYOUT_FIXTURE },
    { name: '2020-04.txt', text: SHORT_TIME_FIXTURE },
    { name: '2020-05.txt', text: writeSapStatement({ periods: [MAY, JUNE], warnings: [] }, header) }
  ]
}
