/**
 * One line as "Copy for SAP" would put it on the clipboard: the selected
 * columns (with the header row when it is included), built with the real
 * booking line from the profile and the first active project with a code
 * (its category decides the " - project" suffix), 8.5 hours, this month.
 */
import { useBookingColumnLabels } from '@renderer/common'
import { useActiveProjects, useCategories, useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Table, Td, Th } from '@renderer/ui'
import { previewCells, sampleBookingLine, sampleProject } from '../../logic/sapPreview'
import blocks from '../../parts/blocks.module.css'
import styles from '../../parts/settings.module.css'

export function BookingPreview({ periodLabel }: { periodLabel: string }) {
  const t = useT()
  const settings = useSettings()
  const projects = useActiveProjects()
  const categories = useCategories()
  const labels = useBookingColumnLabels()
  const sample = sampleProject(projects, categories, t('settings.booking.sampleProject'))
  const line = sampleBookingLine(settings, periodLabel, sample)
  const cells = previewCells(settings, line, labels)
  return (
    <div className={styles.stack}>
      <span className={styles.label}>{t('settings.booking.copyPreview')}</span>
      <Table aria-label={t('settings.booking.copyPreview')} wrapperClassName={blocks.previewTable}>
        {settings.booking.includeHeaderRow && (
          <thead>
            <tr>
              {cells.map((c) => (
                <Th key={c.column} numeric={c.column === 'hours'}>
                  {c.label}
                </Th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          <tr>
            {cells.map((c) => (
              <Td key={c.column} numeric={c.column === 'hours'} className={blocks.previewCell}>
                {c.value || t('settings.data.nothing')}
              </Td>
            ))}
          </tr>
        </tbody>
      </Table>
    </div>
  )
}
