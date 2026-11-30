/**
 * Words for one square of "The year in days": the kind of each mark (the
 * Timesheet's names `days.<kind>`) and the hover text of a day - its date,
 * then what it was ("Worked 8.25 h", "Worked 8 h · Home office",
 * "Worked 8 h · Partly home office", "Worked 8 h · Business trip · Partly
 * home office", "Worked 4 h · Vacation 4 h",
 * "Holiday: Easter Monday", "Nothing recorded").
 */
import { holidayDisplayName, type Format, type MessageKey, type Translate } from '@renderer/i18n'
import type { Language } from '@shared/types'
import type { AwayMark, PeriodDay, WorkPlace } from '../../logic/periodDays'

/** Name of an away kind, the same as in the Timesheet. */
export const AWAY_LABEL: Record<AwayMark, MessageKey> = {
  vacation: 'days.vacation',
  flextime: 'days.flextime',
  shortTime: 'days.shortTime',
  sick: 'days.sick',
  doctor: 'days.doctor',
  other: 'days.other'
}

/** Name of a place of work, the same as in the Timesheet. */
export const PLACE_LABEL: Record<WorkPlace, MessageKey> = {
  homeoffice: 'days.homeoffice',
  businessTrip: 'days.businessTrip'
}

/**
 * "Worked 8 h", with the place(s) when not the office: "Worked 8 h · Home
 * office"; "Partly home office" when only part of the work was at home (a
 * business trip day with home office always is).
 */
function workedText(t: Translate, cell: PeriodDay, hours: string): string {
  const worked = t('insights.days.workedHours', { hours })
  if (!cell.place) return worked
  const places = [
    cell.homeOfficePart ? t('insights.days.homeOfficePart') : t(PLACE_LABEL[cell.place])
  ]
  if (cell.alsoHomeOffice) places.push(t('insights.days.homeOfficePart'))
  return t('insights.days.withPlace', { worked, place: places.join(' · ') })
}

export function dayHoverText(
  t: Translate,
  fmt: Format,
  lang: Language,
  cell: PeriodDay
): { title: string; text: string } {
  const title = fmt.dateLong(cell.date)
  const h = (hc: number): string => fmt.hours(hc, { trimZeros: true, unit: true })
  switch (cell.mark) {
    case 'worked': {
      const worked = workedText(t, cell, h(cell.workedHc))
      if (!cell.part) return { title, text: worked }
      return { title, text: `${worked} · ${t(AWAY_LABEL[cell.part])} ${h(cell.awayHc)}` }
    }
    case 'holiday':
      return {
        title,
        text: cell.holiday
          ? t('insights.days.holidayNamed', { name: holidayDisplayName(cell.holiday, lang) })
          : t('days.holiday')
      }
    case 'noData':
      return { title, text: t('insights.days.noData') }
    case 'free':
      return { title, text: t('insights.days.free') }
    case 'future':
      return { title, text: t('insights.days.future') }
    default:
      return { title, text: t(AWAY_LABEL[cell.mark]) }
  }
}
