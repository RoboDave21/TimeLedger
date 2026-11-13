/**
 * The Settings screen: a section list on the left, one section on the right.
 * Every field applies and saves immediately (and is one undo step); invalid
 * input is marked and not saved. Docs: docs/features/settings.md.
 */
import type { ComponentType } from 'react'
import { AppearanceSection } from './sections/AppearanceSection'
import { BookingSection } from './sections/BookingSection'
import { DataSection } from './sections/DataSection'
import { FlextimeSection } from './sections/FlextimeSection'
import { HolidaysSection } from './sections/HolidaysSection'
import { ProfileSection } from './sections/ProfileSection'
import { TimeRulesSection } from './sections/TimeRulesSection'
import { VacationSection } from './sections/VacationSection'
import { WorkingTimeSection } from './sections/WorkingTimeSection'
import { SettingsNav } from './SettingsNav'
import { useSettingsUi, type SettingsSectionId } from './state/settingsUi'
import styles from './SettingsView.module.css'

const SECTION_COMPONENTS: Record<SettingsSectionId, ComponentType> = {
  profile: ProfileSection,
  workingTime: WorkingTimeSection,
  timeRules: TimeRulesSection,
  flextime: FlextimeSection,
  vacation: VacationSection,
  holidays: HolidaysSection,
  booking: BookingSection,
  appearance: AppearanceSection,
  data: DataSection
}

export function SettingsView() {
  const section = useSettingsUi((s) => s.section)
  const Section = SECTION_COMPONENTS[section]
  return (
    <div className={styles.view}>
      <SettingsNav />
      <div
        className={styles.content}
        role="tabpanel"
        id={`settings-panel-${section}`}
        aria-labelledby={`settings-tab-${section}`}
      >
        <Section key={section} />
      </div>
    </div>
  )
}
