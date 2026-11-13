/**
 * Period controls in the app's top bar: Year / Month / Custom range,
 * previous / next and "Today". The dates of a custom range are edited in
 * the page header (like the Booking screen; the top bar has no room for
 * them in German at 1100 px).
 */
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { TopBarActions } from '@renderer/common'
import { useToday } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, IconButton, SegmentedControl } from '@renderer/ui'
import {
  containsToday,
  periodWithToday,
  shiftPeriod,
  switchKind,
  type InsightsPeriod,
  type InsightsPeriodKind
} from './logic/period'
import { setPeriod } from './state/insightsUi'
import styles from './InsightsView.module.css'

const KINDS: InsightsPeriodKind[] = ['year', 'month', 'custom']

export function InsightsTopBar({ period }: { period: InsightsPeriod }) {
  const t = useT()
  const today = useToday()
  const next = shiftPeriod(period, 1)
  return (
    <TopBarActions>
      <div className={styles.topBar}>
        <SegmentedControl
          size="sm"
          aria-label={t('insights.period.label')}
          value={period.kind}
          onChange={(kind) => setPeriod(switchKind(period, kind, today))}
          options={KINDS.map((kind) => ({
            value: kind,
            label: t(`insights.period.kinds.${kind}` as const)
          }))}
        />
        <div className={styles.stepper}>
          <IconButton
            size="sm"
            icon={ChevronLeft}
            label={t('insights.period.previous')}
            onClick={() => setPeriod(shiftPeriod(period, -1))}
          />
          <IconButton
            size="sm"
            icon={ChevronRight}
            label={t('insights.period.next')}
            disabled={next.range.from > today}
            onClick={() => setPeriod(next)}
          />
        </div>
        <Button
          size="sm"
          variant="ghost"
          disabled={containsToday(period, today) && period.kind !== 'custom'}
          onClick={() => setPeriod(periodWithToday(period, today))}
        >
          {t('common.today')}
        </Button>
      </div>
    </TopBarActions>
  )
}
