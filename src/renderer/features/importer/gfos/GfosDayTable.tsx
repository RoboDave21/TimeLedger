/**
 * One row per pasted day: tick box, day, status and the clock times stored
 * now next to the ones from GFOS. A changed day is marked clearly, because
 * writing it replaces times that may have been corrected by hand; a day with
 * a whole-day absence or a taken-over worked value ("conflict") names what
 * writing it replaces and starts unticked.
 */
import { useFormat, useT } from '@renderer/i18n'
import { Badge, Checkbox, Table, Td, Th, Tooltip, Tr, type Tone } from '@renderer/ui'
import {
  selectionState,
  tickedByDefault,
  type GfosRowStatus,
  type GfosRowView
} from '../logic/gfosModel'
import { setToggled, useImportUi } from '../state/importUi'
import { IntervalList } from './IntervalList'
import { ABSENCE_NAME, StoredCell } from './StoredCell'
import styles from './Gfos.module.css'

const TONE: Record<GfosRowStatus, Tone> = {
  new: 'neutral',
  changed: 'warning',
  same: 'neutral',
  // Broken clock times are a warning (amber), like everywhere else; red means over-assigned.
  invalid: 'warning',
  conflict: 'warning'
}

/** Ticks or unticks one day: remembered as "changed from its default tick". */
function setTick(row: GfosRowView, select: boolean): void {
  const rest = useImportUi.getState().toggled.filter((d) => d !== row.date)
  setToggled(select === tickedByDefault(row.status) ? rest : [...rest, row.date])
}

function badgeText(t: ReturnType<typeof useT>, row: GfosRowView): string {
  if (row.status !== 'conflict') return t(`importer.gfos.status.${row.status}`)
  const absence = row.replaces?.absence
  return absence !== undefined
    ? t('importer.gfos.status.conflictAbsence', { kind: t(ABSENCE_NAME[absence]) })
    : t('importer.gfos.status.conflictOverride')
}

function StatusBadge({ row }: { row: GfosRowView }) {
  const t = useT()
  const { status } = row
  const badge = <Badge tone={TONE[status]}>{badgeText(t, row)}</Badge>
  if (status !== 'changed' && status !== 'invalid' && status !== 'conflict') return badge
  const tip =
    status === 'changed'
      ? t('importer.gfos.changedTip')
      : status === 'conflict'
        ? t('importer.gfos.conflictTip')
        : t('importer.gfos.invalidTip')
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
  const setAll = (on: boolean): void => {
    const shown = new Set(selectable.map((r) => r.date))
    const others = useImportUi.getState().toggled.filter((d) => !shown.has(d))
    const flipped = selectable.filter((r) => tickedByDefault(r.status) !== on).map((r) => r.date)
    setToggled([...others, ...flipped])
  }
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
                  onChange={(on) => setTick(row, on)}
                />
              )}
            </Td>
            <Td className={`num ${styles.dayCol}`}>{fmt.dateShort(row.date)}</Td>
            <Td className={styles.statusCol}>
              <StatusBadge row={row} />
            </Td>
            <Td muted={row.status !== 'same'}>
              <StoredCell row={row} />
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
