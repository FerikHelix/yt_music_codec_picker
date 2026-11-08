# Proposal

## Why

The extension currently has no visible authorship or link back to its creator. Adding a small credit makes the project attributable and gives users a direct path to the maintainer's GitHub profile.

## What Changes

- Add an `author` field (and `homepage_url`) to `extension/manifest.json`.
- Add a small, muted credit line with a link to https://github.com/FerikHelix in `extension/popup.html`.
- Add a short Credits/Author section to `README.md`.
- No changes to behavior, storage, or tests.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This change is presentation/metadata only and opts out of specs (`skip_specs: true`).

## Impact

- Affected files: `extension/manifest.json`, `extension/popup.html`, `extension/popup.css` (minor footer styling), `README.md`.
- No API, storage, or behavioral changes; tests unaffected.
