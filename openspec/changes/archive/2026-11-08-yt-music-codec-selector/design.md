# Design

## Context

Greenfield Chromium MV3 extension. No existing code. Current state and constraints:
- YouTube Music web uses SABR; `serverAbrStreamingUrl` must remain intact.
- Player format selection is driven by `streamingData.adaptiveFormats` and `MediaSource`/`canPlayType` capability checks.
- Premium-only itags (141, 774) are absent for non-premium accounts.

See proposal.md for motivation and specs for requirements.

## Goals / Non-Goals

**Goals:**
- Tier-aware filtering of YouTube Music player responses.
- Capability override as a backup signal.
- Safe fallback when a tier/codec is unavailable.
- Persisted preference applied on load and on tab reload after change.

**Non-Goals:**
- Downloading or transcoding audio.
- Modifying SABR protocol or `serverAbrStreamingUrl`.
- Supporting sites other than `music.youtube.com`.
- Per-track or per-playlist overrides.

## Decisions

### Decision: Primary enforcement via response filtering
- **Choice:** Hook `fetch`/XHR for `/youtubei/v1/player` and patch `ytInitialPlayerResponse` to filter `adaptiveFormats` by itag.
- **Rationale:** Tier selection (140 vs 141, 251 vs 774) requires itag-level control that capability overrides cannot provide.
- **Alternative considered:** Block by codec family only (like enhanced-h264ify). Rejected because it cannot distinguish bitrate tiers.

### Decision: Backup via capability override
- **Choice:** Also override `canPlayType` and `MediaSource.isTypeSupported` to report the non-selected codec family unsupported.
- **Rationale:** Covers code paths where filtering may not be consulted; proven technique on YouTube.
- **Risk:** Must not block the only available family (fallback safety).

### Decision: Fallback chain
- **Choice:** Exact itag -> same-family available tier -> all audio formats.
- **Rationale:** Prevents playback breakage for non-premium users selecting premium tiers or for tracks missing a codec.

### Decision: Auto-reload on preference change
- **Choice:** Reload active `music.youtube.com` tabs when preference changes.
- **Rationale:** Player is initialized early; overrides and filtering are simplest to apply at document start.

### Decision: Tier mapping by itag
- **Choice:** Map options to itags: Auto (none), AAC Standard (140), AAC High (141), Opus Standard (251), Opus High (774).
- **Rationale:** Stable identifiers in player responses; fallback handles absence.

## Component layout

```
extension/
  manifest.json
  popup.html / popup.js / popup.css
  content.js          (isolated world: storage sync, reload, message bridge)
  inject.js           (MAIN world: fetch/XHR hook, ytInitialPlayerResponse patch, overrides)
  icons/
```

## Data flow

1. Popup writes preference to `chrome.storage.local`.
2. `content.js` reads storage on load, sets `localStorage` (same origin), posts preference to `inject.js`, and reloads tab on change.
3. `inject.js` (document_start) installs fetch/XHR hooks and capability overrides using the current preference; updates on message.
4. On player response, `inject.js` filters `adaptiveFormats` by itag with fallback, leaving SABR fields intact.

## Risks / Trade-offs

- [SABR filtering may be ignored by player] -> Capability override backup; verify during manual test.
- [Premium itags absent for free accounts] -> Fallback chain.
- [Override could break playback if both families blocked] -> Never block when only one family available.
- [SPA navigation reuses player] -> fetch hook covers subsequent `/player` calls; reload on preference change.
- [Itag list changes over time] -> Fallback to family/all; document mapping as known-good defaults.

## Migration Plan

Greenfield: load unpacked extension in Chromium developer mode. Rollback by disabling/removing extension.

## Open Questions

- Whether YouTube Music re-requests `/player` on every track change (expected; verify in testing).