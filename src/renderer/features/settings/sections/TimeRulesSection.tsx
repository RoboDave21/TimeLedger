/**
 * Settings > Time rules: how the time system credits clock times (frame
 * time, breaks, break window), with a plain explanation, a worked example
 * that follows the values, and "Reset to defaults".
 */
import { RotateCcw } from 'lucide-react'
import { defaultSettings } from '@shared/defaults'
import { updateTimeRules, useToday } from '@renderer/data'
import { useT } from '@renderer/i18n'
import { Button, confirm } from '@renderer/ui'
import { SettingsGroup, SettingsSection } from '../parts/SettingsSection'
import { BreakFields } from './timeRules/BreakFields'
import { FrameField } from './timeRules/FrameField'
import { TimeRulesExample } from './timeRules/TimeRulesExample'
import { useTimeRulesEditor } from './timeRules/useTimeRulesEditor'
import styles from '../parts/settings.module.css'

export function TimeRulesSection() {
  const t = useT()
  const today = useToday()
  const editor = useTimeRulesEditor()
  const { rules, problem, apply } = editor
  const defaults = defaultSettings(today).timeRules

  const reset = async (): Promise<void> => {
    const ok = await confirm({
      title: t('settings.timeRules.resetTitle'),
      message: t('settings.timeRules.resetMessage'),
      confirmLabel: t('settings.timeRules.resetConfirm')
    })
    if (ok) updateTimeRules(defaults)
  }

  return (
    <SettingsSection
      title={t('settings.sections.timeRules')}
      intro={
        <>
          <p>{t('settings.timeRules.intro1')}</p>
          <p>{t('settings.timeRules.intro2')}</p>
          <p>{t('settings.timeRules.intro3')}</p>
        </>
      }
      actions={
        <Button size="sm" icon={RotateCcw} onClick={() => void reset()}>
          {t('settings.timeRules.reset')}
        </Button>
      }
    >
      <TimeRulesExample rules={rules} />
      <SettingsGroup title={t('settings.timeRules.frame')}>
        <div className={styles.pair}>
          <FrameField
            label={t('settings.timeRules.frameStart')}
            hint={t('settings.timeRules.frameStartHint')}
            value={rules.frameStart}
            fallback={defaults.frameStart ?? 0}
            invalid={problem === 'frameOrder'}
            onChange={(frameStart) => apply({ frameStart })}
          />
          <FrameField
            label={t('settings.timeRules.frameEnd')}
            hint={t('settings.timeRules.frameEndHint')}
            value={rules.frameEnd}
            fallback={defaults.frameEnd ?? 24 * 60}
            invalid={problem === 'frameOrder'}
            onChange={(frameEnd) => apply({ frameEnd })}
          />
        </div>
        {problem === 'frameOrder' && (
          <p className={styles.error} role="alert">
            {t('settings.timeRules.problems.frameOrder')}
          </p>
        )}
      </SettingsGroup>
      <SettingsGroup title={t('settings.timeRules.breaks')}>
        <BreakFields editor={editor} />
        {problem !== null && problem !== 'frameOrder' && (
          <p className={styles.error} role="alert">
            {t(`settings.timeRules.problems.${problem}`)}
          </p>
        )}
      </SettingsGroup>
    </SettingsSection>
  )
}
