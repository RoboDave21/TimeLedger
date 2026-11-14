/**
 * Dialog to create a project or edit one (name, SAP code, category, colour:
 * "Like category" by default, or one of the palette colours). The
 * stored `pinned` flag is left as it is (the owner asked for fewer concepts).
 * Used by the timesheet ("Create project" in the picker) and the Projects screen.
 * Mount it only while open (`{open && <ProjectFormDialog ... />}`) so the
 * fields start fresh each time.
 */
import { useState, type FormEvent } from 'react'
import type { Project } from '@shared/types'
import { addProject, errorMessage, updateProject, useCategories } from '@renderer/data'
import { categoryDisplayName, useLanguage, useT } from '@renderer/i18n'
import { Button, Field, Modal, Select, TextInput } from '@renderer/ui'
import { ColourPicker } from '../ColourPicker/ColourPicker'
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
}

export function ProjectFormDialog({
  onClose,
  project,
  initialName = '',
  initialCategoryId,
  onSaved
}: ProjectFormDialogProps) {
  const categories = useCategories()
  const t = useT()
  const language = useLanguage()
  const [name, setName] = useState(project?.name ?? initialName)
  const [code, setCode] = useState(project?.code ?? '')
  const [categoryId, setCategoryId] = useState(
    project?.categoryId ?? initialCategoryId ?? categories[0]?.id ?? ''
  )
  /** Own colour; null = like the category. */
  const [color, setColor] = useState<string | null>(project?.color ?? null)
  const category = categories.find((c) => c.id === categoryId)
  const [nameError, setNameError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const formId = project ? `project-form-${project.id}` : 'project-form-new'

  const submit = (e: FormEvent): void => {
    e.preventDefault()
    if (!name.trim()) {
      setNameError(t('ui.projects.nameMissing'))
      return
    }
    try {
      let id: string
      if (project) {
        updateProject(project.id, { name, code, categoryId, color })
        id = project.id
      } else {
        id = addProject({ name, code, categoryId, color })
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
      size="sm"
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
        <Field label={t('ui.projects.name')} error={nameError}>
          <TextInput
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setNameError(null)
            }}
            data-autofocus=""
          />
        </Field>
        <Field label={t('ui.projects.code')} optional hint={t('ui.projects.codeHint')}>
          <TextInput value={code} onChange={(e) => setCode(e.target.value)} />
        </Field>
        <Field label={t('ui.projects.category')}>
          <Select
            value={categoryId}
            onChange={setCategoryId}
            options={categories.map((c) => ({
              value: c.id,
              label: categoryDisplayName(c, language)
            }))}
          />
        </Field>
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
        {error && <p className={styles.error}>{error}</p>}
      </form>
    </Modal>
  )
}
