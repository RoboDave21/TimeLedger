/**
 * Last row of the holiday list: date + name + "Add your own day off" (tagged
 * like the company days; a date that is already a holiday is renamed).
 */
import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import type { IsoDate } from '@shared/types'
import { addHoliday } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { DateInput, IconButton, TextInput } from '@renderer/ui'
import { HolidayKindTag } from './HolidayKindTag'
import lists from '../../parts/lists.module.css'
import styles from '../../parts/settings.module.css'

export function HolidayAddRow({ year }: { year: number }) {
  const t = useT()
  const [date, setDate] = useState<IsoDate | null>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = (e: FormEvent): void => {
    e.preventDefault()
    if (!date || !date.startsWith(`${year}-`)) {
      setError(t('holidaySettings.dateOutside', { year }))
      return
    }
    if (!name.trim()) {
      setError(t('holidaySettings.nameMissing'))
      return
    }
    addHoliday({ date, name })
    setDate(null)
    setName('')
    setError(null)
  }

  return (
    <li className={lists.listRow}>
      <form className={`${lists.formGrid} ${lists.holidayGrid}`} onSubmit={submit} noValidate>
        <DateInput
          size="sm"
          value={date}
          min={`${year}-01-01`}
          max={`${year}-12-31`}
          aria-label={t('holidaySettings.newDate')}
          onChange={(d) => {
            setDate(d)
            setError(null)
          }}
        />
        <TextInput
          size="sm"
          value={name}
          placeholder={t('holidaySettings.newNamePlaceholder')}
          aria-label={t('holidaySettings.newName')}
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
        />
        <HolidayKindTag kind="company" />
        <IconButton size="sm" type="submit" icon={Plus} label={t('holidaySettings.add')} />
      </form>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </li>
  )
}
