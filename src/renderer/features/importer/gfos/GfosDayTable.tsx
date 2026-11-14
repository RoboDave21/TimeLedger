/**
 * One row per pasted day: tick box, day, status and the clock times stored
 * now next to the ones from GFOS. A changed day is marked clearly, because
 * writing it replaces times that may have been corrected by hand.
 */
import type { IsoDate } from '@shared/types'
import { useFormat, useT } from '@renderer/i18n'
import { Badge, Checkbox, Table, Td, Th, Tooltip, Tr, type Tone } from '@renderer/ui'
import { selectionState, type GfosRowStatus, type GfosRowView } from '../logic/gfosModel'
import { setDeselected, useImportUi } from '../state/importUi'
import { IntervalList } from './IntervalList'
import styles from './Gfos.module.css'

const TONE: Record<GfosRowStatus, Tone> = {
  new: 'neutral',
  changed: 'warning',
  same: 'neutral',
  // Broken clock times are a warning (amber), like everywhere else; red means over-assigned.
  invalid: 'warning'
}

function toggle(date: IsoDate, select: boolean): void {
  const current = useImportUi.getState().deselected
  setDeselected(select ? current.filter((d) => d !== date) : [...current, date])
}

function StatusBadge({ status }: { status: GfosRowStatus }) {
  const t = useT()
  const badge = <Badge tone={TONE[status]}>{t(`importer.gfos.status.${status}`)}</Badge>
  if (status !== 'changed' && status !== 'invalid') return badge
  const tip = status === 'changed' ? t('importer.gfos.changedTip') : t('importer.gfos.invalidTip')
  return (
    <Tooltip content={tip}>
      <span tabIndex={0} className={styles.badgeTrigger}>
        {badge}
      </span>
    </Tooltip>
  )
}

export function GfosDayTable({ rows }: { rows: GfosRowView[] }) {
  const t = useT()
  const fmt = useFormat()
  const selectable = rows.filter((r) => r.selectable)
  const all = selectionState(rows)
  const setAll = (on: boolean): void =>
    setDeselected(
      on ? [] : [...useImportUi.getState().deselected, ...selectable.map((r) => r.date)]
    )
  return (
    <Table density="compact" className={styles.table}>
      <thead>
        <tr>
          <Th className={styles.checkCol}>
            {selectable.length > 0 && (
              <Checkbox
                aria-label={t('importer.gfos.selectAll')}
                checked={all === 'all'}
                indeterminate={all === 'some'}
                onChange={setAll}
              />
            )}
          </Th>
          <Th className={styles.dayCol}>{t('importer.gfos.columns.day')}</Th>
          <Th className={styles.statusCol}>{t('importer.gfos.columns.status')}</Th>
          <Th>{t('importer.gfos.columns.stored')}</Th>
          <Th>{t('importer.gfos.columns.fromGfos')}</Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <Tr key={row.date}>
            <Td className={styles.checkCol}>
              {row.selectable && (
                <Checkbox
                  aria-label={t('importer.gfos.selectDay', { date: fmt.dateShort(row.date) })}
                  checked={row.selected}
                  onChange={(on) => toggle(row.date, on)}
                />
              )}
            </Td>
            <Td className={`num ${styles.dayCol}`}>{fmt.dateShort(row.date)}</Td>
            <Td className={styles.statusCol}>
              <StatusBadge status={row.status} />
            </Td>
            <Td muted={row.status !== 'same'}>
              <IntervalList intervals={row.before} struck={row.status === 'changed'} />
            </Td>
            <Td>
              <IntervalList intervals={row.after} />
            </Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  )
}
