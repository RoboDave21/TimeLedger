/**
 * Month names of "YYYY-MM" keys in the shown language: "Okt 2026",
 * "Oktober 2026", "Okt" and "Oktober".
 */
import { useFormat } from '@renderer/i18n'

export interface MonthNames {
  short: (month: string) => string
  long: (month: string) => string
  abbrev: (month: string) => string
  name: (month: string) => string
}

const yearOf = (month: string): number => Number(month.slice(0, 4))
const indexOf = (month: string): number => Number(month.slice(5, 7))

export function useMonthNames(): MonthNames {
  const fmt = useFormat()
  return {
    short: (m) => `${fmt.monthShort(indexOf(m))} ${yearOf(m)}`,
    long: (m) => fmt.monthYear(yearOf(m), indexOf(m)),
    abbrev: (m) => fmt.monthShort(indexOf(m)),
    name: (m) => fmt.monthName(indexOf(m))
  }
}
