/**
 * The sentences of the "Whole month" card: the note about weeks already
 * booked in SAP, the preview while a month total is typed (where the hours
 * go, before Enter), the question before booked weeks change and the toast
 * afterwards. Pure; the language comes first. The numbers come from
 * `planMonthSpread` (@shared/stats).
 */
import type { MonthSpreadPlan, WeekChange } from '@shared/stats'
import type { Hc, IsoDate, Language } from '@shared/types'
import { formatFor, translate } from '@renderer/i18n'

/** Segment start -> ISO week number (the card's weeks). */
export type WeekNumberOf = (start: IsoDate) => number

const hours = (lang: Language, hc: Hc): string =>
  formatFor(lang).hours(hc, { trimZeros: true, unit: true })

/** "KW 40", "KW 40 und 41", "KW 41 – 44", "KW 40, 42 und 44" (English: "Week 40", "Weeks 41 – 44"). */
export function weekListText(lang: Language, weeks: readonly number[]): string {
  if (weeks.length === 0) return ''
  if (weeks.length === 1) return formatFor(lang).weekLabel(weeks[0])
  const consecutive = weeks.every((w, i) => i === 0 || w === weeks[i - 1] + 1)
  if (consecutive && weeks.length > 2) {
    return translate(lang, 'monthCard.weekRange', { first: weeks[0], last: weeks.at(-1)! })
  }
  const head = weeks.slice(0, -1).join(', ')
  const list = translate(lang, 'monthCard.and', { a: head, b: weeks.at(-1)! })
  return translate(lang, 'monthCard.weekList', { list })
}

/**
 * "KW 40 ist schon in SAP gebucht – verteilt auf KW 41 – 44." Null when no
 * week is booked; the month's own sentence when every week is.
 */
export function bookedNote(
  lang: Language,
  booked: readonly number[],
  open: readonly number[],
  monthName: string
): string | null {
  if (booked.length === 0) return null
  if (open.length === 0) return translate(lang, 'monthCard.bookedAll', { month: monthName })
  const key = booked.length === 1 ? 'monthCard.bookedOne' : 'monthCard.bookedMany'
  return translate(lang, key, {
    weeks: weekListText(lang, booked),
    open: weekListText(lang, open)
  })
}

/** "KW 40 3,30 · KW 41 5,40" (raise: what each week gets) or "KW 40 3,30 → 2,75" (lower). */
function partsText(
  lang: Language,
  changes: readonly WeekChange[],
  week: WeekNumberOf,
  lower: boolean
): string {
  const f = formatFor(lang)
  return changes
    .map((c) => {
      const label = f.weekLabel(week(c.start))
      if (lower) return `${label} ${f.hours(c.fromHc)} → ${f.hours(c.toHc)}`
      return `${label} ${f.hours(c.toHc - c.fromHc)}`
    })
    .join(' · ')
}

const deltaOf = (changes: readonly WeekChange[]): Hc =>
  changes.reduce((s, c) => s + Math.abs(c.toHc - c.fromHc), 0)

/** What typing the total would do, shown below the card before Enter. Null: nothing to say. */
export function previewText(
  lang: Language,
  plan: MonthSpreadPlan,
  week: WeekNumberOf
): string | null {
  const t = (key: string, vars?: Record<string, string>): string =>
    translate(lang, `monthCard.preview.${key}` as 'monthCard.preview.raise', vars)
  switch (plan.kind) {
    case 'same':
      return null
    case 'raise': {
      const parts = partsText(lang, plan.changes, week, false)
      const all = hours(lang, deltaOf(plan.changes))
      return plan.beyondRestHc > 0
        ? t('raiseBeyond', { hours: all, parts, over: hours(lang, plan.beyondRestHc) })
        : t('raise', { hours: all, parts, rest: hours(lang, plan.restAfterHc) })
    }
    case 'lower':
      return t('lower', {
        hours: hours(lang, deltaOf(plan.changes)),
        parts: partsText(lang, plan.changes, week, true)
      })
    case 'tooLow':
      return t('tooLow', { week: hours(lang, plan.weekHc), days: hours(lang, plan.dayHc) })
    case 'needsBooked':
      return t(plan.direction === 'raise' ? 'needsBookedRaise' : 'needsBookedLower')
  }
}

/** The question before booked weeks change (after it, the spread includes them). */
export function bookedSpreadQuestion(
  lang: Language,
  direction: 'raise' | 'lower',
  monthName: string
): { title: string; message: string; confirmLabel: string } {
  const c = (key: string): string =>
    translate(lang, `monthCard.confirm.${direction}${key}` as 'monthCard.confirm.raiseTitle', {
      month: monthName
    })
  return { title: c('Title'), message: c('Message'), confirmLabel: c('Confirm') }
}

/** "24 h Angebot Pumpenstation auf 5 Wochen verteilt (Ganze Woche)". */
export function spreadDoneText(
  lang: Language,
  changes: readonly WeekChange[],
  name: string,
  week: WeekNumberOf
): string {
  const raise = changes.some((c) => c.toHc > c.fromHc)
  const one = changes.length === 1
  const key = raise
    ? one
      ? 'monthCard.doneRaiseOne'
      : 'monthCard.doneRaise'
    : one
      ? 'monthCard.doneLowerOne'
      : 'monthCard.doneLower'
  return translate(lang, key, {
    hours: hours(lang, deltaOf(changes)),
    name,
    count: changes.length,
    week: one ? formatFor(lang).weekLabel(week(changes[0].start)) : ''
  })
}
