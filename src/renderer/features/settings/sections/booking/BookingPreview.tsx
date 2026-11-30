/**
 * One line as "Copy for SAP" would put it on the clipboard: SAP's seven
 * columns with SAP's titles (the header row when it is included), a column
 * switched off as an empty, dimmed cell; built with the real
 * booking line from the profile and the first active project with a code
 * (its category decides the " - project" suffix), 8.5 hours, this month.
 */
import { useActiveProjects, useCategories, useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { cx, Table, Td, Th } from '@renderer/ui'
import { previewCells, sampleBookingLine, sampleProject } from '../../logic/sapPreview'
import blocks from '../../parts/blocks.module.css'
import styles from '../../parts/settings.module.css'

export function BookingPreview({ periodLabel }: { periodLabel: string }) {
  const t = useT()
  const settings = useSettings()
  const projects = useActiveProjects()
  const categories = useCategories()
  const sample = sampleProject(projects, categories, t('settings.booking.sampleProject'))
  const line = sampleBookingLine(settings, periodLabel, sample)
  const cells = previewCells(settings, line)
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
              <Td
                key={c.column}
                numeric={c.column === 'hours'}
                className={cx(blocks.previewCell, c.off && blocks.previewOff)}
              >
                {c.off ? t('settings.booking.columnOff') : c.value || t('settings.data.nothing')}
              </Td>
            ))}
          </tr>
        </tbody>
      </Table>
    </div>
  )
}
