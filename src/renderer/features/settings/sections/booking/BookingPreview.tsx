/**
 * One line as "Copy for SAP" would put it on the clipboard: the selected
 * columns (with the header row when it is included), filled from the profile
 * and a sample project with 8.5 hours.
 */
import { useBookingColumnLabels } from '@renderer/common'
import { useActiveProjects, useSettings } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Table, Td, Th } from '@renderer/ui'
import { previewCells, sampleBookingLine } from '../../logic/sapPreview'
import blocks from '../../parts/blocks.module.css'
import styles from '../../parts/settings.module.css'

export function BookingPreview({ text }: { text: string }) {
  const t = useT()
  const settings = useSettings()
  const projects = useActiveProjects()
  const labels = useBookingColumnLabels()
  const sample = projects.find((p) => p.code)
  const line = sampleBookingLine(
    settings,
    {
      name: sample?.name ?? t('settings.booking.sampleProject'),
      code: sample?.code ?? '',
      hc: 850
    },
    text
  )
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
