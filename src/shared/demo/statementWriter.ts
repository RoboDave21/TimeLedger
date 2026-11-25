import { mondayOf, weekRange } from '../calendar/isoWeek'
import type {
  Hc,
  IsoDate,
  SapStatement,
  StatementDay,
  StatementPeriod,
  StatementTransfer
} from '../types'

/**
 * Writes a SAP time statement ("Zeitnachweisliste") as fixed-width text in
 * the layout of the real export, for the demo statement of the browser
 * preview and for round-trip tests. Fictitious data only.
 */

export interface StatementHeader {
  printed: string
  /** "Doe Jane" - fictitious */
  name: string
  personnelNo: string
  costCenter: string
}

/** Right edge (exclusive) of each figure column, as in the real export. */
const COL = {
  day: 6,
  label: 10,
  start: 22,
  end: 28,
  erf: 39,
  target: 46,
  credited: 53,
  alt: 60,
  flex: 67
}
const TAZP = 111

function num(hc: Hc): string {
  const abs = Math.abs(hc)
  return `${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')}`
}

class Line {
  private chars: string[] = []
  put(col: number, text: string): this {
    while (this.chars.length < col + text.length) this.chars.push(' ')
    for (let i = 0; i < text.length; i++) this.chars[col + i] = text[i]!
    return this
  }
  /** A number right-aligned at `edge`; a negative one gets its minus after the edge. */
  value(edge: number, hc: Hc | null): this {
    if (hc === null) return this
    const text = num(hc)
    this.put(edge - text.length, text)
    return hc < 0 ? this.put(edge, '-') : this
  }
  toString(): string {
    return this.chars.join('').trimEnd()
  }
}

/** 2026-11-02 -> "02.11.2026" */
const dots = (date: IsoDate): string => `${date.slice(8)}.${date.slice(5, 7)}.${date.slice(0, 4)}`

const clock = (min: number): string =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

const PAD = ' '.repeat(35)
const COLUMNS =
  '      Tag Text        Beguz Enduz  erf.  Sollz Ist.Z. Ist.o.pRZ  Glz   pfl.   frei   pfl.   frei   pfl.   frei  TAZP KuStd.'
const RULE = '      ' + '-'.repeat(111)

/** "Vorläufige Einzelergebnisse": the planned days of a statement printed before the month end. */
const PROVISIONAL = [
  '',
  `${PAD}Vorläufige Einzelergebnisse`,
  `${PAD}===========================`,
  COLUMNS,
  RULE
]

function header(h: StatementHeader, p: StatementPeriod, page: number): string[] {
  const pad = PAD
  return [
    `${pad}Zeitnachweisliste`,
    `${pad}=================`,
    `      gedruckt am:          ${h.printed}                                Seite:   ${page}`,
    `      Mitarbeiter   :       ${h.personnelNo}  ${h.name}`,
    `      Sachbearbeiter:           ABC`,
    `      Personalbereich  :    100A                    Personalteilbereich: 01`,
    `      Mitarbeitergruppe:    1                       Mitarbeiterkreis   : AB`,
    `      Kostenstelle        : ${h.costCenter.padEnd(20)}AZPRegel:            GLEITZT.`,
    `      Auswertungszeitraum       ${dots(p.from)}   ${dots(p.to)}`,
    '',
    `${pad}Einzelergebnisse`,
    `${pad}================                     Mehrarbeit    Üstd. 50 %   Üstd. 100 %`,
    COLUMNS,
    RULE
  ]
}

function dayLines(d: StatementDay): string[] {
  const dayNo = d.date.slice(8)
  const figures = (line: Line): Line =>
    line
      .value(COL.target, d.targetHc)
      .value(COL.credited, d.creditedHc)
      .value(COL.alt, d.workedUncutHc)
      .value(COL.flex, d.flexHc)
      .put(TAZP, d.targetHc === 450 ? 'GNFR' : 'GNMD')
  if (d.stampings.length === 0) {
    return [figures(new Line().put(COL.day, dayNo).put(COL.label, d.dayLabel ?? '')).toString()]
  }
  return d.stampings.map((s, i) => {
    const line = new Line()
    if (i === 0) line.put(COL.day, dayNo)
    line.put(COL.label, s.label).put(COL.start, clock(s.start))
    if (s.end !== null) {
      line.put(COL.end, clock(s.end)).value(COL.erf, Math.round(((s.end - s.start) * 100) / 60))
    }
    return (i === d.stampings.length - 1 ? figures(line) : line).toString()
  })
}

function offTableTransfers(days: StatementDay[], transfers: StatementTransfer[]): Hc {
  const { from, to } = weekRange(days[days.length - 1]!.date)
  const listed = new Set(days.map((d) => d.date))
  return transfers
    .filter((t) => t.from >= from && t.from <= to && !listed.has(t.from))
    .reduce((s, t) => s + t.hc, 0)
}

/** SAP's week total holds the flextime transfers of the week that have no day line (a Saturday month end). */
function weekSum(days: StatementDay[], transfers: StatementTransfer[]): string {
  const sum = (pick: (d: StatementDay) => Hc | null): Hc =>
    days.reduce((s, d) => s + (pick(d) ?? 0), 0)
  return new Line()
    .put(COL.label, 'Wochensumme')
    .value(
      COL.target,
      sum((d) => d.targetHc)
    )
    .value(
      COL.credited,
      sum((d) => d.creditedHc)
    )
    .value(
      COL.alt,
      sum((d) => d.workedUncutHc)
    )
    .value(COL.flex, sum((d) => d.flexHc) + offTableTransfers(days, transfers))
    .toString()
}

function summary(p: StatementPeriod): string[] {
  const v = (hc: Hc | null): string => (hc === null ? '' : num(hc) + (hc < 0 ? '-' : ' '))
  return [
    '',
    '',
    '                                   Summenübersicht',
    '                                   ===============',
    `      GLZ-Saldo Vorperiode     ${v(p.flexStartHc).padStart(12)}    3630 MA pfl.            0,00`,
    `      Überstunden                     0,00     3690 Üstd.100 % pfl.    0,00`,
    `      GLZ-Saldo akt. Periode   ${v(p.flexEndHc).padStart(12)}   0,00                             Resturlaub       ${v(p.vacationRemainingHc).padStart(12)}`,
    '',
    '                             Zeitumbuchungen',
    '|Beginn      Ende        Zeitumbuchungsart              Anzahl',
    ...p.transfers.map(
      (t) => ` ${dots(t.from)} ${dots(t.to)}  ${t.code} ${t.text.padEnd(22)}${v(t.hc).padStart(12)}`
    ),
    '',
    '                                   Zeitlohnarten',
    '.',
    ...p.wageTypes.map(
      (w) => `${w.code} ${w.text.padEnd(25)}${dots(w.date)}${v(w.hc).padStart(13)}`
    )
  ]
}

export function writeSapStatement(statement: SapStatement, h: StatementHeader): string {
  const out: string[] = []
  statement.periods.forEach((p, i) => {
    out.push(...header(h, p, i + 1))
    let week: StatementDay[] = []
    p.days.forEach((d, k) => {
      // Planned days follow the final ones under their own title (week totals not checked).
      if (d.provisional && !p.days[k - 1]?.provisional) {
        if (week.length > 0) out.push(weekSum(week, p.transfers))
        week = []
        out.push(...PROVISIONAL)
      }
      out.push(...dayLines(d))
      week.push(d)
      const next = p.days[k + 1]
      if (!next || mondayOf(next.date) !== mondayOf(d.date)) {
        out.push(weekSum(week, p.transfers), '')
        week = []
      }
    })
    out.push(...summary(p))
  })
  out.push('Anzahl der selektierten Personalnummern              :                          1')
  return out.join('\r\n') + '\r\n'
}
