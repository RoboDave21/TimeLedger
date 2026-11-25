/**
 * The Check screen ("Prüfen"): does TimeLedger agree with SAP? Two tabs:
 * the monthly SAP time statement compared day by day (sap/, its state in
 * state/importUi.ts), and flextime and vacation over the years next to SAP's
 * stored monthly balances (history/). Both only read what is recorded;
 * nothing changes until a fix is clicked. The tab comes from
 * `params.section` ('statement' / 'history') and Back / Forward.
 * Docs: docs/features/sap-statement-check.md,
 * docs/features/flextime-vacation-history.md.
 */
import { useEffect } from 'react'
import { useNav, useNavSnapshot } from '@renderer/app/navStore'
import { useT } from '@renderer/i18n'
import { Tabs } from '@renderer/ui'
import { HistoryFlow } from './history/HistoryFlow'
import { SapFlow } from './sap/SapFlow'
import { CHECK_TABS, isCheckTab, setCheckTab, useCheckUi } from './state/checkUi'
import styles from './ImportView.module.css'

export function CheckView() {
  const t = useT()
  const tab = useCheckUi((s) => s.tab)
  const params = useNav((s) => s.params)

  useNavSnapshot('check', () => ({ section: useCheckUi.getState().tab }))

  useEffect(() => {
    if (isCheckTab(params.section)) setCheckTab(params.section)
  }, [params])

  return (
    <div className={styles.view}>
      <Tabs
        idPrefix="check"
        aria-label={t('balanceHistory.tabs.label')}
        value={tab}
        onChange={setCheckTab}
        tabs={CHECK_TABS.map((id) => ({ id, label: t(`balanceHistory.tabs.${id}`) }))}
      />
      <div
        id={`check-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`check-tab-${tab}`}
        className={styles.panel}
      >
        {tab === 'statement' ? <SapFlow /> : <HistoryFlow />}
      </div>
    </div>
  )
}
