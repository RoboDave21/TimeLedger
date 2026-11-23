# Updates

How an installed TimeLedger gets new versions. It works the same way as the
Drafting Tool's updates. Code: `src/main/updates/` (main process),
`src/shared/updates/` (pure rules), `src/renderer/data/updates.ts`, Settings >
Updates. How a release is made: `docs/RELEASING.md`. Decisions:
`docs/history/updates.md`.

## In plain language

- At every start (unless switched off) TimeLedger looks quietly for a newer version.
  You keep working while it downloads.
- When the download is complete, a question comes up: **"Version x is ready. Install
  and restart?"** (a new program) or **"Version x is ready. Restart to use it."**
  (only new screen files). Your changes are saved first, exactly like when you close
  the app. If saving fails, nothing restarts and a message says so.
- **Later** is always fine: a new program installs by itself the next time you close
  TimeLedger; new screen files are used at the next start. Until then Settings shows
  a small dot, and Settings > Updates has the button.
- An update **never touches your data folder**. Its files live next to the program's
  own settings (`<userData>`), never in the data folder and never in a backup.
- A copy built on this PC (`npm run dev`, `npm run dist`, the desktop test shortcut)
  never looks for updates: Settings > Updates says "Updates are not set up in this copy".

## Two layers

| Layer | What it is | Size | When it comes |
| ----- | ---------- | ---- | ------------- |
| The program (installer) | Electron, the main process, the preload, the packages | about 100 MB | only in releases that change the program; those releases are marked "latest" on GitHub |
| The screen files (small update) | the built UI (`out/renderer`) as a zip with `screen.json` (version, size, SHA-512, the program version it needs) | under 1 MB | in every release |

Both come from the **private** GitHub repository `RoboDave21/timeledger-releases`,
read with a read-only key. Only the GitHub Actions release build writes that key into
the program (`out/update-key.json` inside `app.asar`); it is never in Git and never
logged. Without the key nothing is checked.

- **The program** goes through `electron-updater` (`updates/installer.ts`): it looks
  only at the release marked "latest", downloads quietly
  (`disableDifferentialDownload`, the partial download fails on private releases),
  installs quietly on "Install and restart" or by itself at the next close.
- **The screen files** (`updates/screenCheck.ts`): the newest release that has a
  package newer than the files in use, built for **exactly** this program version
  and not known as broken. Downloaded, checked (size, SHA-512, every file's CRC-32, only
  plain file names, `index.html` present), unpacked into
  `<userData>/screen/<version>/` (first into `<version>.partial`, so a half-written
  package never counts).

## Which screen files start

`updates/screenStore.ts` + `updates/screenLoader.ts`, at every start:

1. The packages on disk, newest first, that are built for this program version and
   newer than the files inside it; the copy inside the program always last.
2. Each one is tried in turn. A package whose page does not load, stops, has an
   uncaught error or does not **report ready within 20 s** is written into
   `<userData>/screen/state.json` (`bad`) and never used again; the next one loads.
   "Ready" means the app finished its start (data loaded or the load error shown):
   `App.tsx` calls `reportScreenReady()`.
3. A start that never reported ready (the app crashed or was ended while trying, kept
   as `trying` in `state.json`) counts as broken at the next start.
4. Once a package reported ready, it and the one before it stay; older ones are deleted.

The copy inside the program is the last fallback and stays, whatever it does. In a
copy without updates (no key, no test feed) only the copy inside the program runs.
`npm run dev` (dev server) always loads the dev server.

## Settings > Updates

The version running ("TimeLedger 0.2.0", and "Screen files 0.2.1 (a small update)"
when a package runs), the state in plain words (Up to date / Checking… / Downloading
version x… / Version x is ready / Could not check for updates / Not checked yet /
Updates are not set up in this copy) with "Last checked today at 14:05", **Check now**,
one button for a ready update (**Restart** or **Install and restart**, disabled until
something is ready, with a one-line reason below), and **Check for updates
automatically at start** (on by default; stored in `<userData>/app-settings.json`,
the program's own settings, not the user's data). A dot on Settings in the sidebar and
on "Updates" while an update waits. In the browser preview the same rows are greyed
with "Only in the desktop app". Words: `@shared/updates` `summarizeUpdates`,
`features/settings/logic/updateText.ts`.

## Files in `<userData>`

| File | Purpose |
| ---- | ------- |
| `app-settings.json` | `{ autoCheck, lastCheck }` |
| `update.log` | every update step; anything key-like is cut out; started over above 200 KB |
| `screen/<version>/` | an unpacked screen package (+ its `screen.json`) |
| `screen/state.json` | `{ bad: [...], trying }` |

## Testing without publishing (local test feed)

Only in an unpacked build: `TL_UPDATE_API=http://127.0.0.1:<port>` replaces
api.github.com (`updates/updateConfig.ts`); the key is never sent there. A small Node
server answers `/repos/RoboDave21/timeledger-releases/releases` with one release per
folder (each holding the output of `node scripts/release/packScreen.mts out/renderer
<folder> <version> <program version>`) and serves each asset by a redirect, as GitHub
does. Always together with the sandbox switch (`docs/features/data-storage.md`):

```
$env:TIMELEDGER_SANDBOX = "$env:TEMP\tl-update-test"; $env:TL_UPDATE_API = "http://127.0.0.1:47811"; npx electron .
```

Broken packages worth trying: a changed SHA-512 in `screen.json` (refused, "Could not
check"), an `index.html` that never reports ready (falls back after 20 s), a script
that throws at once (falls back at once), a `needsApp` of another version (ignored).
The installer layer cannot be tried this way (it needs an installed program and a real
release).
