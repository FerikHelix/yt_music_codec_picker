# YT Music Codec Picker

A Chromium (Manifest V3) extension for `music.youtube.com` that lets you choose and persist a preferred audio codec and bitrate tier, and makes the YouTube Music web player honor it.

## Features

- Popup selector: **Auto**, **AAC Standard**, **AAC High**, **Opus Standard**, **Opus High**
- Persists your choice in extension storage across sessions
- Filters `/youtubei/v1/player` responses and `ytInitialPlayerResponse` so only the selected codec/tier's formats remain
- Safe fallback: exact tier → same codec family → all audio formats (so playback never breaks on free accounts or missing tiers)
- Backup capability override (`canPlayType` / `MediaSource.isTypeSupported`) for the non-selected codec family
- Auto-reloads active YouTube Music tabs when the preference changes
- Leaves SABR `serverAbrStreamingUrl` and other SABR fields untouched

## Tier mapping

| Option | Itag | Codec family |
|---|---|---|
| Auto | - | - |
| AAC Standard | 140 | AAC (mp4a) |
| AAC High | 141 | AAC (mp4a) — premium |
| Opus Standard | 251 | Opus (webm) |
| Opus High | 774 | Opus (webm) — premium |

High tiers require a premium account; the fallback chain handles their absence gracefully.

## Install (unpacked)

1. Open `chrome://extensions` (or `edge://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.
4. Open `https://music.youtube.com` and use the toolbar popup to pick a codec/tier.

## Project layout

```
extension/
  manifest.json
  popup.html / popup.js / popup.css
  content.js      # isolated world: storage sync, reload, message bridge
  inject.js       # MAIN world: fetch/XHR hook, ytInitialPlayerResponse patch, overrides
  icons/
  tests/          # filter + capability-override checks
openspec/         # OpenSpec change artifacts
```

## Development / tests

```bash
node extension/tests/filter.test.js
```

## Credits

Made by [FerikHelix](https://github.com/FerikHelix).

## Notes

- Scope is limited to `https://music.youtube.com/*`.
- No backend or API changes; everything runs client-side in the page.
- Premium-only itags (141, 774) are absent for non-premium accounts; fallback handles this.
