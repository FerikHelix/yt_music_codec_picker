# YT Music Codec Picker

A Chromium extension (Manifest V3) for `music.youtube.com`. Pick an audio codec and quality tier — AAC or Opus, standard or high — and the YouTube Music web player is made to use it. The choice is saved and applied to every YouTube Music tab.

Everything runs client-side in the page. There is no backend, no build step for the extension itself, and no telemetry.

[![Latest release](https://img.shields.io/github/v/release/FerikHelix/yt_music_codec_picker?sort=semver)](https://github.com/FerikHelix/yt_music_codec_picker/releases/latest)
[![CI](https://github.com/FerikHelix/yt_music_codec_picker/actions/workflows/ci.yml/badge.svg)](https://github.com/FerikHelix/yt_music_codec_picker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## Install

Requires Chrome or Edge 111 or newer, because the extension uses Manifest V3 content scripts with `"world": "MAIN"`.

### From a release (recommended)

1. Download `yt-music-codec-picker-<version>.zip` from the [latest release](https://github.com/FerikHelix/yt_music_codec_picker/releases/latest).
2. Extract the zip to a folder you will keep, for example `Documents\yt-music-codec-picker`.
3. Open `chrome://extensions` (or `edge://extensions`) and turn on **Developer mode**.
4. Click **Load unpacked** and select the extracted folder — the one that contains `manifest.json`.
5. Open or reload <https://music.youtube.com> and pin the extension from the toolbar.

The extension is not listed in a browser store, so updates are manual: download the new zip, extract it over the old folder, then click **Reload** on the extension card. The installed version is shown on that same card.

### From source

```bash
git clone https://github.com/FerikHelix/yt_music_codec_picker.git
```

No build step is needed for development:

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and select the repository's `extension/` folder.
3. Open or reload `https://music.youtube.com`.

Node.js is only needed for the tests and packaging commands.

## Usage

Click the toolbar icon and pick one of five options.

| Option | Stored value | Itag | Codec family | Bitrate | Availability |
|---|---|---|---|---|---|
| Auto | `auto` | — | No filtering | — | Always |
| AAC Standard | `aac-std` | 140 | AAC (`mp4a`, `audio/mp4`) | ~128 kbps | Always |
| AAC High | `aac-high` | 141 | AAC (`mp4a`, `audio/mp4`) | ~256 kbps | Premium |
| Opus Standard | `opus-std` | 251 | Opus (`audio/webm`) | ~160 kbps | Always |
| Opus High | `opus-high` | 774 | Opus (`audio/webm`) | ~256 kbps | Premium |

- **Auto** is the default and leaves YouTube Music in full control.
- The choice is stored in `chrome.storage.local` and survives browser restarts.
- Changing the option reloads every open YouTube Music tab so the new formats apply immediately. This stops playback in those tabs.
- If the selected tier or codec family is not offered, the extension falls back instead of breaking playback:

  | Case | Audio formats kept |
  |---|---|
  | The selected itag is present | Only that itag |
  | The itag is missing, but its codec family is present | Every format of that family |
  | The family is missing too | All audio formats (no filtering) |

- High tiers require YouTube Music Premium. On a free account, itag 141 or 774 is absent and the selection resolves to the same family's Standard tier.
- The popup only sets the preference; the player UI does not report which codec is currently in use.

## How it works

1. **Popup.** `popup.js` saves the selected value as `preference` in `chrome.storage.local`.
2. **Bridge.** `content.js` runs at `document_start` in the isolated world. It reads `preference`, writes it to the page's `localStorage` as `ytMusicCodecPreference`, and posts a `YTMC_PREF` message to the page.
3. **Reload.** When `preference` changes, `content.js` reloads every open YouTube Music tab.
4. **Page hook.** `inject.js` runs at `document_start` in the page's main world. It reads `ytMusicCodecPreference`, then:
   - wraps `window.fetch` and `XMLHttpRequest` and filters responses from `/youtubei/v1/player`
   - replaces `window.ytInitialPlayerResponse` with a getter and setter so the first player response is filtered too
   - overrides `HTMLMediaElement.prototype.canPlayType` and `MediaSource.isTypeSupported`
5. **Filter.** For a non-Auto choice, the filter reads `streamingData.adaptiveFormats` and `streamingData.formats`, leaves video and non-audio entries alone, and keeps audio formats using the table in [Usage](#usage). SABR fields such as `serverAbrStreamingUrl` are never modified.
6. **Capability override.** As a backup, the non-selected codec family is reported as unsupported. This only happens when both families are present in the last player response, so the player is never left with nothing to play.

`inject.js` exposes its helpers on `window.YTMC` for debugging and through `module.exports` for the tests.

## Troubleshooting

| Symptom | What to try |
|---|---|
| The extension does nothing after install | Chrome does not inject content scripts into already-open tabs. Reload the YouTube Music tab. |
| No sound, or playback fails after choosing a tier | Switch to **Auto** and reload. YouTube Music may not have offered the requested format. |
| AAC High or Opus High sounds the same as Standard | Your account is not Premium, so itag 141/774 is absent and the extension fell back to 140/251. |
| Changing the option stops playback in other tabs | Expected: every open YouTube Music tab reloads so the new preference applies. |
| Playback or filtering stops working after a YouTube Music update | The extension depends on YouTube's internal `/youtubei/v1/player` format. Open an issue with your browser version and the extension version. |
| A new version is not active | Click **Reload** on the extension card in `chrome://extensions`, then reload the YouTube Music tab. |

## Privacy

- No analytics, telemetry, or remote logging.
- No network requests of its own; the extension only reads player responses the page already fetched.
- The only stored data is the selected preference: `preference` in `chrome.storage.local` and `ytMusicCodecPreference` in the site's `localStorage`.
- Host access is limited to `https://music.youtube.com/*`.

## Development

| Area | Technology |
|---|---|
| Platform | Chromium extension, Manifest V3, version 1.0.0 |
| Language | Plain JavaScript — no framework, bundler, or runtime packages |
| Storage | `chrome.storage.local`, mirrored into the page's `localStorage` |
| Tests | Node.js script with the built-in `assert` module |
| Specs | OpenSpec (`openspec/`) |

### Commands

```bash
npm test                          # run extension/tests/filter.test.js
npm run build                     # write dist/yt-music-codec-picker-<version>.zip and .sha256
npm run verify-version            # require package.json and manifest versions to match
npm run verify-version -- v1.0.0  # also require the tag to match
```

There are no runtime or development dependencies, so CI does not run `npm install`.

### Project layout

```text
extension/
├── manifest.json                     # MV3 manifest: storage permission, music.youtube.com only
├── popup.html / popup.css / popup.js # Toolbar popup; saves the choice in chrome.storage.local
├── content.js                        # Isolated world: syncs the choice into the page, reloads on change
├── inject.js                         # Main world: fetch/XHR hooks, response filtering, capability overrides
├── icons/                            # 16, 32, 48 and 128 px icons
└── tests/
    ├── filter.test.js                # Fallback and capability-override checks
    └── player-response.fixture.json  # Recorded player response
scripts/
├── build.js                          # Stages runtime files and writes the release zip
├── sync-version.js                   # Copies the package.json version into the manifest
└── verify-version.js                 # Version and tag parity check
.github/workflows/
├── ci.yml                            # Tests on pull requests and pushes to main
└── release.yml                       # Publishes a GitHub Release on v* tags
release-notes/                        # Hand-written notes for a specific tag
openspec/                             # Current spec and archived changes
```

### Testing

```bash
npm test
```

The script loads `inject.js` with fake browser globals and runs it against `player-response.fixture.json`. It covers:

- `auto` keeps all four itags
- an exact tier keeps only that itag (`aac-high` → 141, `opus-std` → 251)
- a missing tier falls back to its codec family (`aac-high` → 140, `opus-high` → 251)
- a missing family keeps all audio formats
- `serverAbrStreamingUrl` is unchanged
- the capability override blocks the other family only when both families exist

It prints `All filter tests passed.` on success.

## Releasing

Maintainers only.

1. Update `CHANGELOG.md` and add `release-notes/v<version>.md` if the release needs hand-written notes, then commit those files. `npm version` requires a clean working tree.
2. Bump the version everywhere and create the tag:

   ```bash
   npm version minor -m "chore(release): v%s"
   git push --follow-tags
   ```

   npm updates `package.json`, runs `sync-version.js` to update `extension/manifest.json`, commits both, and creates the `v<version>` tag.

3. The `release` workflow runs the tests, verifies the tag matches the manifest, builds `dist/yt-music-codec-picker-<version>.zip` plus its SHA-256 file, checks the archive layout, and publishes the GitHub Release. If the tag already has a release, its assets are replaced.

A tag that does not match the manifest fails before anything is published.

## License

[MIT](LICENSE)

## Credits

Made by [FerikHelix](https://github.com/FerikHelix).
