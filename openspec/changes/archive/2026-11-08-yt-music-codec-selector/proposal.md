# Proposal

## Why

YouTube Music's web player currently defaults to AAC (mp4a.40.2, itag 140) even for users who prefer Opus, and offers no way to choose a codec or bitrate tier from the browser. Users have no control over audio codec/bitrate on `music.youtube.com`, so a focused Chromium extension is needed to let them select and persist a preferred codec + tier (including premium high-bitrate options) and have the player honor it.

## What Changes

- New Chromium (MV3) extension scoped to `https://music.youtube.com/*`.
- Toolbar popup with a single preference selector: Auto, AAC (Standard/High), Opus (Standard/High), where High tiers target premium itags (141, 774) and Standard tiers target free itags (140, 251).
- Persisted preference (extension storage) applied on page load.
- Main-world injection that filters `/youtubei/v1/player` responses and `ytInitialPlayerResponse` to keep only the selected codec/tier formats, with graceful fallback when the selected tier is unavailable (e.g. non-premium account).
- Backup capability override (`canPlayType` / `MediaSource.isTypeSupported`) so the non-selected codec family is reported unsupported.
- Auto-reload of the active YouTube Music tab when the preference changes.

## Capabilities

### New Capabilities

- `yt-music-audio-codec-selection`: selecting, persisting, and enforcing a preferred audio codec and bitrate tier on YouTube Music web, including fallback when a tier is unavailable.

### Modified Capabilities

None.

## Impact

- Affected code: new extension source (manifest, popup, content script, injected script). No existing project code (greenfield).
- Affected systems: YouTube Music web player format selection; no backend/API changes.
- Dependencies: Chromium MV3 APIs (`storage`, `scripting`/content scripts, host permissions for `music.youtube.com`).
- Constraints: must not break playback when selected tier is unavailable; must leave SABR `serverAbrStreamingUrl` intact.