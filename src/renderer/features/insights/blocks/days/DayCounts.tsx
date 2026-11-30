/**
 * The legend of "The year in days", with the number of days of each kind,
 * under the squares, in two lines: the working days by place (office, home
 * office, business trip - counted by square, so a day with both counts as a
 * business trip; a day only partly at home counts as home office, its tip
 * says how many, and a half-green swatch explains it when there are any), then the days away (vacation, flextime off, sick / doctor's
 * visit and holidays always; short-time work, other absence and days without
 * data only when there are any; the grey of a day without a schedule (weekend)
 * when the squares show one; when a square is half filled, what that means). A quiet line below names training days, when there are any.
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

/** Away kinds with their own legend entry (sick and doctor's visit share one). */
const AWAY_ORDER: readonly AwayMark[] = ['vacation', 'flextime', 'shortTime']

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

/** The line's heading ("Working days 212", "Away"). */
function Head({ children }: { children: ReactNode }) {
  return <li className={cx(styles.item, styles.head)}>{children}</li>
}

export function DayCounts({ model }: { model: InsightsModel }) {
  const t = useT()
  const { counts, weeks } = model.calendar
  const anyPart = weeks.some((w) => w.cells.some((c) => c?.part))
  const anyFree = weeks.some((w) => w.cells.some((c) => c?.mark === 'free'))
  const health = counts.sick + counts.doctor

  return (
    <div className={styles.legend}>
      <ul className={styles.items} aria-label={t('insights.figures.workingDays')}>
        <Head>
          <TipLabel
            label={t('insights.figures.workingDays')}
            tip={t('insights.figures.workingDaysTip')}
          />
          <span className={cx(styles.itemValue, 'num')}>{model.workedDays}</span>
        </Head>
        <Item
          swatch={days.worked}
          label={t('insights.days.office')}
          tip={t('insights.days.officeTip')}
          value={counts.office}
        />
        <Item
          swatch={cx(days.worked, days.homeoffice)}
          label={t('days.homeoffice')}
          tip={
            counts.homeofficePart > 0
              ? t('insights.days.homeOfficeTip', { part: counts.homeofficePart })
              : t('insights.figures.homeOfficeDaysTip')
          }
          value={counts.homeoffice}
        />
        <Item
          swatch={cx(days.worked, days.businessTrip)}
          label={t('days.businessTrip')}
          tip={t('insights.days.businessTripTip')}
          value={counts.businessTrip}
        />
        {counts.homeofficePart > 0 && (
          <Item
            swatch={cx(days.worked, days.homeoffice, days.homePart)}
            label={t('insights.days.homePartNote')}
          />
        )}
      </ul>
      <ul className={styles.items} aria-label={t('insights.days.away')}>
        <Head>{t('insights.days.away')}</Head>
        {AWAY_ORDER.filter((m) => m !== 'shortTime' || counts[m] > 0).map((m) => (
          <Item
            key={m}
            swatch={days[m]}
            label={t(AWAY_LABEL[m])}
            tip={m === 'vacation' ? t('insights.figures.vacationDaysTip') : undefined}
            value={counts[m]}
          />
        ))}
        <Item
          swatch={days.sick}
          label={t('insights.days.sickOrDoctor')}
          tip={t('insights.days.sickOrDoctorTip', { sick: counts.sick, doctor: counts.doctor })}
          value={health}
        />
        {counts.other > 0 && (
          <Item swatch={days.other} label={t(AWAY_LABEL.other)} value={counts.other} />
        )}
        <Item swatch={days.holiday} label={t('insights.days.holidays')} value={counts.holiday} />
        {anyFree && <Item swatch={days.free} label={t('insights.days.free')} />}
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
      {model.trainingDays > 0 && (
        <ul className={cx(styles.items, styles.quiet)} aria-label={t('insights.days.ofWhich')}>
          <li className={styles.item} aria-hidden>
            {t('insights.days.ofWhich')}
          </li>
          <Item
            label={t('days.training')}
            tip={t('insights.days.trainingTip')}
            value={model.trainingDays}
          />
        </ul>
      )}
    </div>
  )
}
