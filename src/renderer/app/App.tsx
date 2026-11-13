import { useEffect } from 'react'
import { formatHc } from '@shared/util'
import {
  countDays,
  initStore,
  useAppStore,
  useFlextimeBalance,
  useLoadStatus,
  useProjects,
  useSaveState
} from '@renderer/data'

/** Root component. Temporary smoke test of the data layer until the app shell is built. */
export function App() {
  const { status, errorMessage } = useLoadStatus()

  useEffect(() => {
    void initStore()
  }, [])

  if (status === 'loading')
    return <div style={{ padding: 24, fontFamily: 'system-ui' }}>Loading...</div>
  if (status === 'error') {
    return (
      <div style={{ padding: 24, fontFamily: 'system-ui' }}>
        Could not load the data: {errorMessage}
      </div>
    )
  }
  return <DataSummary />
}

function DataSummary() {
  const projects = useProjects()
  const dayCount = useAppStore((s) => countDays(s.data.days))
  const balance = useFlextimeBalance()
  const saveState = useSaveState()
  const dataDir = useAppStore((s) => s.systemInfo?.dataDir)
  return (
    <div style={{ padding: 24, fontFamily: 'system-ui', lineHeight: 1.6 }}>
      <h1 style={{ marginTop: 0 }}>TimeLedger</h1>
      <div>Projects: {projects.length}</div>
      <div>Days with data: {dayCount}</div>
      <div>Flextime balance: {formatHc(balance)} h</div>
      <div>Save state: {saveState}</div>
      <div>Data folder: {dataDir}</div>
    </div>
  )
}
