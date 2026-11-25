/**
 * Drop area for files around an entry card: while a file is dragged over the
 * window the card shows a calm highlighted state with "Drop file here"
 * (stronger when the file is right over it). A dropped file of another type,
 * or too many files, gets a quiet line below the card and nothing happens;
 * fitting files go to `onFiles`. Rules as plain data: @shared/util fileDrop.
 * A place may add a way on to the "too many" line (`tooManyExtra`, given the
 * refused files), e.g. Check pointing to the import of many statements.
 */
import { useEffect, useState, type DragEvent, type ReactNode } from 'react'
import { FileDown, Info } from 'lucide-react'
import { dropProblem, isFileDrag, MAX_DROPPED_FILES, type DropProblem } from '@shared/util'
import { useT } from '@renderer/i18n'
import { cx } from '../internal/cx'
import { useFileDragActive } from './fileDragState'
import styles from './FileDrop.module.css'

export interface FileDropZoneProps {
  /** File name endings it takes: lower-case, without the dot ("txt"). */
  extensions: readonly string[]
  /** Several files at once. */
  multiple?: boolean
  /** Most files one drop may hold when `multiple` (default: the shared limit of 20). */
  max?: number
  /** Added after the "too many files" line, with the refused files (a hint and a button). */
  tooManyExtra?: (files: File[]) => ReactNode
  /** While busy (reading a file) the area takes nothing. */
  disabled?: boolean
  onFiles: (files: File[]) => void
  className?: string
  children: ReactNode
}

export function FileDropZone({
  extensions,
  multiple = false,
  max,
  tooManyExtra,
  disabled = false,
  onFiles,
  className,
  children
}: FileDropZoneProps) {
  const t = useT()
  const dragging = useFileDragActive()
  const active = dragging && !disabled
  const [over, setOver] = useState(false)
  const [problem, setProblem] = useState<DropProblem | null>(null)
  const [refused, setRefused] = useState<File[]>([])

  // A new drag hides the last message; a drag that ended leaves no highlight.
  useEffect(() => {
    if (active) setProblem(null)
    else setOver(false)
  }, [active])

  const takes = (event: DragEvent): boolean => !disabled && isFileDrag(event.dataTransfer.types)

  const onDragOver = (event: DragEvent): void => {
    if (!takes(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    setOver(true)
  }

  const onDragLeave = (event: DragEvent): void => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false)
  }

  const onDrop = (event: DragEvent): void => {
    if (!takes(event)) return
    event.preventDefault()
    setOver(false)
    const files = [...event.dataTransfer.files]
    const found = dropProblem(
      { extensions, multiple, max },
      files.map((f) => f.name)
    )
    setProblem(found)
    setRefused(found ? files : [])
    if (!found) onFiles(files)
  }

  const types = extensions.map((e) => `.${e}`).join(', ')
  return (
    <div className={className}>
      <div
        className={styles.target}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        {children}
        {active && (
          <div className={cx(styles.overlay, over && styles.over)} aria-hidden>
            <FileDown className={styles.icon} />
            <span>{multiple ? t('ui.fileDrop.dropFiles') : t('ui.fileDrop.dropFile')}</span>
            <span className={styles.types}>{types}</span>
          </div>
        )}
      </div>
      {problem && (
        <p className={styles.problem} role="status">
          <Info className={styles.problemIcon} aria-hidden />
          <span className={styles.problemText}>
            {problem === 'wrongType'
              ? t('ui.fileDrop.wrongType', { types })
              : multiple
                ? t('ui.fileDrop.tooManyMax', { count: max ?? MAX_DROPPED_FILES })
                : t('ui.fileDrop.tooMany')}
            {problem === 'tooMany' && tooManyExtra && <> {tooManyExtra(refused)}</>}
          </span>
        </p>
      )}
    </div>
  )
}
