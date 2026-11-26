/**
 * The sentences of "Change project" (a week row's project is swapped): what a
 * pick will move (the note below the search), the question when hours are
 * already booked in SAP and the toast afterwards. Pure; the language comes
 * first. The numbers come from `planRowSwap` (@shared/projects).
 */
import { addDays, parseIsoDate, weekdayIndex, type WeekSegment } from '@shared/calendar'
import type { RowSwapPlan } from '@shared/projects'
import type { Hc, IsoDate, Language } from '@shared/types'
import { formatFor, translate, type MessageKey } from '@renderer/i18n'
import { rangeLabel, weekTitle } from './weekLabel'

const hours = (lang: Language, hc: Hc): string =>
  formatFor(lang).hours(hc, { trimZeros: true, unit: true })

/** Runs of consecutive dates: ['9', '10', '11', '13'] -> [[9, 11], [13, 13]]. */
function runs(dates: readonly IsoDate[]): [IsoDate, IsoDate][] {
  const out: [IsoDate, IsoDate][] = []
  for (const d of dates) {
    const last = out[out.length - 1]
    if (last && addDays(last[1], 1) === d) last[1] = d
    else out.push([d, d])
  }
  return out
}

/**
 * The moved days: "Mo – Do", "Mo, Mi – Fr"; in a split week by date
 * ("1. – 2. Okt"), as the other month's days are shown in the same card.
 */
export function movedDaysText(lang: Language, dates: readonly IsoDate[], split: boolean): string {
  const f = formatFor(lang)
  const day = (d: IsoDate): string => f.weekdayShort(weekdayIndex(d))
  return runs(dates)
    .map(([from, to]) => {
      if (split) return rangeLabel(lang, from, to)
      return from === to ? day(from) : f.range(day(from), day(to))
    })
    .join(', ')
}

/** "Mo – Do and Whole week", "Whole week", "Mo, Mi". */
export function movedWhat(lang: Language, plan: RowSwapPlan, segment: WeekSegment): string {
  const days = movedDaysText(lang, plan.dates, segment.partial)
  const week = plan.weekHc > 0 ? translate(lang, 'timesheet.swap.wholeWeek') : ''
  if (days && week) return translate(lang, 'timesheet.swap.and', { a: days, b: week })
  return days || week
}

export interface SwapNames {
  from: string
  /** The highlighted / picked target; null when none is highlighted. */
  to: string | null
}

/**
 * The note below the search: what a pick moves ("Moves 23.5 h: Mon – Thu and
 * Whole week in Week 46."), or how it adds up when the target has hours this
 * week already, then whether notes go along and which days of the other
 * month stay.
 */
export function swapFooter(
  lang: Language,
  plan: RowSwapPlan,
  segment: WeekSegment,
  names: SwapNames
): string {
  const tr = (key: MessageKey, p?: Record<string, string>): string => translate(lang, key, p)
  const parts: string[] = []
  if (plan.movedHc === 0) parts.push(tr('timesheet.swap.empty'))
  else if (names.to && plan.targetHc > 0) {
    parts.push(
      tr('timesheet.swap.merge', {
        to: names.to,
        moved: hours(lang, plan.movedHc),
        existing: hours(lang, plan.targetHc),
        sum: hours(lang, plan.movedHc + plan.targetHc)
      })
    )
    if (plan.staysOn.length === 0) parts.push(tr('timesheet.swap.rowGoes', { from: names.from }))
  } else {
    parts.push(
      tr('timesheet.swap.moves', {
        hours: hours(lang, plan.movedHc),
        what: movedWhat(lang, plan, segment),
        week: weekTitle(lang, segment.monday)
      })
    )
  }
  if (plan.movedHc > 0 && plan.hasNotes) parts.push(tr('timesheet.swap.notes'))
  if (plan.staysOn.length > 0) {
    const first = plan.staysOn[0]!
    const last = plan.staysOn[plan.staysOn.length - 1]!
    parts.push(
      tr('timesheet.swap.stays', {
        month: formatFor(lang).monthName(parseIsoDate(first).month),
        range: rangeLabel(lang, first, last),
        from: names.from
      })
    )
  }
  return parts.join(' ')
}

/** The question before hours booked in SAP move (title and message). */
export function bookedQuestion(
  lang: Language,
  plan: RowSwapPlan,
  segment: WeekSegment,
  names: { from: string; to: string }
): { title: string; message: string } {
  return {
    title: translate(lang, 'timesheet.swap.bookedTitle'),
    message: translate(lang, 'timesheet.swap.bookedMessage', {
      booked: hours(lang, plan.bookedHc),
      from: names.from,
      to: names.to,
      week: weekTitle(lang, segment.monday)
    })
  }
}

/** The toast after the change: "Plant Alpha → Plant Beta · 23.5 h moved". */
export function swapDoneText(
  lang: Language,
  plan: RowSwapPlan,
  names: { from: string; to: string }
): string {
  return translate(lang, 'timesheet.swap.done', { ...names, hours: hours(lang, plan.movedHc) })
}
