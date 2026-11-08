# Proposal

## Why

The toolbar popup currently presents the five audio options as a flat radio list. Codec family (AAC vs. Opus) and bitrate tier (Standard vs. High) are mixed into one dimension, the active choice is not visually distinct, the Premium constraint is explained only in a footnote, and the "Auto" option gives no hint about what it does. A grouped, card-based layout makes the two axes obvious, surfaces the itag and Premium status next to each option, and improves readability and accessibility without changing any behavior.

## What Changes

- Redesign `popup.html` / `popup.css` only. No changes to `popup.js`, `content.js`, `inject.js`, storage contract, or tests.
- Group options by codec family: Auto (standalone), then AAC and Opus groups, each with Standard and High tier cards.
- Show the itag on each card: AAC Standard 140, AAC High 141, Opus Standard 251, Opus High 774.
- Add a "Premium" badge next to the two high-tier cards.
- Add a short description under Auto ("let YouTube Music decide").
- Widen the popup slightly and add selected/hover/focus states plus `prefers-color-scheme: dark` variants.
- Keep the same radio inputs and form id so `popup.js` continues to work unchanged.

## Capabilities

### New Capabilities

None. This change is presentation-only.

### Modified Capabilities

None. No requirement-level behavior changes; the existing `yt-music-audio-codec-selection` spec remains valid as-is.

This change opts out of specs (`skip_specs: true` in `.openspec.yaml`) because it changes no behavior.

## Impact

- Affected code: `extension/popup.html`, `extension/popup.css` only.
- No API, storage, or behavioral changes; tests unaffected.
- No new dependencies.