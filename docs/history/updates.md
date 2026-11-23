# Updates - decision log

Why updates work the way they do. Newest entries at the top.

## 2026-11-23 - Built like the Drafting Tool's updates

The owner wanted the Drafting Tool's update system "exactly the same". Ported: two
layers from one private releases repository with a read-only key written only by the
release build, electron-updater for the installer (only "latest" releases,
`disableDifferentialDownload`, Later = install at the next close), a small package of
the screen files in every release with the same start logic (`candidates`, `trying`,
`failed`, `ready`, the copy inside the program last, the previous package kept, a
package that does not report ready within 20 s never again), the zip written and read
without a dependency, `update.log` with keys cut out, a local test feed only in an
unpacked build. The one new dependency is `electron-updater` (the installer layer
cannot be done safely without it).

Different from the Drafting Tool, and why:

- **The questions are asked in the page**, not as native message boxes: the texts are
  bilingual through the dictionaries, and the restart goes through the renderer, which
  saves first and stops when saving fails (`restartForUpdate`). Main then closes the
  window through the normal save-on-close path and installs / starts again once the
  window has closed.
- **"Ready" is reported after the start**, when the data has loaded or the load error is
  shown (`App.tsx`), not by the last script: this checks that the screen files and the
  preload actually work together.
- **A package runs only on exactly the program version it was built with**
  (`needsApp === app version`; the Drafting Tool allowed any older shell). The screen
  files call the preload and main by name; an exact match is the only safe rule, and by
  construction it never refuses a package that would have fit.
- **Packages are used only where updates are set up** (key or test feed). A copy built
  on this PC - the desktop test shortcut included - always runs its own screen files.

## 2026-11-23 - When a release needs the installer: a fingerprint of the built program part

In TimeLedger everything is compiled, so the Drafting Tool's rule ("did `electron/`
change since the last installer?") does not fit: `src/shared` is used by both the UI and
main, and most changes there only reach the UI. The release build therefore hashes what
the installed program actually carries besides the screen files - the built `out/main`
and `out/preload` (only the shared code main really imports ends up there), the runtime
packages in `package-lock.json` plus Electron's version, `package.json` without version,
scripts and dev tools, `electron-builder.yml` and the icons in `build/` (not the SVG
drawings, which only the UI imports) - and stores it as `installer-hash.txt` in every
installer release. A new release needs the installer when its fingerprint differs from
the one of the release marked "latest", or when that one is missing. Checked: two builds
of the same code give the same fingerprint, and a change of a UI text does not change it.
A non-reproducible build would only ever cause an installer too many, never a screen
package on the wrong program. Considered: comparing source folders (any change in
`src/shared` would force an installer) and comparing only package versions (misses main
changes).

## 2026-11-23 - The key lives in out/update-key.json, outside the fingerprint

The read-only key is written by the release build into `out/update-key.json` (next to
`out/main`, inside `app.asar`), not into the main bundle: the fingerprint and the screen
package (`out/renderer` only) never contain it, a local build simply has no such file,
and `electron-builder.yml` needs no extra entry. The key goes only to api.github.com;
GitHub's redirects to its file storage are followed without it; it is never sent to the
local test feed.

## 2026-11-23 - First version

`package.json` says 0.1.0. Proposal: the first release is **0.2.0** (an installer, since
there is no release yet). Everything after it counts up the last number for a small
change and the middle one for a bigger round; the build decides installer or not.

## 2026-11-23 - electron-updater through its default export

Release 0.2.0 could not check for updates: the built main process loads
`electron-updater` with a native `import()`, and Node's ESM loader does not see
its `autoUpdater` (a getter on `module.exports`), so the named export was
`undefined` ("Cannot set properties of undefined (setting 'logger')"). It is now
taken from the default export (module.exports). The installer check and the
screen-files check also run independently now, so a failing installer check no
longer stops the small update. 0.2.0 cannot update itself: it has to be replaced
once by installing a newer installer by hand.
