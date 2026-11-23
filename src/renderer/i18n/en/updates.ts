/** English texts of updates: Settings > Updates and the "ready" question. */
export const updates = {
  intro:
    'TimeLedger looks for a new version by itself and installs it only when you say so. An update never touches your data.',
  version: 'Version',
  programVersion: 'TimeLedger {version}',
  screenVersion: 'Screen files {version} (a small update)',
  status: 'Status',
  states: {
    notSetUp: 'Updates are not set up in this copy',
    ready: 'Version {version} is ready',
    downloading: 'Downloading version {version}…',
    checking: 'Checking…',
    error: 'Could not check for updates',
    upToDate: 'Up to date',
    notChecked: 'Not checked yet'
  },
  lastChecked: {
    never: 'Not checked yet',
    today: 'Last checked today at {time}',
    yesterday: 'Last checked yesterday at {time}',
    date: 'Last checked on {date} at {time}'
  },
  notSetUpHint:
    'Only a copy installed from a release looks for updates. This copy was built on this PC.',
  errorHint: 'No connection, or a download arrived incomplete. It tries again at the next start.',
  checkNow: 'Check now',
  restart: 'Restart',
  installRestart: 'Install and restart',
  later: 'Later',
  nothingReady: 'Nothing to install yet: this button works once a new version is ready.',
  busy: 'A check or download is under way.',
  auto: 'Check for updates automatically at start',
  autoHint: 'Off: only Check now looks.',
  previewVersion: 'Browser preview',
  previewOnly: 'Only in the desktop app: the browser preview has no updates.',
  prompt: {
    title: 'Version {version} is ready',
    install:
      'Install it and restart TimeLedger now? Your changes are saved first. Later: it installs by itself the next time you close TimeLedger.',
    restart:
      'Restart TimeLedger to use it? Your changes are saved first. Later: it is used the next time you start TimeLedger.'
  },
  saveFailed:
    'Not restarted: your latest changes could not be saved. Check the data folder, then try again.'
}
