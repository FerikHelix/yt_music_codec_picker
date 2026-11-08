# Tasks

## 1. Popup credit

- [x] 1.1 Add a muted credit footer link to `extension/popup.html` pointing to https://github.com/FerikHelix and verify the link renders in the popup
- [x] 1.2 Style the credit footer in `extension/popup.css` (muted, 11px, dark-mode parity) and verify contrast in both themes

## 2. Metadata and docs

- [x] 2.1 Add `author` and `homepage_url` to `extension/manifest.json` and verify the JSON remains valid
- [x] 2.2 Add a Credits/Author section to `README.md` linking to https://github.com/FerikHelix and verify the link is present

## 3. Verification

- [x] 3.1 Run `node extension/tests/filter.test.js` and verify all tests still pass (no behavioral change expected)
- [x] 3.2 Reload the unpacked extension and confirm the credit link opens the GitHub profile in a new tab

## Workflow follow-up

- Archive the change after review.
