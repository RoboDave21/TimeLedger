/**
 * Manual corrections of a balance (flextime or vacation): date, hours with a
 * sign, note; edited in place, newest first. "Add correction" adds a row for
 * today with 0 hours, ready to be filled in. A link from Check > Flextime and
 * vacation (`params.date` with this section) marks the corrections of that
 * date and scrolls them into view.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import {
  addAdjustment,
  removeAdjustment,
  updateAdjustment,
  useAppStore,
  useToday,
  type AdjustmentKind
} from '@renderer/data'
import { useNav } from '@renderer/app/navStore'
import { useT } from '@renderer/i18n'
import { Button, CommitTextInput, cx, DateInput, HoursInput, IconButton } from '@renderer/ui'
import lists from './lists.module.css'

/** Largest correction: 999 hours. */
const MAX_CORRECTION_HC = 99900

export function AdjustmentList({ kind }: { kind: AdjustmentKind }) {
  const t = useT()
  const today = useToday()
  const list = useAppStore((s) => s.data.adjustments[kind])
  const [addedId, setAddedId] = useState<string | null>(null)
  const params = useNav((s) => s.params)
  const marked = params.section === kind ? params.date : undefined
  const markedRef = useRef<HTMLLIElement | null>(null)
  useEffect(() => {
    markedRef.current?.scrollIntoView({ block: 'center' })
  }, [params])
  const sorted = useMemo(
    () => [...list].sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1)),
    [list]
  )

  return (
    <>
      <ul className={lists.list}>
        {sorted.length > 0 && (
          <li className={`${lists.listHead} ${lists.adjustmentGrid}`} aria-hidden>
            <span>{t('settings.adjustments.date')}</span>
            <span className={lists.numHead}>{t('settings.adjustments.hours')}</span>
            <span>{t('settings.adjustments.note')}</span>
            <span />
          </li>
        )}
        {sorted.length === 0 && (
          <li className={lists.listEmpty}>{t('settings.adjustments.empty')}</li>
        )}
        {sorted.map((a) => (
          <li
            key={a.id}
            ref={a.date === marked ? markedRef : undefined}
            className={cx(lists.listRow, lists.adjustmentGrid, a.date === marked && lists.marked)}
          >
            <DateInput
              size="sm"
              value={a.date}
              aria-label={t('settings.adjustments.dateOf')}
              onChange={(date) => date && updateAdjustment(kind, a.id, { date })}
            />
            <HoursInput
              explainRefusal
              size="sm"
              value={a.hc}
              allowNegative
              allowEmpty={false}
              maxHc={MAX_CORRECTION_HC}
              aria-label={t('settings.adjustments.hoursOf')}
              autoFocus={a.id === addedId}
              onCommit={(hc) => hc !== null && updateAdjustment(kind, a.id, { hc })}
            />
            <CommitTextInput
              size="sm"
              value={a.note}
              placeholder={t('settings.adjustments.notePlaceholder')}
              aria-label={t('settings.adjustments.noteOf')}
              onCommit={(note) => updateAdjustment(kind, a.id, { note })}
            />
            <IconButton
              size="sm"
              icon={Trash2}
              label={t('settings.adjustments.remove')}
              onClick={() => removeAdjustment(kind, a.id)}
            />
          </li>
        ))}
      </ul>
      <div>
        <Button
          size="sm"
          icon={Plus}
          onClick={() => setAddedId(addAdjustment(kind, { date: today, hc: 0, note: '' }))}
        >
          {t('settings.adjustments.add')}
        </Button>
      </div>
    </>
  )
}
