import { useState } from 'react'
import { CalendarDays, List } from 'lucide-react'
import { Badge, Checkbox, SegmentedControl, Switch, Tabs } from '@renderer/ui'
import { GalleryRow, GallerySection } from '../GallerySection'

/** Checkbox, Switch, SegmentedControl, Tabs. */
export function SelectionSection() {
  const [checked, setChecked] = useState(true)
  const [on, setOn] = useState(true)
  const [period, setPeriod] = useState<'week' | 'month' | 'year'>('month')
  const [layout, setLayout] = useState<'calendar' | 'list'>('calendar')
  const [tab, setTab] = useState<'profile' | 'hours' | 'booking' | 'data'>('profile')
  return (
    <GallerySection
      id="selection"
      title="Selection"
      description="Arrow keys move inside segmented controls and tabs."
    >
      <GalleryRow label="Checkbox">
        <Checkbox checked={checked} onChange={setChecked} label="Include header row" />
        <Checkbox checked={false} onChange={() => undefined} indeterminate label="Some selected" />
        <Checkbox checked onChange={() => undefined} disabled label="Disabled" />
      </GalleryRow>
      <GalleryRow label="Switch">
        <Switch checked={on} onChange={setOn} label="Show weekends" />
        <Switch checked={!on} onChange={(v) => setOn(!v)} size="sm" label="Small" />
        <Switch checked={false} onChange={() => undefined} disabled label="Disabled" />
      </GalleryRow>
      <GalleryRow label="SegmentedControl">
        <SegmentedControl
          aria-label="Period"
          value={period}
          onChange={setPeriod}
          options={[
            { value: 'week', label: 'Week' },
            { value: 'month', label: 'Month' },
            { value: 'year', label: 'Year' }
          ]}
        />
        <SegmentedControl
          aria-label="Layout"
          size="sm"
          value={layout}
          onChange={setLayout}
          options={[
            { value: 'calendar', label: 'Calendar', icon: CalendarDays, iconOnly: true },
            { value: 'list', label: 'List', icon: List, iconOnly: true }
          ]}
        />
      </GalleryRow>
      <GalleryRow label="Tabs">
        <Tabs
          aria-label="Settings sections"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'profile', label: 'Profile' },
            { id: 'hours', label: 'Working hours' },
            { id: 'booking', label: 'Booking', badge: <Badge tone="warning">2</Badge> },
            { id: 'data', label: 'Data', disabled: true }
          ]}
        />
      </GalleryRow>
    </GallerySection>
  )
}
