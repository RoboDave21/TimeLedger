/**
 * Cells of the flextime table: an hours value or a quiet dash, a correction
 * value that opens Settings with its short reason below, the payout of a
 * month (or "none" in a month without payout), SAP's month end and the
 * difference ("agrees" muted, else signed in success / danger text).
 */
import type { FlexChainMonth } from '@shared/stats'
import type { Adjustment, Hc } from '@shared/types'
import { HoursValue } from '@renderer/common'
import { goTo } from '@renderer/app/navStore'
import { useT } from '@renderer/i18n'
import { cx, Tooltip } from '@renderer/ui'
import { correctionNote } from '../logic/historyModel'
import styles from './History.module.css'

export const DASH = '–'

/** An hours value; `signed` adds the plus sign, `toned` colours it by its sign (the days). */
export function HoursCell({
  hc,
  signed,
  toned,
  dashZero
}: {
  hc: Hc
  signed?: boolean
  toned?: boolean
  dashZero?: boolean
}) {
  return (
    <td className={styles.num}>
      {dashZero && hc === 0 ? (
        <span className={styles.none}>{DASH}</span>
      ) : (
        <HoursValue hc={hc} dimZero={false} showPlus={signed || toned} toneBySign={toned} />
      )}
    </td>
  )
}

/** A month's corrections of one column: the sum (opens Settings) and the short reason. */
export function CorrectionCell({
  hc,
  list,
  section
}: {
  hc: Hc
  list: readonly Adjustment[]
  section: 'flextime' | 'vacation'
}) {
  const t = useT()
  if (list.length === 0) return <HoursCell hc={0} dashZero />
  const note = correctionNote(list)
  const tip = t(
    section === 'flextime'
      ? 'balanceHistory.flex.openCorrection'
      : 'balanceHistory.vacation.openCorrection'
  )
  return (
    <td className={styles.num}>
      <Tooltip content={tip}>
        <button
          type="button"
          className={styles.link}
          onClick={() => goTo('settings', { section, date: list[0]!.date })}
        >
          <HoursValue hc={hc} dimZero={false} showPlus />
        </button>
      </Tooltip>
      {note && (
        <span className={styles.reason} title={note}>
          {note}
        </span>
      )}
    </td>
  )
}

export function PayoutCell({ m }: { m: FlexChainMonth }) {
  const t = useT()
  if (m.payoutHc > 0) return <HoursCell hc={-m.payoutHc} />
  if (!m.payoutSkipped) return <HoursCell hc={0} dashZero />
  return (
    <td className={styles.num}>
      <Tooltip content={t('balanceHistory.flex.payoutNoneTip')}>
        <span className={styles.none} tabIndex={0}>
          {t('balanceHistory.flex.payoutNone')}
        </span>
      </Tooltip>
    </td>
  )
}

export function SapCell({ hc }: { hc: Hc | null }) {
  return (
    <td className={cx(styles.num, styles.sap)}>
      {hc === null ? (
        <span className={styles.none}>{DASH}</span>
      ) : (
        <HoursValue hc={hc} dimZero={false} />
      )}
    </td>
  )
}

/**
 * A month whose SAP month end and next opening disagree with nothing known
 * to explain it: both of SAP's figures, and "unclear" instead of a difference.
 */
export function UnclearCells({ unclear }: { unclear: { printedHc: Hc; nextStartHc: Hc } }) {
  const t = useT()
  return (
    <>
      <td className={cx(styles.num, styles.sap)}>
        <HoursValue hc={unclear.printedHc} dimZero={false} />
        <span className={styles.nextStart}>
          {t('balanceHistory.flex.nextStart')}{' '}
          <HoursValue hc={unclear.nextStartHc} dimZero={false} />
        </span>
      </td>
      <td className={styles.num}>
        <Tooltip content={t('balanceHistory.flex.unclearHint')}>
          <span>{t('balanceHistory.flex.unclear')}</span>
        </Tooltip>
      </td>
    </>
  )
}

/** "agrees" (muted), the signed difference, or a text such as "2 months differ". */
export function DiffCell({ diffHc, text }: { diffHc: Hc | null; text?: string }) {
  const t = useT()
  return (
    <td className={styles.num}>
      {text ? (
        <span>{text}</span>
      ) : diffHc === null ? (
        <span className={styles.none}>{DASH}</span>
      ) : diffHc === 0 ? (
        <span className={styles.none}>{t('balanceHistory.agrees')}</span>
      ) : (
        <b>
          <HoursValue hc={diffHc} showPlus toneBySign />
        </b>
      )}
    </td>
  )
}
