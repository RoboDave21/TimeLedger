/**
 * Settings > SAP booking format, "Project name in the booking text": one
 * checkbox per category (category order) - for a ticked category the SAP
 * booking text gets " - project name". It tells apart items booked to one
 * receiver (meetings, training, ... on the own cost center); the SAP bookings
 * import relies on it too. Below, a live example from the real template and
 * profile. Each tick is one undo step (`updateCategory`).
 */
import { useId } from 'react'
import { exampleBookingText } from '@shared/booking'
import { updateCategory, useCategories, useProjects, useSettings } from '@renderer/data'
import { categoryDisplayName, useLanguage, useT } from '@renderer/i18n'
import { Checkbox } from '@renderer/ui'
import { appendNameExampleProject } from '../../logic/appendName'
import { SettingsGroup } from '../../parts/SettingsSection'
import blocks from '../../parts/blocks.module.css'
import styles from '../../parts/settings.module.css'

export function AppendNameGroup({ periodLabel }: { periodLabel: string }) {
  const t = useT()
  const labelId = useId()
  const language = useLanguage()
  const settings = useSettings()
  const categories = useCategories()
  const projects = useProjects()
  const projectName = appendNameExampleProject(
    categories,
    projects,
    t('settings.booking.sampleProject')
  )
  const example =
    projectName === null
      ? null
      : exampleBookingText(settings, { periodLabel, projectName, appendProjectName: true })

  return (
    <SettingsGroup
      title={t('settings.booking.appendTitle')}
      hint={t('settings.booking.appendHint')}
    >
      <div className={styles.stack}>
        <span className={styles.label} id={labelId}>
          {t('settings.booking.appendFor')}
        </span>
        <div className={blocks.appendList} role="group" aria-labelledby={labelId}>
          {categories.map((c) => (
            <Checkbox
              key={c.id}
              checked={c.appendProjectNameToText}
              label={categoryDisplayName(c, language)}
              onChange={(on) => updateCategory(c.id, { appendProjectNameToText: on })}
            />
          ))}
        </div>
      </div>
      <div className={styles.example}>
        <p className={styles.exampleLine}>
          {example === null
            ? t('settings.booking.appendNone')
            : t('settings.booking.appendExample', { text: example })}
        </p>
      </div>
    </SettingsGroup>
  )
}
