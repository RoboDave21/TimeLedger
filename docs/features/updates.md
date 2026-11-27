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
- **Every release on GitHub holds the full installer**, so installing from GitHub always
  gives the newest version. An installed copy still downloads only what it needs: the
  small screen package when the program part is unchanged, the installer otherwise.
- A copy built on this PC (`npm run dev`, `npm run dist`, the desktop test shortcut)
  never looks for updates: Settings > Updates says "Updates are not set up in this copy".

## Two layers

| Layer | What it is | Size | When it comes |
| ----- | ---------- | ---- | ------------- |
| The program (installer) | Electron, the main process, the preload, the packages | about 100 MB | in every release (marked "latest"); downloaded only when its program part differs from the installed one |
| The screen files (small update) | the built UI (`out/renderer`) as a zip with `screen.json` (version, size, SHA-512, the program it needs: fingerprint and version) | under 1 MB | in every release |

Both come from the **private** GitHub repository `RoboDave21/timeledger-releases`,
read with a read-only key. Only the GitHub Actions release build writes that key into
the program (`out/update-key.json` inside `app.asar`); it is never in Git and never
logged. Without the key nothing is checked.

- **The program fingerprint.** The release build writes the fingerprint of the program
  part (main, preload, runtime packages, Electron, packaging config, icons;
  `docs/RELEASING.md`) into the program (`out/installer-hash.txt`) and as
  `installer-hash.txt` into every release. A copy without it (every local build, copies
  before 0.4) counts as "unknown" and behaves as before 0.4.
- **The program** (`updates/installer.ts`, `updates/installerCheck.ts`): first reads
  `installer-hash.txt` of the release marked "latest". The same as its own = no
  installer download, this layer says "up to date". Different, missing, unreadable, no
  connection, or the own fingerprint unknown = `electron-updater` as before: it looks
  only at the release marked "latest", downloads quietly when its version is newer
  (`disableDifferentialDownload`, the partial download fails on private releases),
  installs quietly on "Install and restart" or by itself at the next close.
- **The screen files** (`updates/screenCheck.ts`): the newest release that has a
  package newer than the files in use, built for this program part and not known as
  broken. "Built for this program part" (`@shared/updates` `fitsProgram`): the package's
  `needsHash` equals the program's own fingerprint (the version does not matter); when
  either side has none (a package or a copy from before 0.4), its `needsApp` must be
  exactly this program version. Downloaded, checked (size, SHA-512, every file's CRC-32, only
  plain file names, `index.html` present; limits below), unpacked into
  `<userData>/screen/<version>/` (first into `<version>.partial`, so a half-written
  package never counts).

## Downloads and packages: the limits

- **The downloader** (`updates/netFetch.ts`, rules in `updates/fetchRules.ts`): only
  `https:` addresses (plain `http:` only to the local test feed). A redirect is resolved
  against the address that sent it (a company proxy or a hotel login page may answer
  "/login") and checked again; nothing it does can throw in the main process, a refused
  or broken redirect just ends that check ("Could not check"). The read-only key goes
  only to `https://api.github.com`, never to GitHub's file storage, a proxy's page or
  the test feed. At most 32 MB per answer (announced size and counted bytes); at most 5
  redirects; 60 s without data ends it.
- **The screen package** (`@shared/updates` `MAX_SCREEN_PACKAGE_BYTES`,
  `updates/zip.ts`): a `screen.json` that declares more than 32 MB is refused. Unpacking
  checks every offset before reading it, inflates each file only up to the size the zip
  declares (a "zip bomb" stops there), at most 64 MB per file and 128 MB in all, and
  refuses names that are not plain relative paths: no `..`, no drive letter, no
  backslash, no Windows device name as a folder or file name (`CON`, `PRN`, `AUX`,
  `NUL`, `COM1`-`COM9`, `LPT1`-`LPT9`, also with an extension like `NUL.js`), no name
  ending in a dot.
- **The page of a package** runs under the same Content Security Policy as the copy
  inside the program, sent by the main process as a header, even if its `index.html`
  had no meta tag (`docs/features/app-shell.md`, "Security"). Its calls to the main
  process are answered only while it is the screen files being shown.

## Which screen files start

`updates/screenStore.ts` + `updates/screenLoader.ts`, at every start:

1. The packages on disk, newest first, that are built for this program part (as above)
   and newer than the files inside it; the copy inside the program always last.
2. Each one is tried in turn. A package whose page does not load, stops, has an
   uncaught error or does not **report ready within 20 s** is written into
   `<userData>/screen/state.json` (`bad`) and never used again; the next one loads.
   "Ready" means the app finished its start (data loaded or the load error shown):
   `App.tsx` calls `reportScreenReady()`.
3. A start that never reported ready (the app crashed or was ended while trying, kept
   as `trying` in `state.json`) counts as broken at the next start.
4. Once a package reported ready, it and the one before it stay; older ones are deleted.

Which page belongs to the files being tried is decided by its file path
(`updates/fileUrl.ts`), not by the text of its address: Chromium writes a short 8.3
folder name (`C:\Users\ABCDEF~1\...`, often `$env:TEMP`) with "~", Node with "%7E".
Until 0.5.3 that made every package in such a folder (a sandbox in `$env:TEMP`) miss
its ready report.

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

## Two examples

- Installed fresh from 0.4.0 (fingerprint A). 0.4.1 changes only the UI (also A): the
  installer layer finds the same fingerprint and downloads nothing; the screen layer
  downloads the 0.4.1 package (under 1 MB). "Restart" uses it.
- A copy on fingerprint A; 0.4.1 changed the program part (B), 0.4.2 only the UI (B):
  the newest release 0.4.2 has B, so electron-updater downloads installer 0.4.2; the
  screen packages need B and are skipped. After the install the copy is on 0.4.2 / B.

## Copies before 0.4 (0.3.0, 0.3.1)

They still follow the old rules: electron-updater on the release marked "latest", and
screen packages only with `needsApp` equal to their version. Every new release is
marked latest and its `needsApp` is its own version, so they install the next release's
installer once and refuse its screen package ("needs another program version") - that
installer brings the new rules. Their parser ignores the new `needsHash` field.

## Testing without publishing (local test feed)

Only in an unpacked build: `TL_UPDATE_API=http://127.0.0.1:<port>` replaces
api.github.com (`updates/updateConfig.ts`); the key is never sent there.
`scripts/release/testFeed.mts` is that server: it answers the release list and
`/releases/latest` (the highest version) from one folder per release and serves each
file by a redirect, as GitHub does. Steps (PowerShell, after `npm run build`):

```
node scripts/release/fingerprint.mts "$env:TEMP\tl-rel" --local
node scripts/release/packScreen.mts out/renderer "$env:TEMP\tl-feed\0.3.2" 0.3.2 (Get-Content out/installer-hash.txt)
Copy-Item out/installer-hash.txt "$env:TEMP\tl-feed\0.3.2"
node scripts/release/testFeed.mts "$env:TEMP\tl-feed"
```

The first line gives this unpacked build its own fingerprint (`out/installer-hash.txt`;
`npm run build` leaves it there, so delete it afterwards). Then, in a second window,
always together with the sandbox switch (`docs/features/data-storage.md`):

```
$env:TIMELEDGER_SANDBOX = "$env:TEMP\tl-update-test"; $env:TL_UPDATE_API = "http://127.0.0.1:47811"; npx electron .
```

Worth trying: a release folder whose `installer-hash.txt` and `needsHash` are another
fingerprint (installer layer: "differs", then "not an installed copy (test feed)";
its package is skipped), no `out/installer-hash.txt` (fingerprint unknown: installer
layer goes to electron-updater, packages need exactly this version), a changed SHA-512
in `screen.json` (refused, "Could not check"), an `index.html` that never reports
ready (falls back after 20 s), a script that throws at once (falls back at once). The
download and install of a real installer cannot be tried this way (it needs an
installed program and a real release).
