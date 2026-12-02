/**
 * One evaluation period of the statement: a calm summary line first ("22 days
 * checked · 20 agree · 2 differences"), then only the differing days (days
 * that differ only in office / home office as one quiet group), the
 * balances, transfers and core-time violations. A period that agrees
 * completely says so in one line.
 */
import { Fragment, useMemo } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { endOfMonth } from '@shared/calendar'
import type { DateSpan, DayDiff, PeriodCheck } from '@shared/importers'
import type { IsoDate } from '@shared/types'
import { useFormat, useT, type Format, type Translate } from '@renderer/i18n'
import { Button, Card } from '@renderer/ui'
import { sapPeriodModel, type SapPeriodModel } from '../logic/sapModel'
import { useSapCommands } from '../useSapCommands'
import { SapBalances } from './SapBalances'
import { SapCoreTime } from './SapCoreTime'
import { SapDayTable } from './SapDayTable'
import { SapKindOnly } from './SapKindOnly'
import { SapTransfers } from './SapTransfers'
import styles from './Sap.module.css'

function periodTitle(fmt: Format, from: IsoDate, to: IsoDate): string {
  const wholeMonth = from.endsWith('-01') && to === endOfMonth(from)
  return wholeMonth
    ? fmt.monthYear(Number(from.slice(0, 4)), Number(from.slice(5, 7)))
    : fmt.dateRange(from, to)
}

function summaryParts(t: Translate, m: SapPeriodModel, confirmed: number): string[] {
  const c = m.counts
  const parts = [
    c.checked === 1
      ? t('sapCheck.period.checkedOne')
      : t('sapCheck.period.checked', { count: c.checked }),
    t('sapCheck.period.agree', { count: c.agree }),
    c.differ === 1
      ? t('sapCheck.period.differenceOne')
      : t('sapCheck.period.differences', { count: c.differ })
  ]
  if (c.kindOnly > 0)
    parts.push(
      m.officeHomeOnly
        ? t('sapCheck.period.kindOnlyOfficeHome', { count: c.kindOnly })
        : t('sapCheck.period.kindOnly', { count: c.kindOnly })
    )
  if (c.fixed > 0) parts.push(t('sapCheck.period.fixed', { count: c.fixed }))
  if (confirmed > 0)
    parts.push(
      confirmed === 1
        ? t('sapCheck.period.confirmedOne')
        : t('sapCheck.period.confirmed', { count: confirmed })
    )
  return parts
}

export interface SapPeriodProps {
  check: PeriodCheck
  /** Days that differed when loaded, with their differences. */
  initial: Record<IsoDate, DayDiff[]>
  /** How many days of this period had their credit by hand confirmed by SAP on loading. */
  confirmed: number
}

export function SapPeriod({ check, initial, confirmed }: SapPeriodProps) {
  const t = useT()
  const fmt = useFormat()
  const commands = useSapCommands()
  const model = useMemo(() => sapPeriodModel(check, initial), [check, initial])
  const title = periodTitle(fmt, check.from, check.to)
  const spanLine = (
    span: DateSpan | null,
    one: 'beforeOne' | 'notListedOne',
    many: 'before' | 'notListed'
  ) =>
    span && (
      <p className={styles.muted}>
        {span.count === 1
          ? t(`sapCheck.period.${one}`, { range: fmt.dateRange(span.from, span.to) })
          : t(`sapCheck.period.${many}`, {
              count: span.count,
              range: fmt.dateRange(span.from, span.to)
            })}
      </p>
    )
  const beforeLine = (
    <>
      {spanLine(check.before, 'beforeOne', 'before')}
      {spanLine(check.notListed, 'notListedOne', 'notListed')}
    </>
  )

  if (check.noAppData || model.allAgree) {
    return (
      <Card title={title}>
        <div className={styles.period}>
          {check.noAppData ? (
            <p className={styles.muted}>{t('sapCheck.period.noAppData')}</p>
          ) : (
            <p className={styles.agree}>
              <CheckCircle2 size={16} aria-hidden />
              {t('sapCheck.period.allAgree', { count: model.counts.checked })}
            </p>
          )}
          {beforeLine}
        </div>
      </Card>
    )
  }

  const takeAll = model.takeAll.length >= 2 && (
    <Button size="sm" variant="secondary" onClick={() => commands.takeAllTimes(model.takeAll)}>
      {t('sapCheck.period.takeAllTimes', { count: model.takeAll.length })}
    </Button>
  )
  const takeAbsences = model.takeAbsences.length >= 2 && (
    <Button size="sm" variant="secondary" onClick={() => commands.takeAbsences(model.takeAbsences)}>
      {t('sapCheck.period.takeAllAbsences', { count: model.takeAbsences.length })}
    </Button>
  )
  const takeValues = model.takeValues.length >= 2 && (
    <Button size="sm" variant="secondary" onClick={() => commands.takeAllValues(model.takeValues)}>
      {t('sapCheck.period.takeAllValues', { count: model.takeValues.length })}
    </Button>
  )
  const actions = (takeAll || takeAbsences || takeValues) && (
    <>
      {takeAbsences}
      {takeValues}
      {takeAll}
    </>
  )
  return (
    <Card title={title} actions={actions || undefined}>
      <div className={styles.period}>
        <p className={styles.summary}>
          {summaryParts(t, model, confirmed).map((part, i) => (
            <Fragment key={part}>
              {i > 0 && (
                <span className={styles.summarySep} aria-hidden>
                  ·
                </span>
              )}
              {part}
            </Fragment>
          ))}
        </p>
        {beforeLine}
        {model.rows.length > 0 && <SapDayTable rows={model.rows} />}
        {model.kindOnly.length > 0 && (
          <SapKindOnly
            kindOnly={model.kindOnly}
            officeHomeOnly={model.officeHomeOnly}
            takeKinds={model.takeKinds}
          />
        )}
        <SapBalances
          balances={check.balances}
          periodFrom={check.from}
          periodTo={check.to}
          vacationFix={check.vacationFix}
          frameCut={check.frameCut}
        />
        {(check.transfers.length > 0 || check.missingPayouts.length > 0) && (
          <SapTransfers transfers={check.transfers} missingPayouts={check.missingPayouts} />
        )}
        {check.coreViolations.length > 0 && <SapCoreTime violations={check.coreViolations} />}
      </div>
    </Card>
  )
}
