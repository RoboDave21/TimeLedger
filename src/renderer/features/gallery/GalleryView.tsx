import { Monitor, Moon, Sun } from 'lucide-react'
import { updateUi, useSettings } from '@renderer/data'
import { SegmentedControl } from '@renderer/ui'
import { ActionsSection } from './sections/ActionsSection'
import { DataSection } from './sections/DataSection'
import { DomainSection } from './sections/DomainSection'
import { FeedbackSection } from './sections/FeedbackSection'
import { InputsSection } from './sections/InputsSection'
import { OverlaysSection } from './sections/OverlaysSection'
import { SelectionSection } from './sections/SelectionSection'
import { SelectSection } from './sections/SelectSection'
import styles from './Gallery.module.css'

/**
 * Living catalogue of every ui/ and common/ component in its states. Visible
 * only in development and the browser preview. Use it to check both themes
 * after changing tokens or components. Add new components here.
 */
export function GalleryView() {
  const theme = useSettings().ui.theme
  return (
    <div className={styles.page}>
      <div className={styles.intro}>
        <p>Every shared component in its states. Rules and when-to-use notes: docs/DESIGN.md.</p>
        <SegmentedControl
          aria-label="Theme"
          size="sm"
          value={theme}
          onChange={(t) => updateUi({ theme: t })}
          options={[
            { value: 'system', label: 'System', icon: Monitor },
            { value: 'light', label: 'Light', icon: Sun },
            { value: 'dark', label: 'Dark', icon: Moon }
          ]}
        />
      </div>
      <ActionsSection />
      <InputsSection />
      <SelectSection />
      <SelectionSection />
      <FeedbackSection />
      <OverlaysSection />
      <DataSection />
      <DomainSection />
    </div>
  )
}
