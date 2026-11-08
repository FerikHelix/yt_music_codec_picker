# Design

## Context

See `proposal.md` for motivation. The extension popup was recently redesigned into a card grid (`extension/popup.html`/`popup.css`); `popup.js` and the storage contract must remain untouched. Credit should be visible but not compete with the codec selection.

## Goals / Non-Goals

**Goals:**
- Surface authorship in the popup, manifest, and README consistently.
- Keep the popup compact and accessible; credit is secondary content.
- Link the credit to https://github.com/FerikHelix.

**Non-Goals:**
- No behavioral, storage, or spec changes.
- No external assets or new dependencies.
- No account/premium detection or dynamic content.

## Decisions

### Decision: Popup credit placement

- **Choice:** A muted footer line below `#pref-form` inside `.container`, after the existing hint, e.g. "Made by FerikHelix" linking to the GitHub profile in a new tab.
- **Rationale:** Keeps selection as the primary focus while remaining visible; reuses existing container padding.
- **Alternative considered:** Credit under the heading. Rejected: pushes options down and competes with the title.

### Decision: Link behavior

- **Choice:** Use a standard `<a href="..." target="_blank" rel="noopener noreferrer">`.
- **Rationale:** Native, accessible, and safe; no JS required.

### Decision: Manifest metadata

- **Choice:** Add `author: "FerikHelix"` and `homepage_url: "https://github.com/FerikHelix"` to `manifest.json`.
- **Rationale:** Chromium surfaces these in extension details and Web Store listing.

### Decision: Styling

- **Choice:** Reuse existing muted color variable; small font (11px), centered or left-aligned, with subtle top margin. Add dark-mode parity via existing `prefers-color-scheme` block.
- **Rationale:** Consistent with the hint text and both themes.

## Risks / Trade-offs

- [Popup height grows slightly] → Footer is one short line; still compact.
- [Link could be mistaken for actionable control] → Style as muted text link, not button.

## Migration Plan

Reload the unpacked extension. Rollback by reverting the touched files.

## Open Questions

None.
