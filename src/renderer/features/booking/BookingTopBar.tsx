/**
 * Period controls in the app's top bar: Month / Week / Day / Custom range,
 * previous / next, and the period's label as SAP will see it in the text
 * (hidden on narrow windows; the page heading shows it too). The dates of a
 * custom range are edited in the page header (CustomRangeFields).
 */
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { periodLabel, shiftPeriod, type BookingPeriod, type PeriodKind } from '@shared/booking'
import { TopBarActions } from '@renderer/common'
import { useSettings, useToday } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { IconButton, SegmentedControl, Tooltip } from '@renderer/ui'
import { switchPeriodKind } from './logic/periodNav'
import { setPeriod } from './state/bookingUi'
import styles from './BookingView.module.css'

const KINDS: PeriodKind[] = ['month', 'week', 'day', 'custom']

export function BookingTopBar({ period }: { period: BookingPeriod }) {
  const t = useT()
  const today = useToday()
  const language = useSettings().booking.periodLanguage

  return (
    <TopBarActions>
      <div className={styles.topBar}>
        <SegmentedControl
          size="sm"
          aria-label={t('booking.period.label')}
          value={period.kind}
          onChange={(kind) => setPeriod(switchPeriodKind(period, kind, today))}
          options={KINDS.map((kind) => ({
            value: kind,
            label: t(`booking.period.kinds.${kind}` as const)
          }))}
        />
        <div className={styles.stepper}>
          <IconButton
            size="sm"
            icon={ChevronLeft}
            label={t('booking.period.previous')}
            onClick={() => setPeriod(shiftPeriod(period, -1))}
          />
          <Tooltip content={t('booking.period.sapLabelTip')}>
            <span className={styles.periodLabel} tabIndex={0}>
              {periodLabel(period, language)}
            </span>
          </Tooltip>
          <IconButton
            size="sm"
            icon={ChevronRight}
            label={t('booking.period.next')}
            onClick={() => setPeriod(shiftPeriod(period, 1))}
          />
        </div>
      </div>
    </TopBarActions>
  )
}
