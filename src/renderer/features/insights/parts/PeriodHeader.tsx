/**
 * Page heading of the Insights screen: the period ("2026", "November 2026",
 * or a custom range with its From / To fields) and, when the period reaches
 * past today, the note that it is counted up to today.
 */
import { useToday } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { DateInput } from '@renderer/ui'
import { customPeriod, type InsightsPeriod } from '../logic/period'
import { setPeriod } from '../state/insightsUi'
import styles from '../InsightsView.module.css'

export function PeriodHeader({ period }: { period: InsightsPeriod }) {
  const t = useT()
  const fmt = useFormat()
  const today = useToday()
  const { from, to } = period.range
  let title: string
  if (period.kind === 'year') title = from.slice(0, 4)
  else if (period.kind === 'month')
    title = fmt.monthYear(Number(from.slice(0, 4)), Number(from.slice(5, 7)))
  else title = fmt.dateRange(from, to)

  const cut = from <= today && today < to
  return (
    <header className={styles.header}>
      <div>
        <h2 className={styles.title}>{title}</h2>
        {cut && (
          <p className={styles.subtitle}>
            {t('insights.period.upToToday', { date: fmt.dayMonthYear(today) })}
          </p>
        )}
      </div>
      {period.kind === 'custom' && (
        <span className={styles.range}>
          <label className={styles.rangeField}>
            <span>{t('insights.period.from')}</span>
            <DateInput
              size="sm"
              value={from}
              onChange={(d) => d && setPeriod(customPeriod(d, to))}
            />
          </label>
          <label className={styles.rangeField}>
            <span>{t('insights.period.to')}</span>
            <DateInput
              size="sm"
              value={to}
              onChange={(d) => d && setPeriod(customPeriod(from, d))}
            />
          </label>
        </span>
      )}
    </header>
  )
}
