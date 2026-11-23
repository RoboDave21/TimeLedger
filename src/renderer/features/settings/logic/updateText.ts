/**
 * Settings > Updates in words: the state ("Version 0.2.1 is ready") and when
 * the last check ended ("Last checked today at 14:05").
 */
import { addDays, toIsoDate } from '@shared/calendar'
import type { Language } from '@shared/types'
import type { UpdateSummary } from '@shared/updates'
import { formatFor, translate } from '@renderer/i18n'

export function updateStateText(lang: Language, s: UpdateSummary): string {
  if (s.kind === 'ready' || s.kind === 'downloading')
    return translate(lang, `updates.states.${s.kind}`, { version: s.version })
  return translate(lang, `updates.states.${s.kind}`)
}

/** `ms` = the end of the last check (0 = never), `now` = this moment. */
export function lastCheckedText(lang: Language, ms: number, now: number): string {
  if (!ms) return translate(lang, 'updates.lastChecked.never')
  const f = formatFor(lang)
  const at = new Date(ms)
  const day = toIsoDate(at.getFullYear(), at.getMonth() + 1, at.getDate())
  const n = new Date(now)
  const today = toIsoDate(n.getFullYear(), n.getMonth() + 1, n.getDate())
  const time = f.clock(at.getHours() * 60 + at.getMinutes())
  if (day === today) return translate(lang, 'updates.lastChecked.today', { time })
  if (day === addDays(today, -1)) return translate(lang, 'updates.lastChecked.yesterday', { time })
  return translate(lang, 'updates.lastChecked.date', { date: f.dayMonthYear(day), time })
}
