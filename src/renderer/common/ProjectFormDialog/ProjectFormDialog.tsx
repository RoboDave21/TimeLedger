/**
 * Dialog to create a project or edit one (name, SAP code, category, colour:
 * "Like category" by default, or one of the palette colours, and - for a
 * project whose receiver belongs to a kind with sub-positions ("AF...") or
 * that has sub-positions - its sub-positions; a new such project starts with
 * its kind's default sub-positions from Settings, following the receiver
 * typed until the rows are edited). When a project with hours on the
 * project itself gets its first sub-positions, the dialog asks where those
 * hours go before it saves (BareHoursChoice). A stored project with a
 * receiver shows its "Spellings in SAP" (AG / MAG, ../Spellings/) and, when
 * another project has the same number in the other spelling, "Same number as
 * MAG100123 · Merge…" (../ProjectMerge/MergeHint; the Projects screen opens
 * the merge dialog). The
 * stored `pinned` flag is left as it is (the owner asked for fewer concepts).
 * Used by the timesheet ("Create project" in the picker) and the Projects screen.
 * Mount it only while open (`{open && <ProjectFormDialog ... />}`) so the
 * fields start fresh each time.
 */
import { useMemo, useState, type FormEvent } from 'react'
import {
  allDefaultTemplates,
  hasSubPositions,
  kindForReceiver,
  subPositionsFromTemplates,
  targetKey
} from '@shared/projects'
import type { Project, SubPosition } from '@shared/types'
import {
  addProject,
  errorMessage,
  getData,
  isSubPositionReferenced,
  updateProjectMovingBareHours,
  useCategories,
  useProjectMonthHours,
  useSettings,
  useTargetUsage
} from '@renderer/data'
import { categoryDisplayName, subPositionKindName, useLanguage, useT } from '@renderer/i18n'
import { Button, Field, Modal, Select, TextInput } from '@renderer/ui'
import { ColourPicker } from '../ColourPicker/ColourPicker'
import { BareHoursChoice } from './BareHoursChoice'
import { useBareHours } from './useBareHours'
import { SubPositionEditor } from './SubPositionEditor'
import { MergeHint } from '../ProjectMerge/MergeHint'
import { SpellingsEditor } from '../Spellings/SpellingsEditor'
import { useSpellingsEdit } from '../Spellings/useSpellingsEdit'
import styles from './ProjectFormDialog.module.css'

export interface ProjectFormDialogProps {
  onClose: () => void
  /** Edit this project; omit to create a new one. */
  project?: Project
  /** Prefilled name for a new project (e.g. the text typed in the picker). */
  initialName?: string
  /** Prefilled category for a new project (default: the first category). */
  initialCategoryId?: string
  /** Called after saving with the project's id. */
  onSaved?: (projectId: string) => void
  /** Projects with the same number in the other spelling (AG / MAG); shown with "Merge…". */
  mergeWith?: readonly Project[]
  /** Opens the merge dialog (the caller closes this one). */
  onMerge?: (partner: Project) => void
}

export function ProjectFormDialog({
  onClose,
  project,
  initialName = '',
  initialCategoryId,
  onSaved,
  mergeWith,
  onMerge
}: ProjectFormDialogProps) {
  const categories = useCategories()
  const subSettings = useSettings().subPositions
  const usage = useTargetUsage()
  const t = useT()
  const language = useLanguage()
  const [name, setName] = useState(project?.name ?? initialName)
  const [code, setCode] = useState(project?.code ?? '')
  const [categoryId, setCategoryId] = useState(
    project?.categoryId ?? initialCategoryId ?? categories[0]?.id ?? ''
  )
  /** Own colour; null = like the category. */
  const [color, setColor] = useState<string | null>(project?.color ?? null)
  const [subs, setSubs] = useState<SubPosition[]>(project?.subPositions ?? [])
  // A new project's rows follow the kind of the receiver typed, until they are edited.
  const [subsKindId, setSubsKindId] = useState<string | undefined>(undefined)
  const [subsEdited, setSubsEdited] = useState(false)
  const kind = kindForReceiver(code, subSettings)
  const showSubs = hasSubPositions(project) || kind !== undefined
  const changeCode = (value: string): void => {
    setCode(value)
    const next = kindForReceiver(value, subSettings)
    if (project || subsEdited || next?.id === subsKindId) return
    setSubsKindId(next?.id)
    setSubs(subPositionsFromTemplates(next?.defaults ?? []))
  }
  // Stored sub-positions that hours or bookings refer to (they cannot be removed).
  const used = useMemo(() => {
    const ids = new Set<string>()
    if (!project) return ids
    for (const s of project.subPositions ?? []) {
      if (isSubPositionReferenced(getData(), project.id, s.id)) ids.add(s.id)
    }
    return ids
  }, [project])
  // Hours on the project itself, when this edit gives it its first sub-positions.
  const bare = useBareHours(project, showSubs, subs)
  // Spellings of the receiver in SAP (AG / MAG): only for a stored project with a receiver.
  const spellings = useSpellingsEdit(project)
  const monthHours = useProjectMonthHours()
  const showSpellings = project !== undefined && code.trim() !== ''
  const [spellingErrors, setSpellingErrors] = useState(false)
  const category = categories.find((c) => c.id === categoryId)
  const [nameError, setNameError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const formId = project ? `project-form-${project.id}` : 'project-form-new'

  const submit = (e: FormEvent): void => {
    e.preventDefault()
    // A name or a receiver: a project with only its number is named later.
    if (!name.trim() && !code.trim()) {
      setNameError(t('ui.projects.nameMissing'))
      return
    }
    if (showSpellings && spellings.missingCode) {
      setSpellingErrors(true)
      return
    }
    const moveTo = bare.moveTo()
    if (moveTo === 'missing') {
      setError(t('subPositions.bare.missing'))
      return
    }
    try {
      let id: string
      const subPositions = showSubs ? subs : undefined
      if (project) {
        const spellingList = showSpellings ? spellings.toSave(code) : undefined
        updateProjectMovingBareHours(
          project.id,
          {
            name,
            code,
            categoryId,
            color,
            subPositions,
            ...(spellingList ? { spellings: spellingList } : {})
          },
          moveTo
        )
        id = project.id
      } else {
        id = addProject({ name, code, categoryId, color, subPositions })
      }
      onClose()
      onSaved?.(id)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size={showSubs || (showSpellings && spellings.rows.length > 1) ? 'md' : 'sm'}
      title={project ? t('ui.projects.editTitle') : t('ui.projects.newTitle')}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" form={formId} variant="primary">
            {project ? t('common.save') : t('ui.projects.createButton')}
          </Button>
        </>
      }
    >
      <form id={formId} className={styles.form} onSubmit={submit} noValidate>
        <Field label={t('ui.projects.name')} hint={t('ui.projects.nameHint')} error={nameError}>
          <TextInput
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setNameError(null)
            }}
            data-autofocus=""
          />
        </Field>
        <div className={showSubs ? styles.pair : styles.single}>
          <Field
            label={t('ui.projects.code')}
            hint={showSubs ? t('subPositions.dialog.codeHint') : t('ui.projects.codeHint')}
          >
            <TextInput
              className="code"
              value={code}
              onChange={(e) => {
                changeCode(e.target.value)
                setNameError(null)
              }}
            />
          </Field>
          <Field label={t('ui.projects.category')}>
            <Select
              value={categoryId}
              onChange={setCategoryId}
              options={categories.map((c) => ({
                value: c.id,
                label: categoryDisplayName(c, language),
                dot: c.color
              }))}
            />
          </Field>
        </div>
        {project && onMerge && mergeWith && mergeWith.length > 0 && (
          <MergeHint partners={mergeWith} onMerge={onMerge} tabbable />
        )}
        {showSpellings && (
          <Field label={t('spellings.term')}>
            <SpellingsEditor
              edit={spellings}
              code={code.trim()}
              months={monthHours.get(project.id)}
              showErrors={spellingErrors}
            />
          </Field>
        )}
        <Field label={t('ui.projects.colour')}>
          <span className={styles.colour}>
            <ColourPicker
              value={color}
              onChange={setColor}
              label={t('ui.projects.colour')}
              inherit={{ colour: category?.color ?? null, name: t('ui.projects.likeCategory') }}
            />
            {color === null && (
              <span className={styles.colourText}>{t('ui.projects.likeCategory')}</span>
            )}
          </span>
        </Field>
        {showSubs && (
          <Field label={t('subPositions.dialog.title')}>
            <SubPositionEditor
              rows={subs}
              onChange={(rows) => {
                setSubs(rows)
                setSubsEdited(true)
              }}
              code={code}
              defaults={kind ? kind.defaults : allDefaultTemplates(subSettings)}
              kindName={kind && subPositionKindName(kind, language)}
              hoursOf={(id) =>
                project
                  ? (usage.get(targetKey({ projectId: project.id, subPositionId: id }))?.totalHc ??
                    0)
                  : 0
              }
              inUse={(id) => used.has(id)}
            />
          </Field>
        )}
        {bare.asks && bare.bare && (
          <BareHoursChoice
            bare={bare.bare}
            subs={subs}
            value={bare.choice}
            onChange={(v) => {
              bare.setChoice(v)
              setError(null)
            }}
            invalid={error !== null && bare.choice === ''}
          />
        )}
        {error && <p className={styles.error}>{error}</p>}
      </form>
    </Modal>
  )
}
