import { useState } from 'react'
import { Search } from 'lucide-react'
import { formatClock, formatHc } from '@shared/util'
import type { ClockMinutes, Hc, IsoDate } from '@shared/types'
import {
  ClockInput,
  CommitTextInput,
  DateInput,
  Field,
  HoursInput,
  NumberInput,
  Select,
  TextArea,
  TextInput
} from '@renderer/ui'
import { GallerySection } from '../GallerySection'
import styles from '../Gallery.module.css'

/** Text fields, select, date, and the unit-aware hours/clock inputs. */
export function InputsSection() {
  const [text, setText] = useState('Alpha migration')
  const [period, setPeriod] = useState<'month' | 'week' | 'custom'>('month')
  const [date, setDate] = useState<IsoDate | null>('2026-11-13')
  const [hours, setHours] = useState<Hc | null>(850)
  const [clock, setClock] = useState<ClockMinutes | null>(450)
  const [balance, setBalance] = useState<Hc | null>(-250)
  const [minutes, setMinutes] = useState<number | null>(30)
  const [saved, setSaved] = useState('Doe')
  return (
    <GallerySection
      id="inputs"
      title="Inputs"
      description="Hours and clock fields commit on Enter / Tab / blur; Escape reverts; invalid text is marked."
    >
      <div className={styles.grid2}>
        <Field label="Project name" hint="Shown in lists and the booking text.">
          <TextInput value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
        <Field label="Search">
          <TextInput icon={Search} placeholder="Search projects..." />
        </Field>
        <Field label="SAP code" error="This code is already used by another project.">
          <TextInput defaultValue="AB123456.010" />
        </Field>
        <Field label="Disabled" optional>
          <TextInput value="Cannot edit" disabled readOnly />
        </Field>
        <Field label="Period">
          <Select
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'month', label: 'Month' },
              { value: 'week', label: 'Week' },
              { value: 'custom', label: 'Custom range' }
            ]}
          />
        </Field>
        <Field label="Date" hint={`Value: ${date ?? 'empty'}`}>
          <DateInput value={date} onChange={setDate} />
        </Field>
        <Field
          label="Hours"
          hint={`Committed: ${hours === null ? 'empty' : formatHc(hours)} - try 8,5 or 7:45`}
        >
          <HoursInput value={hours} onCommit={setHours} className={styles.narrow} />
        </Field>
        <Field
          label="Clock time"
          hint={`Committed: ${clock === null ? 'empty' : formatClock(clock)} - try 730`}
        >
          <ClockInput value={clock} onCommit={setClock} className={styles.narrow} />
        </Field>
        <Field
          label="Hours with sign (allowNegative)"
          hint={`Committed: ${balance === null ? 'empty' : formatHc(balance)} - try -2,5`}
        >
          <HoursInput
            value={balance}
            onCommit={setBalance}
            allowNegative
            className={styles.narrow}
          />
        </Field>
        <Field label="Whole number (NumberInput)" hint={`Committed: ${minutes} - 0 to 240`}>
          <NumberInput
            value={minutes}
            onCommit={setMinutes}
            min={0}
            max={240}
            className={styles.narrow}
          />
        </Field>
        <Field label="Saved text (CommitTextInput)" hint={`Committed: ${saved} - Enter or leave`}>
          <CommitTextInput value={saved} onCommit={setSaved} />
        </Field>
        <Field label="Small sizes">
          <div className={styles.rowItems}>
            <HoursInput
              size="sm"
              value={400}
              onCommit={() => undefined}
              className={styles.hoursCell}
            />
            <ClockInput
              size="sm"
              value={1020}
              onCommit={() => undefined}
              className={styles.hoursCell}
            />
            <HoursInput
              size="sm"
              value={1200}
              invalid
              onCommit={() => undefined}
              className={styles.hoursCell}
            />
          </div>
        </Field>
        <Field label="Note" optional>
          <TextArea placeholder="What did you work on?" />
        </Field>
      </div>
    </GallerySection>
  )
}
