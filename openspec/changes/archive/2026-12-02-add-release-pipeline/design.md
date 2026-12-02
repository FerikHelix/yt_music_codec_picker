# Design

## Context

See `proposal.md` for motivation. Current constraints that shape this design:

- The extension is a plain Manifest V3 folder with no build step; `content.js` and `inject.js` are loaded as-is.
- The only test is `node extension/tests/filter.test.js`, which stubs browser globals and requires `inject.js`.
- `extension/tests/` lives inside the folder Chrome loads, so a naive zip of `extension/` would ship test files.
- There is no `package.json`, no lockfile, and no dependency manager in use.
- Development happens on Windows; GitHub Actions runs on Ubuntu.
- The repository is `FerikHelix/yt_music_codec_picker`, default branch `main`, MIT licensed.

## Goals / Non-Goals

**Goals:**

- One command bumps the version everywhere and produces the tag.
- The same build command works on Windows and Linux and yields an identical archive layout.
- CI publishes from a tag without a local build or manual upload.
- Installing from a release needs nothing but a browser and the downloaded zip.

**Non-Goals:**

- Publishing to the Chrome Web Store or Edge Add-ons.
- Reproducible/bit-identical builds across time (timestamps are not pinned).
- Code signing, auto-update, or a companion installer.
- Changing any codec-selection behavior.

## Decisions

### `package.json` owns the version

`package.json` is the source of truth; `extension/manifest.json` is generated from it by a sync script wired to npm's `version` lifecycle hook.

- Why: `npm version <x> -m "chore(release): v%s"` bumps, syncs, commits, and tags in one atomic step; npm is present on every CI runner and on the dev machine.
- Alternatives: manifest-as-source needs a custom bump script and tag step; a `VERSION` file adds a third place to read. npm's hook is the least code for the most consistency.
- The hook is `"version": "node scripts/sync-version.js && git add extension/manifest.json"`, which runs after `package.json` is bumped and before npm commits and tags.

### Tag-driven release, not commit-driven

`release.yml` triggers on `push: tags: v*`, verifies `manifest == package == tag`, then builds and publishes.

- Why: explicit, auditable, and immune to commit-message conventions.
- Alternatives: release-please and semantic-release both add a bot, a release-PR loop, and conventional-commit enforcement for a single-maintainer extension.

### Zero-dependency build with an in-repo zip writer

`scripts/build.js` reads `package.json` for the version, copies runtime files into `dist/stage/`, and writes the archive itself using `zlib.deflateRawSync` plus the ZIP local-header/central-directory format.

- Why: `zip` is absent on Windows, `Compress-Archive` has no exclude flag, and PowerShell's .NET `ZipFile` writes backslash entry names on Windows. A ~100-line writer gives forward slashes, exact entries, and identical output on both platforms with no `npm install` in CI.
- Alternatives considered: `archiver`/`bestzip` devDependencies (supply chain and install step), `tar.exe -a` (available on recent Windows but archive-root semantics vary by version).
- Trade-off: we maintain ZIP format code. It is exercised by every release and by a CI listing check.

### Stage, then zip

The build copies only runtime entries — `manifest.json`, `*.js`, `*.html`, `*.css`, `icons/**` — into `dist/stage/`, then archives that directory's contents.

- Why: the archive root must contain `manifest.json` for Chrome, and `extension/tests/` must not ship. Staging gives both without moving tests out of the folder developers load unpacked.
- Consequence: adding a new top-level runtime file type requires adding its extension to the allowlist in `scripts/build.js`; the design accepts that over denylisting (`tests/`, `.md`, OS junk) because new junk is more likely than new runtime types.

### `gh` CLI for publishing

`release.yml` uses `gh release create|upload` with the runner's `GH_TOKEN` instead of a third-party release action.

- Why: `gh` is preinstalled on GitHub-hosted runners, removes a pinned third-party action from the trust path, and supports idempotent updates.
- Idempotency: query `gh release view "$TAG"`; if it exists, `gh release upload "$TAG" dist/* --clobber`, otherwise `gh release create "$TAG" ... --latest`.
- Permissions are scoped at job level: `contents: write`.

### Notes: per-tag file, else generated

If `release-notes/<tag>.md` exists it is used with `--notes-file`; otherwise `gh` uses `--generate-notes`.

- Why: 1.0.0 deserves hand-written notes; later patch releases can be summarized from commits and PRs without maintaining a file for each.
- `CHANGELOG.md` remains the human-readable history and is updated as part of each version bump (not by CI).

### Separate CI workflow

`ci.yml` runs on `pull_request` and pushes to `main`: `npm test` plus version parity without a tag.

- Why: catches manifest/package drift and test regressions before a tag exists.
- Tag pushes are handled only by `release.yml`; `ci.yml` filters to branches to avoid duplicate runs.

## Risks / Trade-offs

- **Custom zip writer bug produces an unloadable archive** → the release workflow lists the archive with `unzip -l` and fails if `manifest.json` is not at the root or `tests/` is present; the build is also run locally before tagging.
- **Tag pushed without matching version** → `verify-version` fails before any build; the error prints both values.
- **`npm version` tag stays local if pushed without `--follow-tags`** → README's releasing section uses `git push --follow-tags`, and the release only exists once the tag reaches GitHub.
- **ZIP timestamps differ between runs** → accepted; the attached SHA-256 is per-build, not a reproducibility guarantee.
- **`gh release upload --clobber` on re-run can leave a release with notes from the first attempt** → acceptable; notes are corrected by editing the release or re-running with a fixed notes file.
- **No store listing means manual updates** → README states that users must re-download and reload; store publishing is a future change.
- **Windows line endings in shell-free scripts** → scripts are pure Node, so no CRLF issues in `scripts/`.

## Migration Plan

1. Land the change with `extension/manifest.json` and `package.json` both at `1.0.0`.
2. After merge, create the tag: `git tag -a v1.0.0 -m "v1.0.0"` and `git push origin v1.0.0`.
3. Confirm the `release` workflow publishes `yt-music-codec-picker-1.0.0.zip`, its `.sha256`, and the notes.
4. Future releases: commit `CHANGELOG.md` and any `release-notes/<tag>.md` first (npm requires a clean tree), then `npm version minor -m "chore(release): v%s"` and `git push --follow-tags`.

Rollback: delete the GitHub release, delete the tag locally and remotely, fix, and re-tag. Commits are not rewritten.

## Open Questions

None required before implementation. Store publishing and auto-generated notes for future tags are deferred to a later change.
