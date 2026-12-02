/**
 * Settings > SAP booking format: the booking text template (placeholders
 * explained, live preview), the language of the period, the decimal
 * separator, for which categories the project name is added to the text
 * (`booking/AppendNameGroup.tsx`), which of SAP's seven columns "Copy for SAP" fills (one switched
 * off stays an empty cell), the header row, and a preview of one copied line.
 */
import {
  SAP_COLUMNS,
  exampleBookingText,
  periodForMonth,
  periodLabel,
  unknownPlaceholders
} from '@shared/booking'
import type { BookingSettings } from '@shared/types'
import { ProfileGapNote, useBookingColumnLabels } from '@renderer/common'
import { updateBookingSettings, useSettings, useToday } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Checkbox, CommitTextInput, Field, SegmentedControl } from '@renderer/ui'
import { toggleColumn } from '../logic/sapPreview'
import { showSection } from '../state/settingsUi'
import { WarningLine } from '../parts/WarningLine'
import { SettingsGroup, SettingsSection } from '../parts/SettingsSection'
import { AppendNameGroup } from './booking/AppendNameGroup'
import { BookingPreview } from './booking/BookingPreview'
import blocks from '../parts/blocks.module.css'
import styles from '../parts/settings.module.css'

export function BookingSection() {
  const t = useT()
  const settings = useSettings()
  const labels = useBookingColumnLabels()
  const today = useToday()
  const booking = settings.booking
  const period = periodLabel(periodForMonth(today), booking.periodLanguage)
  const text = exampleBookingText(settings, {
    periodLabel: period,
    projectName: t('settings.booking.sampleProject'),
    appendProjectName: false
  })
  const unknown = unknownPlaceholders(booking.textTemplate)

  return (
    <SettingsSection title={t('settings.sections.booking')} intro={t('settings.booking.intro')}>
      <div className={styles.fields}>
        <div className={styles.stack}>
          <Field
            label={t('settings.booking.template')}
            hint={t('settings.booking.templateHint', { example: period })}
          >
            <CommitTextInput
              value={booking.textTemplate}
              allowEmpty={false}
              refusedReason={t('settings.booking.templateMissing')}
              className={styles.mono}
              onCommit={(textTemplate) => updateBookingSettings({ textTemplate })}
            />
          </Field>
          {unknown.length > 0 && (
            <WarningLine>
              {t('settings.booking.unknownPlaceholders', { list: unknown.join(', ') })}
            </WarningLine>
          )}
        </div>
        <div className={styles.example}>
          <p className={styles.exampleLine}>{t('settings.booking.preview', { text })}</p>
          <p className={styles.exampleDetail}>{t('settings.booking.appendNote')}</p>
          <ProfileGapNote
            className={styles.exampleNote}
            onOpenProfile={() => showSection('profile')}
          />
        </div>
        <div className={styles.pair}>
          <Field
            label={t('settings.booking.periodLanguage')}
            hint={t('settings.booking.periodLanguageHint')}
          >
            <SegmentedControl<BookingSettings['periodLanguage']>
              aria-label={t('settings.booking.periodLanguage')}
              value={booking.periodLanguage}
              onChange={(periodLanguage) => updateBookingSettings({ periodLanguage })}
              options={[
                { value: 'de', label: t('common.languageNames.de') },
                { value: 'en', label: t('common.languageNames.en') }
              ]}
            />
          </Field>
          <Field label={t('settings.booking.decimal')} hint={t('settings.booking.decimalHint')}>
            <SegmentedControl<BookingSettings['decimalSeparator']>
              aria-label={t('settings.booking.decimal')}
              value={booking.decimalSeparator}
              onChange={(decimalSeparator) => updateBookingSettings({ decimalSeparator })}
              options={[
                { value: ',', label: t('settings.booking.comma') },
                { value: '.', label: t('settings.booking.point') }
              ]}
            />
          </Field>
        </div>
      </div>
      <AppendNameGroup periodLabel={period} />
      <SettingsGroup title={t('settings.booking.columns')} hint={t('settings.booking.columnsHint')}>
        <div className={blocks.columnList}>
          {SAP_COLUMNS.map((column) => {
            const checked = booking.copyColumns.includes(column)
            return (
              <Checkbox
                key={column}
                checked={checked}
                disabled={checked && booking.copyColumns.length === 1}
                label={labels[column]}
                onChange={(on) =>
                  updateBookingSettings({
                    copyColumns: toggleColumn(booking.copyColumns, column, on)
                  })
                }
              />
            )
          })}
        </div>
        <Checkbox
          checked={booking.includeHeaderRow}
          label={t('settings.booking.headerRow')}
          onChange={(includeHeaderRow) => updateBookingSettings({ includeHeaderRow })}
        />
        <BookingPreview periodLabel={period} />
      </SettingsGroup>
    </SettingsSection>
  )
}
