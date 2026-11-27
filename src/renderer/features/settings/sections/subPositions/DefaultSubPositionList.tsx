/**
 * The entries of one list in Settings > Sub-positions: one row per
 * sub-position (name, number ending, how the full receiver looks, move up /
 * down, remove). Every field saves on Enter or leaving it (one undo step).
 * "Add sub-position" opens an empty row that is stored once both fields are
 * filled; under the stored row the question whether existing projects get it
 * too (AddToProjectsQuestion).
 */
import { Fragment, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react'
import { normalizeEnding } from '@shared/projects'
import type { SubPositionTemplate } from '@shared/types'
import {
  addDefaultSubPosition,
  moveDefaultSubPosition,
  removeDefaultSubPosition,
  updateDefaultSubPosition
} from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, CommitTextInput, IconButton, TextInput } from '@renderer/ui'
import { AddToProjectsQuestion } from './AddToProjectsQuestion'
import { ReceiverExample } from './ReceiverExample'
import styles from './SubPositions.module.css'

export interface DefaultSubPositionListProps {
  /** The list (kind) these entries belong to. */
  kindId: string
  defaults: SubPositionTemplate[]
  /** A project number for the example column ("AF123456"). */
  sampleCode: string
  /** The list's first receiver beginning ("AF"), for the question about existing projects. */
  prefix: string
}

export function DefaultSubPositionList({
  kindId,
  defaults,
  sampleCode,
  prefix
}: DefaultSubPositionListProps) {
  const t = useT()
  const [draft, setDraft] = useState<{ name: string; ending: string } | null>(null)
  /** The entry just added: existing projects may get it too. */
  const [asked, setAsked] = useState<string | null>(null)

  const endingFree = (text: string, ownId?: string): boolean => {
    const ending = normalizeEnding(text).toUpperCase()
    return (
      ending !== '' && !defaults.some((d) => d.id !== ownId && d.ending.toUpperCase() === ending)
    )
  }

  const tryAdd = (): void => {
    if (!draft || !draft.name.trim() || !endingFree(draft.ending)) return
    setAsked(addDefaultSubPosition(kindId, draft.name, draft.ending))
    setDraft(null)
  }
  // Leaving the empty row (focus outside it) stores it when both fields are filled.
  const onDraftBlur = (e: FocusEvent<HTMLDivElement>): void => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) tryAdd()
  }
  const onDraftKey = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === 'Enter') tryAdd()
    else if (e.key === 'Escape') setDraft(null)
  }

  return (
    <div className={styles.list}>
      {(defaults.length > 0 || draft) && (
        <div className={styles.head} aria-hidden>
          <span>{t('subPositions.settings.name')}</span>
          <span>{t('subPositions.settings.ending')}</span>
          <span>{t('subPositions.settings.example')}</span>
          <span />
        </div>
      )}
      {defaults.map((d, i) => (
        <Fragment key={d.id}>
          <div className={styles.row}>
            {/* Each field in its own cell: a "Not saved" note stays below it. */}
            <div>
              <CommitTextInput
                value={d.name}
                onCommit={(name) => updateDefaultSubPosition(kindId, d.id, { name })}
                allowEmpty={false}
                refusedReason={t('errors.subPositionNameMissing')}
                aria-label={t('subPositions.settings.name')}
              />
            </div>
            <div>
              <CommitTextInput
                className={styles.ending}
                value={d.ending}
                validate={(text) => endingFree(text, d.id)}
                onCommit={(ending) => updateDefaultSubPosition(kindId, d.id, { ending })}
                allowEmpty={false}
                refusedReason={t('subPositions.settings.endingRefused')}
                aria-label={t('subPositions.settings.endingOf', { name: d.name })}
                spellCheck={false}
              />
            </div>
            <ReceiverExample code={sampleCode} ending={d.ending} />
            <span className={styles.rowActions}>
              <IconButton
                size="sm"
                icon={ArrowUp}
                label={t('subPositions.settings.moveUp')}
                disabled={i === 0}
                onClick={() => moveDefaultSubPosition(kindId, d.id, -1)}
              />
              <IconButton
                size="sm"
                icon={ArrowDown}
                label={t('subPositions.settings.moveDown')}
                disabled={i === defaults.length - 1}
                onClick={() => moveDefaultSubPosition(kindId, d.id, 1)}
              />
              <IconButton
                size="sm"
                icon={X}
                label={t('subPositions.settings.remove', { name: d.name })}
                onClick={() => removeDefaultSubPosition(kindId, d.id)}
              />
            </span>
          </div>
          {asked === d.id && (
            <AddToProjectsQuestion
              kindId={kindId}
              entry={d}
              prefix={prefix}
              onDone={() => setAsked(null)}
            />
          )}
        </Fragment>
      ))}
      {draft && (
        <div className={styles.row} onBlur={onDraftBlur}>
          <TextInput
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            onKeyDown={onDraftKey}
            placeholder={t('subPositions.settings.namePlaceholder')}
            aria-label={t('subPositions.settings.name')}
            autoFocus
          />
          <TextInput
            className={styles.ending}
            value={draft.ending}
            onChange={(e) => setDraft({ ...draft, ending: e.target.value })}
            onKeyDown={onDraftKey}
            placeholder={t('subPositions.settings.endingPlaceholder')}
            aria-label={t('subPositions.settings.ending')}
            spellCheck={false}
          />
          <ReceiverExample code={sampleCode} ending={normalizeEnding(draft.ending)} />
          <span className={styles.rowActions}>
            <IconButton
              size="sm"
              icon={X}
              label={t('common.cancel')}
              onClick={() => setDraft(null)}
            />
          </span>
        </div>
      )}
      <div className={styles.addRow}>
        <Button size="sm" icon={Plus} onClick={() => setDraft({ name: '', ending: '' })}>
          {t('subPositions.settings.add')}
        </Button>
      </div>
    </div>
  )
}
