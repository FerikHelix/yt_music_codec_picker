# YT Music Codec Picker

A Chromium extension for [YouTube Music](https://music.youtube.com) that lets you choose the audio codec and bitrate tier the web player uses, and keeps that choice across sessions.

[![Latest release](https://img.shields.io/github/v/release/FerikHelix/yt_music_codec_picker?sort=semver)](https://github.com/FerikHelix/yt_music_codec_picker/releases/latest)
[![CI](https://github.com/FerikHelix/yt_music_codec_picker/actions/workflows/ci.yml/badge.svg)](https://github.com/FerikHelix/yt_music_codec_picker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## Install

### From a release (recommended)

1. Download `yt-music-codec-picker-<version>.zip` from the [latest release](https://github.com/FerikHelix/yt_music_codec_picker/releases/latest).
2. Extract the zip to a folder you will keep, for example `Documents\yt-music-codec-picker`.
3. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
4. Click **Load unpacked** and select the extracted folder — the one that contains `manifest.json`.
5. Open <https://music.youtube.com> and pin the extension from the toolbar.

Requires Chrome or Edge 111 or newer. The extension is not listed in a browser store, so updates are manual: download the new zip, extract it over the old folder, then click **Reload** on the extension card. The installed version is shown on that same card.

### From source

```bash
git clone https://github.com/FerikHelix/yt_music_codec_picker.git
```

There is no build step for development. In `chrome://extensions`, choose **Load unpacked** and select the repository's `extension/` folder.

## Usage

Click the toolbar icon and pick one of five options:

| Option | Itag | Codec family | Bitrate | Availability |
|---|---|---|---|---|
| Auto | — | — | — | Always |
| AAC Standard | 140 | AAC (`mp4a`) | ~128 kbps | Always |
| AAC High | 141 | AAC (`mp4a`) | ~256 kbps | Premium |
| Opus Standard | 251 | Opus (`webm`) | ~160 kbps | Always |
| Opus High | 774 | Opus (`webm`) | ~256 kbps | Premium |

- **Auto** is the default and leaves YouTube Music in full control.
- The choice is saved in extension storage and survives browser restarts.
- Selecting a different option reloads open YouTube Music tabs so the new formats apply immediately.
- If a selected tier or codec family is not offered, the extension falls back instead of breaking playback:
  1. the exact itag,
  2. any tier of the same codec family,
  3. all audio formats returned by YouTube Music.
- High tiers require YouTube Music Premium. On a free account they usually resolve to the same family's Standard tier.

The popup only sets the preference; the player UI does not report which codec is currently in use.

## How it works

Everything runs client-side on `music.youtube.com`; there is no backend.

1. `content.js` runs in the isolated world at `document_start`. It reads the saved preference from `chrome.storage.local`, mirrors it to `localStorage`, and notifies the page. It also listens for changes and reloads the tab.
2. `inject.js` runs in the page's main world. It hooks `fetch` and `XMLHttpRequest` for `/youtubei/v1/player` and patches `ytInitialPlayerResponse` so each player response is filtered before the player reads it.
3. Filtering keeps only audio formats for the selected itag, with the fallback chain above applied per response. Video formats and non-audio entries are left alone.
4. As a backup, `HTMLMediaElement.prototype.canPlayType` and `MediaSource.isTypeSupported` report the non-selected codec family as unsupported, but never the only available family.
5. SABR fields such as `serverAbrStreamingUrl` are never modified.

## Troubleshooting

| Symptom | What to try |
|---|---|
| No sound, or playback fails after choosing a tier | Switch to **Auto** and reload the page. YouTube Music may not have offered the requested format. |
| AAC High or Opus High sounds the same as Standard | Your account is not Premium, so itag 141/774 is absent and the extension fell back to 140/251. |
| The extension does nothing | Confirm the tab is `https://music.youtube.com` (not the regular YouTube site), then reload the tab after installing. |
| The popup shows no selection | Open the popup once on a YouTube Music tab; the saved preference loads from extension storage. |
| A new version is not active | Click **Reload** on the extension card in `chrome://extensions`, then reload the YouTube Music tab. |

If filtering stops working after a YouTube Music update, open an issue with the browser version and the extension version from `chrome://extensions`.

## Privacy

- No analytics, telemetry, or remote logging.
- No network requests of its own; the extension only reads player responses the page already fetched.
- The only stored data is the selected preference, kept in `chrome.storage.local` and a mirror in the site's `localStorage`.
- Host access is limited to `https://music.youtube.com/*`.

## Development

```bash
npm test          # runs extension/tests/filter.test.js
npm run build     # writes dist/yt-music-codec-picker-<version>.zip and .sha256
npm run verify-version            # package.json and manifest versions must match
npm run verify-version -- v1.0.0  # also require the tag to match
```

There are no runtime or development dependencies, and CI does not run `npm install`.

### Project layout

```
extension/
  manifest.json
  popup.html / popup.js / popup.css   # toolbar UI
  content.js                          # isolated world: storage, reload, page messaging
  inject.js                           # main world: fetch/XHR hooks, response filtering, overrides
  icons/
  tests/filter.test.js                # fallback and capability-override checks
scripts/
  build.js                            # stages runtime files and writes the release zip
  sync-version.js                     # copies package.json version into the manifest
  verify-version.js                   # version/tag parity check
.github/workflows/
  ci.yml                              # tests on pull requests and main
  release.yml                         # publishes a GitHub Release on v* tags
release-notes/                        # hand-written notes for a specific tag
openspec/                             # change proposals and specs
```

### Tests

`extension/tests/filter.test.js` loads `inject.js` with stubbed browser globals and checks every fallback path against a recorded player response. It is plain Node with `assert`; no test runner is required.

## Releasing

Maintainers only.

1. Update `CHANGELOG.md` and add `release-notes/v<version>.md` if the release needs hand-written notes, then commit those files. `npm version` requires a clean working tree.
2. Bump the version everywhere and create the tag:

   ```bash
   npm version minor -m "chore(release): v%s"
   git push --follow-tags
   ```

   npm updates `package.json`, runs `sync-version.js` to update `extension/manifest.json`, commits both, and creates the `v<version>` tag.

3. The `release` workflow runs the tests, verifies the tag matches the manifest, builds `dist/yt-music-codec-picker-<version>.zip` plus its SHA-256 file, checks the archive layout, and publishes the GitHub Release. If the `v<version>` tag already has a release, the workflow replaces its assets.

A version tag that does not match the manifest fails before anything is published.

## License

[MIT](LICENSE)

## Credits

Made by [FerikHelix](https://github.com/FerikHelix).
