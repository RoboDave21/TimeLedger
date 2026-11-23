/**
 * Summary of the project list preview: recognised lines per file, the new
 * projects (with their categories), the projects already there (and the ones
 * found only with or without an "M"), and the lines read despite small typos.
 */
import { useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { ListKind, ProjectListPlan } from '@shared/importers'
import { useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import { SummaryRow } from '../excel/SummaryRow'
import { ProjectListNew } from './ProjectListNew'
import excel from '../excel/Excel.module.css'
import styles from './ProjectList.module.css'

/** Long lists open with this many lines and "... and n more". */
const LIST_MAX = 100

interface Props {
  plan: ProjectListPlan
  categoryByKind: Record<ListKind, string>
  fileLabel: (file: string) => string
}

export function ProjectListSummary({ plan, categoryByKind, fileLabel }: Props) {
  const t = useT()
  const viaM = plan.existing.filter((e) => e.viaM)
  const existing = plan.existing.length
  const tidied = plan.tidied.length
  const lineLabel = (file: string, line: number) =>
    plan.files.length > 1 ? `${fileLabel(file)}: ${line}` : String(line)

  return (
    <dl className={excel.summary}>
      <SummaryRow
        label={t('projectList.rows.files')}
        detail={plan.files
          .map((f) => t('projectList.perFile', { file: fileLabel(f.file), count: f.recognised }))
          .join(' · ')}
      >
        {plan.recognised === 1
          ? t('projectList.recognisedOne')
          : t('projectList.recognised', { count: plan.recognised })}
      </SummaryRow>
      <ProjectListNew plan={plan} categoryByKind={categoryByKind} />
      {existing > 0 && (
        <SummaryRow
          label={t('projectList.rows.existing')}
          detail={
            viaM.length > 0 &&
            (viaM.length === 1
              ? t('projectList.viaMOne')
              : t('projectList.viaM', { count: viaM.length }))
          }
          extra={
            viaM.length > 0 && (
              <Toggle show={t('projectList.showMatches')} hide={t('projectList.hideMatches')}>
                <ul className={styles.matchList}>
                  {viaM.slice(0, LIST_MAX).map((e) => (
                    <li key={e.projectId} className={styles.match}>
                      <code className={styles.code}>{e.item.code}</code>
                      <span className={styles.muted}>{t('projectList.fromListIs')}</span>
                      <code className={styles.code}>{e.projectCode}</code>
                      <span>{e.projectName}</span>
                    </li>
                  ))}
                </ul>
                <More count={viaM.length - LIST_MAX} />
              </Toggle>
            )
          }
        >
          {existing === 1
            ? t('projectList.existingValueOne')
            : t('projectList.existingValue', { count: existing })}
        </SummaryRow>
      )}
      {tidied > 0 && (
        <SummaryRow
          label={t('projectList.rows.tidied')}
          extra={
            <Toggle show={t('projectList.showLines')} hide={t('projectList.hideLines')}>
              <ul className={styles.lineList}>
                {plan.tidied.slice(0, LIST_MAX).map((item) => (
                  <li key={`${item.file}|${item.line}`} className={styles.lineItem}>
                    <span className={styles.lineNo}>{lineLabel(item.file, item.line)}</span>
                    <code className={styles.code}>{item.text}</code>
                  </li>
                ))}
              </ul>
              <More count={tidied - LIST_MAX} />
            </Toggle>
          }
        >
          {tidied === 1
            ? t('projectList.tidiedValueOne')
            : t('projectList.tidiedValue', { count: tidied })}
        </SummaryRow>
      )}
    </dl>
  )
}

function Toggle({ show, hide, children }: { show: string; hide: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={excel.disclosure}>
      <Button
        variant="ghost"
        size="sm"
        icon={open ? ChevronDown : ChevronRight}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? hide : show}
      </Button>
      {open && children}
    </div>
  )
}

function More({ count }: { count: number }) {
  const t = useT()
  if (count <= 0) return null
  return <p className={styles.muted}>{t('projectList.andMore', { count })}</p>
}
