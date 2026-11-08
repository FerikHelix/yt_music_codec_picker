# Design

## Context

See `proposal.md` for motivation. Current popup is a flat vertical list of five `<label><input type="radio">` rows in `popup.html`, styled by `popup.css`, driven by `popup.js` which reads/writes `chrome.storage.local` under key `preference` and selects the radio matching the stored value. The form id is `pref-form`; radio `name="pref"` with values `auto`, `aac-std`, `aac-high`, `opus-std`, `opus-high`. `popup.js` depends only on those selectors and must keep working unchanged.

## Goals / Non-Goals

**Goals:**
- Present the five options grouped by codec family with a clear selected state.
- Show the itag on each tier card and a Premium badge on high tiers.
- Keep all existing selectors (`#pref-form`, `input[name="pref"]`) so `popup.js` is untouched.
- Add keyboard focus rings and dark-mode variants.

**Non-Goals:**
- No behavioral, storage, or spec changes.
- No account/premium detection; Premium is informational only.
- No new JS.

## Decisions

### Decision: Keep native radio inputs, restyle their labels as cards

- **Choice:** Each option remains `<input type="radio" name="pref" value="...">` wrapped in a `<label class="card">`. CSS hides the radio visually (but keeps it focusable/accessible) and styles the label as the card, using `:checked` on the sibling/child to show the selected state.
- **Rationale:** Zero JS changes; `popup.js`'s `querySelector('input[name="pref"][value="..."]')` and `change` listeners keep working. Native radios give free keyboard navigation and screen-reader semantics.
- **Alternative considered:** Custom button grid with ARIA. Rejected: more JS, more risk, no benefit at this size.

### Decision: Grouping via fieldset/legend

- **Choice:** `Auto` is a standalone full-width card; AAC and Opus are each a `<fieldset>` with a `<legend>` showing the family name and its itag range ("AAC · 140 / 141", "Opus · 251 / 774"). Inside, two cards in a 2-column grid.
- **Rationale:** Semantic grouping, accessible, and the legend doubles as the codec-name display the user asked for.

### Decision: Card content

- **Choice:** Each card shows tier name ("Standard"/"High"), itag ("140"), and a "Premium" badge on high tiers. Auto card shows "Auto" plus "Let YouTube Music decide".
- **Rationale:** Surfaces the itag contextually and explains Auto without a footnote.

### Decision: Selected/hover/focus styling

- **Choice:** Selected card: 2px accent border + light tint. Hover: subtle outline. Focus-visible: 2px outline offset. Dark mode via `@media (prefers-color-scheme: dark)`.
- **Rationale:** Clear affordance and accessibility; matches system theme without a toggle.

### Decision: Popup width

- **Choice:** `min-width: 280px` (up from 220px) to fit two cards per row without wrapping labels.
- **Rationale:** Two-column grid needs room; 280px still compact for a toolbar popup.

## Risks / Trade-offs

- [CSS-only selected state depends on input being inside label] → Keep input inside `<label>` so `:checked` and `label:has(input:checked)` (or adjacent sibling) works; test in Chromium.
- [Premium badge could imply unavailability] → Badge is informational only; no disabling, since account status is unknown.
- [Dark-mode contrast] → Verify text contrast in both themes during manual check.

## Migration Plan

No migration. Reload the unpacked extension in `chrome://extensions` and reopen the popup. Rollback by reverting the two files.

## Open Questions

None. All decisions resolved.