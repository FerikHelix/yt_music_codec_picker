# Tasks

## 1. Markup

- [x] 1.1 Rewrite `extension/popup.html` with Auto card plus AAC and Opus fieldsets (2-column card grids) and verify all five radio values and `#pref-form`/`input[name="pref"]` selectors still exist
- [x] 1.2 Add itag labels (140/141/251/774) and "Premium" badges to the appropriate cards and verify they render in the popup

## 2. Styling

- [x] 2.1 Replace `extension/popup.css` with card-grid styles (selected/hover/focus states, 280px min width) and verify the popup loads without console errors
- [x] 2.2 Add `prefers-color-scheme: dark` variants and verify contrast in both themes
- [x] 2.3 Add visually-hidden radio styling and `:checked` card highlight and verify selection visibly changes on click

## 3. Verification

- [x] 3.1 Reload the unpacked extension and manually confirm preference selection persists and tabs reload as before
- [x] 3.2 Run `node extension/tests/filter.test.js` and verify all tests still pass (no behavioral change expected)

## Workflow follow-up

- Archive the change after review.