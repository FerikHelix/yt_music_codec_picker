# Tasks

## 1. Version and scripts

- [x] 1.1 Add root `package.json` (`name: yt-music-codec-picker`, `version: 1.0.0`, `private: true`) with `test`, `build`, `verify-version`, and npm `version` lifecycle scripts, and verify `npm test` runs the existing filter test successfully
- [x] 1.2 Add `scripts/sync-version.js` that writes `package.json`'s version into `extension/manifest.json`, and verify running it leaves the manifest version equal to the package version
- [x] 1.3 Add `scripts/verify-version.js` that checks package/manifest parity and an optional tag argument, and verify it exits 0 for `v1.0.0` and non-zero (with both versions printed) for `v1.0.1` and for a tag without the `v` prefix
- [x] 1.4 Set `extension/manifest.json` to `1.0.0` and point `homepage_url` at the repository, and verify `npm run verify-version -- v1.0.0` passes

## 2. Build artifact

- [x] 2.1 Add `scripts/build.js` that stages runtime entries (`manifest.json`, JS, HTML, CSS, `icons/`) and writes `dist/yt-music-codec-picker-<version>.zip` with forward-slash entry names plus a `sha256sum`-format `.sha256` file
- [x] 2.2 Add `dist/` to `.gitignore` and verify `git status` stays clean after a build
- [x] 2.3 Run `npm run build` and verify the archive root contains `manifest.json`, contains no `tests/` or OS metadata entries, and that the recorded checksum matches the file's actual SHA-256

## 3. CI workflows

- [x] 3.1 Add `.github/workflows/ci.yml` running on `pull_request` and pushes to `main`: `npm test` plus `npm run verify-version`, with no tag input, and verify the file is valid YAML and the steps match the local commands
- [x] 3.2 Add `.github/workflows/release.yml` triggered by `v*` tags: run tests, verify `$GITHUB_REF_NAME` against the manifest, build, list the archive with `unzip -l` and fail if `manifest.json` is absent from the root or `tests/` is present, then create or update the release with the zip, checksum, and notes
- [x] 3.3 Confirm the release workflow requests only `contents: write`, uses `release-notes/<tag>.md` when present and `--generate-notes` otherwise, and that the create/upload branches cover both first run and re-run

## 4. Docs and release notes

- [x] 4.1 Add `CHANGELOG.md` in Keep a Changelog form with a `1.0.0` entry dated 2026-12-02 covering the selector popup, persistence, response filtering with fallback, capability override, auto-reload, SABR preservation, popup redesign, and credit, and verify each archived change maps to at least one bullet
- [x] 4.2 Add `release-notes/v1.0.0.md` with highlights, install steps, and a checksum note, and verify the filename matches the tag the workflow will publish
- [x] 4.3 Rewrite `README.md` with install-from-release, install-from-source, usage, tiers, how it works, troubleshooting, privacy, development, and releasing sections, and verify every command it lists (`npm test`, `npm run build`) runs as written and its download links resolve to the release page

## 5. Integration verification

- [x] 5.1 From a clean checkout, run `npm test`, `npm run build`, and `npm run verify-version -- v1.0.0` in sequence and verify all three succeed with no untracked files outside `dist/`
- [ ] 5.2 Push the branch and open a pull request, then verify the `ci` workflow runs and passes and the release workflow does not trigger
- [ ] 5.3 Verify the built zip loads as an unpacked extension in Chrome or Edge from a folder outside the repository

## Workflow follow-up

- Merge the change, then tag `v1.0.0` and push the tag to publish the release.
- Confirm the release page has the zip, `.sha256`, and hand-written notes.
- Archive the change after the release is verified.
