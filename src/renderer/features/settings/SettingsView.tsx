/**
 * The Settings screen: a section list on the left, one section on the right.
 * Every field applies and saves immediately (and is one undo step); invalid
 * input is marked and not saved. Docs: docs/features/settings.md.
 */
import { useEffect, type ComponentType } from 'react'
import { useNav, useNavSnapshot } from '@renderer/app/navStore'
import { AppearanceSection } from './sections/AppearanceSection'
import { BookingSection } from './sections/BookingSection'
import { DataSection } from './sections/DataSection'
import { FlextimeSection } from './sections/FlextimeSection'
import { HolidaysSection } from './sections/HolidaysSection'
import { ProfileSection } from './sections/ProfileSection'
import { SubPositionsSection } from './sections/SubPositionsSection'
import { TimeRulesSection } from './sections/TimeRulesSection'
import { UpdatesSection } from './sections/UpdatesSection'
import { VacationSection } from './sections/VacationSection'
import { WorkingTimeSection } from './sections/WorkingTimeSection'
import { SettingsNav } from './SettingsNav'
import {
  SETTINGS_SECTIONS,
  showSection,
  useSettingsUi,
  type SettingsSectionId
} from './state/settingsUi'
import styles from './SettingsView.module.css'

const SECTION_COMPONENTS: Record<SettingsSectionId, ComponentType> = {
  profile: ProfileSection,
  workingTime: WorkingTimeSection,
  timeRules: TimeRulesSection,
  flextime: FlextimeSection,
  vacation: VacationSection,
  holidays: HolidaysSection,
  booking: BookingSection,
  subPositions: SubPositionsSection,
  appearance: AppearanceSection,
  data: DataSection,
  updates: UpdatesSection
}

function isSection(value: string | undefined): value is SettingsSectionId {
  return (SETTINGS_SECTIONS as readonly string[]).includes(value ?? '')
}

export function SettingsView() {
  const section = useSettingsUi((s) => s.section)
  const params = useNav((s) => s.params)

  // Back / Forward return to the section the screen showed when it was left.
  useNavSnapshot('settings', () => ({ section: useSettingsUi.getState().section }))

  // "Change format" and similar links from other screens open a given section.
  useEffect(() => {
    if (isSection(params.section)) showSection(params.section)
  }, [params])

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
