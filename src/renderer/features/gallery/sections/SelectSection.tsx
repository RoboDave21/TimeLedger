import { useState } from 'react'
import { Field, Select } from '@renderer/ui'
import { GallerySection } from '../GallerySection'
import styles from '../Gallery.module.css'

const KINDS = [
  { value: 'office', label: 'Office' },
  { value: 'homeoffice', label: 'Home office' },
  { value: 'passiveTravel', label: 'Passive travel time' },
  {
    value: 'paidAbsence',
    label: "Doctor's visit",
    separatorBefore: true,
    dot: 'var(--color-kind-health-dot)'
  },
  { value: 'flextime', label: 'Flextime off', dot: 'var(--color-kind-flextime-dot)' },
  { value: 'vacation', label: 'Vacation', dot: 'var(--color-kind-vacation-dot)' }
]

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
]

const DAYS = Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))

/** The app's drop-down (Select) in its states. */
export function SelectSection() {
  const [kind, setKind] = useState('passiveTravel')
  const [month, setMonth] = useState('3')
  const [day, setDay] = useState('15')
  const [category, setCategory] = useState('')
  return (
    <GallerySection
      id="select"
      title="Select"
      description="Closed: Up / Down / Home / End and letters change the value. Space, Enter, Alt+Down or F4 open the list; there arrows move, letters jump, Enter picks, Escape closes without change. Near the bottom of the window the list opens upwards."
    >
      <div className={styles.grid2}>
        <Field label="Normal" hint={`Value: ${month}`}>
          <Select
            value={month}
            onChange={setMonth}
            options={MONTHS.map((label, i) => ({ value: String(i + 1), label }))}
          />
        </Field>
        <Field label="Disabled">
          <Select
            value="2"
            onChange={() => undefined}
            options={[{ value: '2', label: 'February' }]}
            disabled
          />
        </Field>
        <Field
          label="Separator and colour dots (narrow, small)"
          hint="The list is wider than the field."
        >
          <Select
            size="sm"
            value={kind}
            onChange={setKind}
            options={KINDS}
            className={styles.hoursCell}
            title={KINDS.find((k) => k.value === kind)?.label}
          />
        </Field>
        <Field label="Disabled options">
          <Select
            size="sm"
            value="7"
            onChange={() => undefined}
            options={MONTHS.map((label, i) => ({
              value: String(i + 1),
              label,
              disabled: i % 3 === 0
            }))}
            className={styles.narrow}
          />
        </Field>
        <Field label="Long list (scrolls)" hint={`Value: ${day}`}>
          <Select value={day} onChange={setDay} options={DAYS} className={styles.hoursCell} />
        </Field>
        <Field label="Placeholder and invalid" error="Choose a category.">
          <Select
            value={category}
            onChange={setCategory}
            placeholder="Choose a category"
            options={[
              { value: 'cust', label: 'Customer projects', dot: '#2f7d6d' },
              { value: 'int', label: 'Internal', dot: '#8a6fb3' }
            ]}
          />
        </Field>
      </div>
    </GallerySection>
  )
}
