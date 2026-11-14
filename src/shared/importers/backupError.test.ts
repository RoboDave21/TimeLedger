import { describe, expect, it } from 'vitest'
import { backupErrorCode, backupErrorMessage } from './backupError'

describe('backup error codes', () => {
  it('round-trip, also inside an Electron error text', () => {
    expect(backupErrorCode(backupErrorMessage('notABackup'))).toBe('notABackup')
    const wrapped = `Error invoking remote method 'timeledger:importBackupFile': Error: ${backupErrorMessage('newerVersion')}`
    expect(backupErrorCode(wrapped)).toBe('newerVersion')
  })

  it('returns null for other errors', () => {
    expect(backupErrorCode('Unexpected token d in JSON')).toBeNull()
  })
})
