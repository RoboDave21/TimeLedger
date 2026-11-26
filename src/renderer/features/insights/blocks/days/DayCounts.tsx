/**
 * The legend of "The year in days", with the number of days of each kind,
 * under the squares: first the colours (working days, then each kind of time
 * away - vacation, flextime off, sick and holidays always; short-time work,
 * doctor's visits, other absence and days without data only when there are
 * any - and, when a square is half filled, what that means), then a quiet
 * line with what the working days included (home office; business trip and
 * training only when there are any).
 */
import type { ReactNode } from 'react'
import { useT } from '@renderer/i18n'
import { cx } from '@renderer/ui'
import type { InsightsModel } from '../../logic/insightsModel'
import type { AwayMark } from '../../logic/periodDays'
import { TipLabel } from '../../parts/TipLabel'
import { AWAY_LABEL } from './dayText'
import days from './Days.module.css'
import styles from './DayCounts.module.css'

const ALWAYS: readonly AwayMark[] = ['vacation', 'flextime', 'sick']
const ORDER: readonly AwayMark[] = ['vacation', 'flextime', 'shortTime', 'sick', 'doctor', 'other']

function Item({
  swatch,
  label,
  tip,
  value
}: {
  swatch?: string
  label: string
  tip?: string
  value?: ReactNode
}) {
  return (
    <li className={styles.item}>
      {swatch && <span className={cx(days.cell, styles.swatch, swatch)} />}
      {tip ? <TipLabel label={label} tip={tip} /> : <span>{label}</span>}
      {value != null && <span className={cx(styles.itemValue, 'num')}>{value}</span>}
    </li>
  )
}

export function DayCounts({ model }: { model: InsightsModel }) {
  const t = useT()
  const { counts, weeks } = model.calendar
  const anyPart = weeks.some((w) => w.cells.some((c) => c?.part))

  return (
    <div className={styles.legend}>
      <ul className={styles.items} aria-label={t('insights.days.legend')}>
        <Item
          swatch={days.worked}
          label={t('insights.figures.workingDays')}
          tip={t('insights.figures.workingDaysTip')}
          value={model.workedDays}
        />
        {ORDER.filter((m) => ALWAYS.includes(m) || counts[m] > 0).map((m) => (
          <Item
            key={m}
            swatch={days[m]}
            label={t(AWAY_LABEL[m])}
            tip={m === 'vacation' ? t('insights.figures.vacationDaysTip') : undefined}
            value={counts[m]}
          />
        ))}
        <Item swatch={days.holiday} label={t('insights.days.holidays')} value={counts.holiday} />
        {counts.noData > 0 && (
          <Item swatch={days.noData} label={t('insights.days.noData')} value={counts.noData} />
        )}
        {anyPart && (
          <Item
            swatch={cx(days.worked, days.part, days['part-vacation'])}
            label={t('insights.days.partNote')}
          />
        )}
      </ul>
      <ul className={cx(styles.items, styles.quiet)} aria-label={t('insights.days.ofWhich')}>
        <li className={styles.item} aria-hidden>
          {t('insights.days.ofWhich')}
        </li>
        <Item
          label={t('days.homeoffice')}
          tip={t('insights.figures.homeOfficeDaysTip')}
          value={model.homeOfficeDays}
        />
        {model.businessTripDays > 0 && (
          <Item
            label={t('days.businessTrip')}
            tip={t('insights.days.businessTripTip')}
            value={model.businessTripDays}
          />
        )}
        {model.trainingDays > 0 && (
          <Item
            label={t('days.training')}
            tip={t('insights.days.trainingTip')}
            value={model.trainingDays}
          />
        )}
      </ul>
    </div>
  )
}
