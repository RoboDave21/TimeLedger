import { HoursValue } from '@renderer/common'
import { useT } from '@renderer/i18n'
import { StatusChip } from './StatusChip'
import { useStatusFigures } from './useStatusFigures'
import styles from './TopBar.module.css'

/** Flextime and Vacation - always visible on the right of the top bar. Vacation is in hours only. */
export function StatusChips() {
  const f = useStatusFigures()
  const t = useT()

  return (
    <div className={styles.chips}>
      <StatusChip
        label={t('shell.flextime')}
        tone={f.flextimeHc > 0 ? 'success' : f.flextimeHc < 0 ? 'danger' : 'neutral'}
        value={<HoursValue hc={f.flextimeHc} showPlus unit dimZero={false} />}
        tooltip={t('shell.flextimeTip')}
      />
      <StatusChip
        label={t('shell.vacation')}
        tone="vacation"
        value={<HoursValue hc={f.vacationRemainingHc} unit dimZero={false} />}
        tooltip={t('shell.vacationTip')}
      />
    </div>
  )
}
