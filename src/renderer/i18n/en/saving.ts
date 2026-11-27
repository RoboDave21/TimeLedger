/**
 * English texts of saving safely: closing with unsaved changes, files changed
 * outside TimeLedger (OneDrive), the data folder that cannot be used, and the
 * actions refused while saving fails.
 */
export const saving = {
  refused: {
    move: 'Saving failed, so the data folder was not moved - the new folder would miss your latest changes. Fix saving first (Retry, bottom left), or keep the changes with "Export everything to a file...".',
    backup:
      'Saving failed, so no backup of the data folder was made - it would miss your latest changes. Fix saving first (Retry, bottom left), or keep the changes with "Export everything to a file...".'
  },
  close: {
    savingTitle: 'Still saving...',
    savingText:
      'TimeLedger is still writing your changes. The window closes as soon as that is done.',
    failedTitle: 'Your latest changes are not saved',
    failedText:
      'TimeLedger could not save. If you close now, the changes since the last save are lost.',
    reason: 'Reason: {reason}',
    retry: 'Retry',
    keepMine: 'Save my version',
    rescue: 'Save a rescue copy...',
    rescued:
      'Rescue copy saved: {path}. Bring it back later with Settings › Data › "Import from a backup file...".',
    closeAnyway: 'Close anyway',
    keepWorking: 'Keep working',
    rescueFileName: 'TimeLedger-rescue-copy-{date}.json'
  },
  conflict: {
    title: 'Changed outside TimeLedger',
    text: '{files} changed on disk after TimeLedger read them - probably TimeLedger on your other PC, synced by OneDrive. TimeLedger did not overwrite them and saves nothing until you decide.',
    copies: 'Your version is kept next to them: {copies}.',
    reload: 'Reload from disk',
    reloadHint:
      'Shows what is on disk now. Your changes here since then are dropped (the copy next to the files keeps them).',
    keepMine: 'Keep my version',
    keepMineHint:
      'Writes your version over the files on disk; what changed there is then gone (the backup made at today’s start still has it).',
    later: 'Decide later',
    reloadFailed: 'Reloading failed: {error}'
  },
  indicator: {
    conflict: 'Changed elsewhere',
    conflictTip: 'Files changed outside TimeLedger - click to decide'
  },
  errors: {
    pointerDamaged:
      'The file that says where your data folder is cannot be read: {path}. TimeLedger did not start with an empty folder. Choose your data folder again.',
    folderMissing:
      'Your data folder is not there: {path}. Is the drive connected, or has OneDrive not finished syncing? Then try again - or choose another folder.',
    folderGone:
      'Your data folder is no longer there: {path}. Is the drive still connected? TimeLedger does not create it again; your changes stay unsaved until it is back.',
    conflict: 'Files changed outside TimeLedger: {files}.',
    targetNewer:
      'This folder holds data of a newer TimeLedger version. Update TimeLedger first. Nothing was changed.',
    targetInvalid:
      'This folder holds TimeLedger data, but {file} contains a value TimeLedger never writes, at: {place}. Nothing was changed.',
    targetUnreadable:
      'This folder holds TimeLedger data, but {file} cannot be read. Nothing was changed.',
    targetPartial:
      'This folder holds some TimeLedger files but not a complete data folder (meta.json is missing). Nothing was changed. Choose an empty folder or a complete TimeLedger data folder.',
    targetForeign:
      'This folder already holds other files. Choose an empty folder (you can create one in the dialog) or a folder with TimeLedger data. Nothing was changed.'
  },
  loadError: {
    chooseFolder: 'Choose another folder...'
  },
  loaded: {
    title: 'Some data files hold values TimeLedger never writes',
    text: 'Your data was opened anyway, as before. Where: {places}. A backup of the data folder is made before the next save (in its "backups" folder). If numbers look wrong, compare with an earlier backup.'
  }
}
