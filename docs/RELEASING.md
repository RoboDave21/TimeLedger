# Releasing TimeLedger

How a new version reaches the installed copies (behaviour: `docs/features/updates.md`).

**A release happens only when the owner says so.** Never publish a version that was not
tried; the newest published release must always be a good one. Keys are never printed,
logged or committed.

## Steps

1. Raise `"version"` in `package.json` (and the two `version` fields at the top of
   `package-lock.json`, e.g. with `npm version 0.2.1 --no-git-tag-version`).
2. `npm run typecheck`, `npm test`, `npm run build`; commit and push to `main`.
3. Tag and push the tag:

   ```
   git tag v0.2.1
   git push origin v0.2.1
   ```

4. Watch the build: `gh run watch` (or the Actions tab on GitHub). Every installed copy
   finds the release at its next start.

## What the build does

`.github/workflows/release.yml` on a Windows machine, started by the pushed tag `v*`.
**Every release is the same:** the installer, the fingerprint and the screen package,
marked "latest". Each installed copy decides by itself what it downloads
(`docs/features/updates.md`).

1. The tag must equal `v` + `version` in `package.json`, else it stops.
2. `npm ci`, `npm run typecheck`, `npm test`, `npm run build`.
3. **The program fingerprint** (`scripts/release/fingerprint.mts`): computes the
   fingerprint of the program part (`src/main/updates/installerHash.ts`: `out/main`,
   `out/preload`, the runtime packages in `package-lock.json` plus Electron's version,
   `package.json` without version / scripts / dev tools, `electron-builder.yml`, the
   icons in `build/` without the SVG drawings) and writes it into this build
   (`out/installer-hash.txt`, inside `app.asar`; it is not part of what is hashed) and
   into `release-out/installer-hash.txt`. For the log and the release notes only, it
   compares it with `installer-hash.txt` of the previous release (the one marked
   "latest"): "the program part is the same as in v0.4.0" or "... differs from v0.4.0".
   A failing comparison does not stop the build.
4. Writes the read-only key (secret `TIMELEDGER_RELEASES_READ`) into
   `out/update-key.json` of this build.
5. A **draft** release in `RoboDave21/timeledger-releases` with the notes from step 3.
6. `electron-builder --win nsis --publish always` (NSIS only - a portable exe cannot
   update itself) uploads `TimeLedger-Setup-<version>.exe`, its `.blockmap` and
   `latest.yml`; then `installer-hash.txt`.
7. `scripts/release/packScreen.mts` packs `out/renderer` into
   `TimeLedger-Screen-<version>.zip` + `screen.json` (with `needsApp` = this version and
   `needsHash` = the fingerprint) and uploads them.
8. `scripts/release/checkAssets.mts` checks that the draft holds exactly these 6 files,
   then publishes the release as "latest".

So a fresh install from GitHub is always the newest version. What an installed copy
downloads: the program part the same as its own -> only the screen package (under
1 MB); different -> the installer (about 100 MB).

A local `npm run dist` keeps building with `--publish never` (nothing is uploaded),
without a key and without `out/installer-hash.txt`, so that copy never looks for updates.

**Pinned actions.** The workflow uses GitHub's own actions `actions/checkout` and
`actions/setup-node` pinned to a full commit, with the version as a comment (a tag
like `v5` could be moved to other code; a commit cannot). To update one, take the
commit of the new tag, e.g. `gh api repos/actions/checkout/git/matching-refs/tags/v5`
(the `object.sha` of the tag you want), and replace both the commit and the comment.

**Fuses and asar integrity.** electron-builder sets the Electron fuses from
`electron-builder.yml` and writes the hash of `app.asar` into the exe; the exe refuses
to start with a changed `app.asar`. Nothing to do in the workflow: the key and the
fingerprint are written into `out/` before electron-builder packs it, so they are part
of the checked `app.asar`. Updates are not affected: the installer replaces exe and
`app.asar` together, the screen packages live outside `app.asar`.

**Trying the unpacked build** (`npm run dist:dir` -> `release/win-unpacked`): the
sandbox switch `TIMELEDGER_SANDBOX` works only in development, the unpacked exe counts
as installed. To start it without touching the real `%APPDATA%\TimeLedger`, give it
its own folder: `release\win-unpacked\TimeLedger.exe --user-data-dir="$env:TEMP\tl-exe-test"`
(its data folder is then `<that folder>\data`).

## When a run fails

It publishes nothing; a draft may remain. Then:

1. Read the failed step (`gh run view --log-failed`), fix the cause, commit and push.
2. Delete the draft: `gh release delete v0.2.1 -R RoboDave21/timeledger-releases --yes`.
3. Delete the tag locally and on GitHub: `git tag -d v0.2.1`, `git push origin :v0.2.1`.
4. Tag again (step 3 above).

A 504 or a download error from GitHub during the run is GitHub's: run it again
(`gh run rerun <id>`; delete a leftover draft first).

## Set up once (the owner, on GitHub)

1. Create the **private** repository `RoboDave21/timeledger-releases` (empty; a README is fine).
2. Two fine-grained personal access tokens (GitHub > Settings > Developer settings >
   Fine-grained tokens), each with "Only select repositories" =
   `RoboDave21/timeledger-releases`:
   - **write key**: Repository permissions > Contents: **Read and write** (Metadata:
     read-only comes with it);
   - **read key**: Contents: **Read-only**. This one ends up inside every installed
     copy, so it must not be able to do more. Choose a long expiry and note the date:
     an expired read key means installed copies can no longer check (a new installer
     with a new key is then needed, installed by hand).
3. In `RoboDave21/TimeLedger` > Settings > Secrets and variables > Actions, two
   repository secrets: `TIMELEDGER_RELEASES_WRITE` (the write key) and `TIMELEDGER_RELEASES_READ`
   (the read key).
4. Pushing a change of `.github/workflows/` needs a Git login whose token has the
   **workflow** permission (a classic token with `workflow`, or a fine-grained one with
   Repository permissions > Workflows: Read and write on `RoboDave21/TimeLedger`).
