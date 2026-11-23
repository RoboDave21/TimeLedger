/**
 * Last row of a long category group: how many rows are drawn and "Show all"
 * (see GROUP_ROW_LIMIT in logic/projectList.ts).
 */
import { useT } from '@renderer/i18n'
import { Button } from '@renderer/ui'
import styles from './ProjectList.module.css'

export interface MoreRowsRowProps {
  shown: number
  total: number
  onShowAll: () => void
}

export function MoreRowsRow({ shown, total, onShowAll }: MoreRowsRowProps) {
  const t = useT()
  return (
    <tr>
      <td colSpan={5} className={styles.moreCell}>
        <span className={styles.moreText}>{t('projects.moreRows', { shown, total })}</span>
        <Button variant="ghost" size="sm" onClick={onShowAll}>
          {t('projects.showAllRows', { total })}
        </Button>
      </td>
    </tr>
  )
}
