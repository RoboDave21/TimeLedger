/**
 * The "Sub-positions" block of the project dialog: one row per sub-position
 * (name, number ending, its hours or "only here" when it is not one of the
 * default sub-positions, remove). A sub-position that hours or bookings refer
 * to cannot be removed (the X is off, a tooltip says why). Changes are kept in
 * the dialog until Save.
 */
import { useRef } from 'react'
import { Plus, X } from 'lucide-react'
import { normalizeEnding } from '@shared/projects'
import type { Hc, SubPosition, SubPositionTemplate } from '@shared/types'
import { newId } from '@shared/util'
import { useFormat, useT } from '@renderer/i18n'
import { Button, IconButton, TextInput, Tooltip } from '@renderer/ui'
import styles from './ProjectFormDialog.module.css'

export interface SubPositionEditorProps {
  rows: SubPosition[]
  onChange: (rows: SubPosition[]) => void
  /** The receiver typed above (for the example). */
  code: string
  /** The kind's default sub-positions from Settings ("only here" = an ending not among them). */
  defaults: readonly SubPositionTemplate[]
  /** Name of the project's kind ("AF projects"); undefined when the receiver fits no kind. */
  kindName?: string
  /** Hours of each stored sub-position (by id). */
  hoursOf: (id: string) => Hc
  /** True when hours or bookings refer to the stored sub-position. */
  inUse: (id: string) => boolean
}

export function SubPositionEditor(p: SubPositionEditorProps) {
  const t = useT()
  const fmt = useFormat()
  const listRef = useRef<HTMLDivElement>(null)
  const set = (id: string, patch: Partial<SubPosition>): void =>
    p.onChange(p.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)))

  const add = (): void => {
    p.onChange([...p.rows, { id: newId('sub'), name: '', ending: '' }])
    // Put the cursor into the new row's name once it is rendered.
    requestAnimationFrame(() =>
      listRef.current?.querySelector<HTMLInputElement>('[data-row]:last-of-type input')?.focus()
    )
  }

  const isDefault = (ending: string): boolean => {
    const e = normalizeEnding(ending).toUpperCase()
    return p.defaults.some((d) => d.ending.toUpperCase() === e)
  }
  const first = p.rows.find((r) => r.ending.trim())
  const example = `${p.code.trim() || 'AF123456'}${first ? normalizeEnding(first.ending) : '.3.00.07'}`

  return (
    <div className={styles.subs} ref={listRef}>
      {p.rows.map((r) => {
        const hc = p.hoursOf(r.id)
        const used = p.inUse(r.id)
        const info =
          hc > 0
            ? fmt.hours(hc, { unit: true })
            : r.ending.trim() && !isDefault(r.ending)
              ? t('subPositions.dialog.onlyHere')
              : ''
        return (
          <div key={r.id} className={styles.subRow} data-row="">
            <TextInput
              value={r.name}
              onChange={(e) => set(r.id, { name: e.target.value })}
              aria-label={t('subPositions.settings.name')}
              placeholder={t('subPositions.settings.namePlaceholder')}
            />
            <TextInput
              className={styles.ending}
              value={r.ending}
              onChange={(e) => set(r.id, { ending: e.target.value })}
              aria-label={t('subPositions.settings.endingOf', { name: r.name })}
              placeholder={t('subPositions.settings.endingPlaceholder')}
              spellCheck={false}
            />
            <span
              className={styles.subInfo}
              title={
                hc === 0 && info
                  ? p.kindName
                    ? t('subPositions.dialog.onlyHereTip', { kind: p.kindName })
                    : t('subPositions.dialog.onlyHereTipAny')
                  : undefined
              }
            >
              {info}
            </span>
            {used ? (
              <Tooltip content={t('subPositions.dialog.inUse')}>
                <span className={styles.subLocked}>
                  <X size={14} aria-hidden />
                </span>
              </Tooltip>
            ) : (
              <IconButton
                size="sm"
                icon={X}
                label={t('subPositions.dialog.remove', { name: r.name })}
                onClick={() => p.onChange(p.rows.filter((x) => x.id !== r.id))}
              />
            )}
          </div>
        )
      })}
      <div>
        <Button size="sm" icon={Plus} onClick={add}>
          {t('subPositions.dialog.add')}
        </Button>
      </div>
      <p className={styles.subHint}>{t('subPositions.dialog.hint', { example })}</p>
    </div>
  )
}
