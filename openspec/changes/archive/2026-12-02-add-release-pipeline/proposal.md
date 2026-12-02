# Proposal

## Why

The extension is feature-complete but has no release process: the manifest still says `0.1.0`, there is no CI, and the README only documents loading an unpacked folder from a source checkout. Users have no stable artifact to download, no version to report bugs against, and every release would be assembled by hand.

## What Changes

- Bump the extension to `1.0.0` in `extension/manifest.json` and introduce a root `package.json` that is the version source of truth.
- Add zero-dependency scripts: `sync-version` (writes the manifest version from `package.json`), `verify-version` (fails when manifest, package, and tag disagree), and `build` (stages `extension/` without `tests/` and produces `dist/yt-music-codec-picker-<version>.zip` plus a SHA-256 file).
- Add GitHub Actions:
  - `ci.yml`: runs the test suite on pull requests and pushes to `main`, and verifies version parity.
  - `release.yml`: on a `v*` tag, runs tests, verifies the tag matches the manifest, builds the zip, and publishes a GitHub Release with the artifact, checksum, and release notes.
- Add `CHANGELOG.md` seeded with the three archived changes and `release-notes/v1.0.0.md`.
- Rewrite `README.md` around installing from the release zip, with usage, tiers, how it works, troubleshooting, privacy, development, and releasing sections.
- Ignore `dist/` in git.

Not breaking: the load-unpacked-from-source workflow keeps working unchanged.

## Capabilities

### New Capabilities

- `extension-distribution`: how a version of the extension is packaged, versioned, released, and installed by users.

### Modified Capabilities

None. Codec selection behavior is unchanged.

## Impact

- New: `.github/workflows/`, `package.json`, `scripts/`, `CHANGELOG.md`, `release-notes/`.
- Changed: `extension/manifest.json` (version, `homepage_url`), `README.md`, `.gitignore`.
- No changes to `content.js`, `inject.js`, `popup.*`, storage schema, or tests.
- External requirement: the repository must allow Actions to create releases (`contents: write` is granted in the workflow).
