/**
 * Flextime over the years: the source line, one sentence (all months agree,
 * or the first month a difference arose in, with a button that opens it -
 * in the first tab when its statement is loaded there, else in the
 * Timesheet), the chart of the month ends and the year / month table.
 */
import { useMemo, type ReactNode } from 'react'
import { flexChain } from '@shared/stats'
import { goTo } from '@renderer/app/navStore'
import { useAppStore } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Button, EmptyState, Tooltip } from '@renderer/ui'
import { flexSummary, isResetCorrection, statementHasMonth } from '../logic/historyModel'
import { setCheckTab } from '../state/checkUi'
import { useImportUi } from '../state/importUi'
import { FlexChart } from './FlexChart'
import { FlexTable } from './FlexTable'
import { emphasized, SummaryLine } from './SummaryLine'
import { useMonthNames } from './useMonthNames'
import styles from './History.module.css'

export function FlexHistory({ control }: { control: ReactNode }) {
  const t = useT()
  const fmt = useFormat()
  const names = useMonthNames()
  const data = useAppStore((s) => s.data)
  const today = useAppStore((s) => s.today)
  const sap = useImportUi((s) => s.sap)
  const chain = useMemo(() => flexChain(data, today, isResetCorrection), [data, today])

  if (!chain)
    return (
      <>
        <div className={styles.head}>{control}</div>
        <EmptyState
          title={t('balanceHistory.flex.beforeStartTitle')}
          text={t('balanceHistory.flex.beforeStart', {
            date: fmt.dayMonthYear(data.settings.flextime.startDate)
          })}
        />
      </>
    )

  const summary = flexSummary(chain)
  const range = `${names.short(chain.first)} – ${names.short(chain.last)}`
  const source =
    chain.sapMonths === 1
      ? t('balanceHistory.flex.sourceOne', { range })
      : t('balanceHistory.flex.source', { range, count: chain.sapMonths })

  let text = t('balanceHistory.flex.allAgree', { month: names.long(summary.first) })
  let action: ReactNode = null
  if (summary.kind !== 'agree') {
    const { cause } = summary
    const hours = fmt.hours(Math.abs(cause.stepHc), { unit: true })
    const gap = t(cause.stepHc > 0 ? 'balanceHistory.gapMore' : 'balanceHistory.gapLess', { hours })
    text = t(
      summary.kind === 'one' ? 'balanceHistory.flex.oneCause' : 'balanceHistory.flex.manyCauses',
      {
        month: names.long(summary.first),
        cause: emphasized(names.long(cause.month)),
        gap: emphasized(gap),
        count: summary.count
      }
    )
    const month = names.long(cause.month)
    const inCheck = statementHasMonth(sap, cause.month)
    action = (
      <Tooltip
        content={t(
          inCheck ? 'balanceHistory.flex.checkMonthTip' : 'balanceHistory.flex.openMonthTip',
          { month }
        )}
      >
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            inCheck
              ? setCheckTab('statement')
              : goTo('timesheet', { date: `${cause.month}-01`, from: 'sapCheck' })
          }
        >
          {t(inCheck ? 'balanceHistory.flex.checkMonth' : 'balanceHistory.flex.openMonth', {
            month
          })}
        </Button>
      </Tooltip>
    )
  }

  return (
    <>
      <div className={styles.head}>
        {control}
        <span className={styles.source}>{source}</span>
      </div>
      <SummaryLine text={text} action={action} />
      <FlexChart chain={chain} />
      <FlexTable chain={chain} />
      <p className={styles.footnote}>{t('balanceHistory.flex.footnote')}</p>
    </>
  )
}
