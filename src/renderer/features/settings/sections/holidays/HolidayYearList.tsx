/**
 * The days off of one year: date, name (rename in place), why it is free and
 * the action - none for statutory holidays, "Working day in {year}" for
 * 24 / 31 Dec, remove for own days, "Free in {year} after all" for a 24 / 31 Dec
 * that is a working day in this year only. Last row: add an own day off.
 */
import { Trash2, Undo2 } from 'lucide-react'
import type { Holiday } from '@shared/types'
import { companyDayKeyOf } from '@shared/calendar'
import { addHoliday, freeCompanyDay, removeHoliday, useAppStore } from '@renderer/data'
import { holidayDisplayName, useFormat, useLanguage, useT } from '@renderer/i18n'
import { CommitTextInput, IconButton } from '@renderer/ui'
import { holidayRows, type HolidayRow, type YearNote } from '../../logic/holidayRows'
import { HolidayAddRow } from './HolidayAddRow'
import { HolidayKindTag } from './HolidayKindTag'
import lists from '../../parts/lists.module.css'

const NO_HOLIDAYS: Holiday[] = []

export function HolidayYearList({ year }: { year: number }) {
  const t = useT()
  const list = useAppStore((s) => s.data.holidays[String(year)] ?? NO_HOLIDAYS)
  const companyDays = useAppStore((s) => s.data.settings.companyDays)
  const rows = holidayRows(list, companyDays, year)
  return (
    <ul className={lists.list}>
      <li className={`${lists.listHead} ${lists.holidayGrid}`} aria-hidden>
        <span>{t('holidaySettings.date')}</span>
        <span>{t('holidaySettings.name')}</span>
        <span>{t('holidaySettings.kind')}</span>
        <span />
      </li>
      {rows.map((row) => (
        <Row key={row.kind === 'free' ? row.holiday.date : row.date} row={row} year={year} />
      ))}
      {/* key: a new year starts with an empty add row (no note from the year before) */}
      <HolidayAddRow key={year} year={year} />
    </ul>
  )
}

function Row({ row, year }: { row: HolidayRow; year: number }) {
  const t = useT()
  const fmt = useFormat()
  const language = useLanguage()
  const noteText = (note: YearNote, free: boolean): string =>
    t(`holidaySettings.${free ? 'free' : 'working'}${note === 'sap' ? 'Sap' : 'Own'}`, { year })

  if (row.kind === 'working') {
    const key = companyDayKeyOf(row.date)
    return (
      <li className={`${lists.listRow} ${lists.holidayGrid}`}>
        <span className={lists.dateText}>{fmt.dateShort(row.date)}</span>
        <span className={lists.nameCell}>
          <span className={lists.workingName}>{key ? t(`holidays.${key}`) : ''}</span>
          <span className={lists.rowNote}>{noteText(row.note, false)}</span>
        </span>
        <HolidayKindTag kind="working" />
        <IconButton
          size="sm"
          icon={Undo2}
          label={t('holidaySettings.freeAgain', { year })}
          onClick={() => freeCompanyDay(row.date)}
        />
      </li>
    )
  }

  const h = row.holiday
  const isCompanyDay = companyDayKeyOf(h.date) !== null
  return (
    <li className={`${lists.listRow} ${lists.holidayGrid}`}>
      <span className={lists.dateText}>{fmt.dateShort(h.date)}</span>
      <span className={lists.nameCell}>
        <CommitTextInput
          size="sm"
          value={holidayDisplayName(h, language)}
          allowEmpty={false}
          refusedReason={t('holidaySettings.nameMissing')}
          aria-label={t('holidaySettings.nameOf', { date: fmt.dateLong(h.date) })}
          onCommit={(name) => addHoliday({ date: h.date, name })}
        />
        {row.note && <span className={lists.rowNote}>{noteText(row.note, true)}</span>}
      </span>
      <HolidayKindTag kind={row.why} />
      {row.why === 'statutory' ? (
        <span />
      ) : (
        <IconButton
          size="sm"
          icon={Trash2}
          label={
            isCompanyDay
              ? t('holidaySettings.removeCompanyDay', { year })
              : t('holidaySettings.remove')
          }
          onClick={() => removeHoliday(h.date)}
        />
      )}
    </li>
  )
}
