/**
 * Settings > SAP booking format: the booking text template (placeholders
 * explained, live preview), the language of the period, the decimal
 * separator, which columns "Copy for SAP" includes, the header row, and a
 * preview of one copied line.
 */
import {
  BOOKING_COLUMNS,
  exampleBookingText,
  periodForMonth,
  periodLabel
} from '@shared/booking'
import type { BookingSettings } from '@shared/types'
import { useBookingColumnLabels } from '@renderer/common'
import { updateBookingSettings, useSettings, useToday } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Checkbox, CommitTextInput, Field, SegmentedControl } from '@renderer/ui'
import { toggleColumn } from '../logic/sapPreview'
import { SettingsGroup, SettingsSection } from '../parts/SettingsSection'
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
    appendProjectName: false,
    sampleLastName: t('common.sample.lastName'),
    sampleFirstName: t('common.sample.firstName')
  })

  return (
    <SettingsSection title={t('settings.sections.booking')} intro={t('settings.booking.intro')}>
      <div className={styles.fields}>
        <Field label={t('settings.booking.template')} hint={t('settings.booking.templateHint')}>
          <CommitTextInput
            value={booking.textTemplate}
            allowEmpty={false}
            className={styles.mono}
            onCommit={(textTemplate) => updateBookingSettings({ textTemplate })}
          />
        </Field>
        <div className={styles.example}>
          <p className={styles.exampleLine}>{t('settings.booking.preview', { text })}</p>
          <p className={styles.exampleDetail}>{t('settings.booking.appendNote')}</p>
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
      <SettingsGroup title={t('settings.booking.columns')} hint={t('settings.booking.columnsHint')}>
        <div className={blocks.columnList}>
          {BOOKING_COLUMNS.map((column) => {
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
        <BookingPreview text={text} />
      </SettingsGroup>
    </SettingsSection>
  )
}
