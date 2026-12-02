/**
 * The rows of the spread table: SAP's hours per project / sub-position (with
 * the receiver and what happens to the project: new, new sub-position,
 * archived -> active, the spellings of its receiver learned: "new spelling
 * from April 2025 - AG... stays for March 2025 and earlier"), and the hours already entered that
 * stay ("Keep").
 */
import type { SapExistingRow, SapSpellingNote, SapSpreadRow, SapTarget } from '@shared/importers'
import { fullReceiver, projectName, resolveTarget, shiftMonthKey } from '@shared/projects'
import { CategoryDot, HoursValue, monthText, useProjectColors } from '@renderer/common'
import { useCategoriesById, useAppStore } from '@renderer/data'
import { useFormat, useT } from '@renderer/i18n'
import { Badge } from '@renderer/ui'
import styles from './SapBookingsTable.module.css'

export function SapTargetRows({ rows }: { rows: SapSpreadRow[] }) {
  return (
    <>
      {rows.map((row) => (
        <tr key={row.target.key}>
          <td>
            <TargetCell target={row.target} />
          </td>
          {row.perSegmentHc.map((hc, i) => (
            <td key={i} className={styles.num}>
              <HoursValue hc={hc} />
            </td>
          ))}
          <td className={`${styles.num} ${styles.sap}`}>
            <HoursValue hc={row.totalHc} />
          </td>
        </tr>
      ))}
    </>
  )
}

function TargetCell({ target }: { target: SapTarget }) {
  const t = useT()
  const fmt = useFormat()
  // What taking over changes in the spellings of the receiver (with / without "M").
  const spellingText = (note: SapSpellingNote): string => {
    if (note.kind === 'earlier')
      return t('spellings.earlier', { code: note.code, month: monthText(fmt, note.until, 'long') })
    if (!note.from) return t('spellings.newCodePlain', { code: note.earlier })
    return t('spellings.newCode', {
      month: monthText(fmt, note.from, 'long'),
      earlier: note.earlier,
      before: monthText(fmt, shiftMonthKey(note.from, -1), 'long')
    })
  }
  const colors = useProjectColors()
  const color = target.projectId ? colors.get(target.projectId) : undefined
  // A new project with only its number shows the number in the name's place.
  const shown =
    target.projectName ||
    (target.ending ? target.receiver.slice(0, -target.ending.length) : target.receiver)
  return (
    <div className={styles.target}>
      <span className={styles.name}>
        <CategoryDot color={color} />
        <span className={target.projectName === '' ? styles.unnamed : undefined}>
          {shown}
          {target.subPositionName && (
            <span className={styles.subName}> · {target.subPositionName}</span>
          )}
        </span>
      </span>
      {target.receiver !== shown && <span className={styles.receiver}>{target.receiver}</span>}
      {target.newProject ? (
        <Badge tone="accent">{t('sapBookings.badges.new')}</Badge>
      ) : (
        target.newSubPosition && <Badge tone="accent">{t('sapBookings.badges.newSub')}</Badge>
      )}
      {target.activates && <Badge>{t('sapBookings.badges.activates')}</Badge>}
      {target.spelling && <span className={styles.note}>{spellingText(target.spelling)}</span>}
    </div>
  )
}

export function SapExistingRows({ rows }: { rows: SapExistingRow[] }) {
  const t = useT()
  const projects = useAppStore((s) => s.data.projects.projects)
  const categories = useCategoriesById()
  const colors = useProjectColors()
  const byId = new Map(projects.map((p) => [p.id, p]))
  return (
    <>
      {rows.map((row) => {
        const target = resolveTarget(byId, row.key)
        const project = target?.project
        return (
          <tr key={row.key} className={styles.existing}>
            <td>
              <div className={styles.target}>
                <span className={styles.name}>
                  <CategoryDot
                    color={project ? colors.get(project.id) : undefined}
                    category={project ? categories.get(project.categoryId) : undefined}
                  />
                  <span>
                    {project ? projectName(project) : row.key}
                    {target?.subPosition && (
                      <span className={styles.subName}> · {target.subPosition.name}</span>
                    )}
                  </span>
                </span>
                {project?.code && (
                  <span className={styles.receiver}>
                    {fullReceiver(project, target?.subPosition)}
                  </span>
                )}
                <span className={styles.note}>{t('sapBookings.existingRow')}</span>
              </div>
            </td>
            {row.perSegmentHc.map((hc, i) => (
              <td key={i} className={styles.num}>
                <HoursValue hc={hc} />
              </td>
            ))}
            <td className={`${styles.num} ${styles.sap}`}>
              <HoursValue hc={row.totalHc} />
            </td>
          </tr>
        )
      })}
    </>
  )
}
