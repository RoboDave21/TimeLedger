import type { StatementDay } from '../../types'

/**
 * What the "Text" column of a day without stampings means beyond the basic
 * labels of `tokens.ts`: the short holiday names SAP prints in newer prints
 * (without "MA nicht anwesend"), the whole-day labels the app knows by name
 * (their full words for the day's note), and a day that is a public holiday
 * in the calendar being compared. See docs/features/sap-statement-check.md.
 */

/**
 * Short holiday names (the 10-character column, cut): "Neuj", "Hl.3", "Ostm",
 * "Oste" (Easter Sunday), "Maif", "Himm", "Pfin", "Fron", "M.Hi", "Nat.",
 * "Alle", "Ma.E", "1.We", "2.We", "Hlga" (24 Dec), "Silv" (31 Dec).
 */
const HOLIDAY_SHORT =
  /^(neuj|hl\.?\s?3|ost[em]|maif|himm|pfin|fron|m\.\s?hi|nat\.|alle|ma\.\s?e|[12]\.\s?we|hlga|silv)/i

export function isHolidayShortName(label: string): boolean {
  return HOLIDAY_SHORT.test(label.trim())
}

/**
 * Whole-day labels the app knows by name, cut as SAP prints them -> their
 * full words (kept as the day's note "SAP: Präsenz-/Zivildienst").
 */
const KNOWN_LABELS: [RegExp, string][] = [
  [/^pr(ä|ae|a)senz-?\s?\/?\s?z/i, 'Präsenz-/Zivildienst'],
  [/^absond\.?\s?co/i, 'Absonderung Corona'],
  [/^sonst\.?\s?kv/i, 'Sonstige KV-Freistellung'],
  [/^seminar\s?\/\s?ku/i, 'Seminar/Kurs']
]

function knownLabelName(label: string): string | null {
  const text = label.trim()
  return KNOWN_LABELS.find(([re]) => re.test(text))?.[1] ?? null
}

/** SAP's label in full words where the app knows its cut form, else as printed. */
export function sapLabelName(label: string): string {
  return knownLabelName(label) ?? label.trim()
}

/**
 * A day without stampings on a date that is a public holiday in the calendar
 * being compared (the stored list, or the built-in Austrian one incl. the
 * company days): with an unknown label, a holiday name or no label at all,
 * and SAP crediting its target (or nothing on a day without target), it is
 * that holiday - never "other" or unknown. A recognised label (training, the
 * known labels above) or a day SAP debits stays as it is.
 */
export function withCalendarHoliday(day: StatementDay, isHoliday: boolean): StatementDay {
  if (!isHoliday || day.provisional || day.stampings.length > 0) return day
  if (day.wholeDay !== undefined && day.wholeDay !== 'other') return day
  if ((day.labelKinds?.length ?? 0) > 0 || knownLabelName(day.dayLabel ?? '') !== null) return day
  const target = day.targetHc ?? 0
  if (day.creditedHc !== null && day.creditedHc < target - 1) return day
  return { ...day, wholeDay: 'holiday' }
}
