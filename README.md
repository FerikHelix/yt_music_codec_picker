# YT Music Codec Picker

A Chromium extension for [YouTube Music](https://music.youtube.com) that makes the web player use a codec and bitrate tier you choose. The setting is stored locally and applied to every YouTube Music tab.

## Install

1. Download `yt-music-codec-picker-<version>.zip` from the [latest release](https://github.com/FerikHelix/yt_music_codec_picker/releases/latest).
2. Extract it to a folder you want to keep.
3. Open `chrome://extensions` (or `edge://extensions`), enable **Developer mode**, click **Load unpacked**, and select the extracted folder.
4. Reload `https://music.youtube.com` and pick a tier from the toolbar popup.

Requires Chrome or Edge 111 or newer.

The extension is not listed in a browser store. To update, extract a newer zip over the folder and click **Reload** on the extension card. That card also shows the installed version.

### From source

Clone the repository and load the `extension/` folder the same way. No build step is needed for development.

## Usage

| Option | Itag | Codec | Availability |
|---|---|---|---|
| Auto | none | No filtering | Always |
| AAC Standard | 140 | AAC (`mp4a`) | Always |
| AAC High | 141 | AAC (`mp4a`) | Premium |
| Opus Standard | 251 | Opus (`webm`) | Always |
| Opus High | 774 | Opus (`webm`) | Premium |

The choice is saved in `chrome.storage.local` and restored on every page load. Changing it reloads open YouTube Music tabs, which stops playback there.

If the chosen itag is missing, the extension keeps the same codec family. If that family is missing too, it keeps all audio formats, so playback does not break on free accounts or when a tier is not offered.

## How it works

`content.js` runs in the isolated world. It reads the saved preference, mirrors it into the page's `localStorage` as `ytMusicCodecPreference`, and reloads the tab when the preference changes.

`inject.js` runs in the page's main world. It hooks `fetch` and `XMLHttpRequest` for `/youtubei/v1/player`, patches `ytInitialPlayerResponse`, and keeps only matching audio formats in `streamingData.adaptiveFormats` and `streamingData.formats`. Video formats are untouched, and SABR fields such as `serverAbrStreamingUrl` are never modified.

As a fallback, `HTMLMediaElement.prototype.canPlayType` and `MediaSource.isTypeSupported` report the non-selected codec family as unsupported. This only happens while both families are present, so the player is never left with nothing to play.

## Troubleshooting

- **Nothing happens after install.** Reload the YouTube Music tab. Chrome does not inject content scripts into tabs that were already open.
- **No sound after changing the tier.** Switch to Auto. YouTube Music may not have offered that format.
- **High tier sounds like Standard.** The account is not Premium, so itag 141 or 774 is absent and the filter fell back to the standard tier.
- **Filtering stops after a YouTube Music update.** The extension depends on YouTube's internal player response, so it may need an update.

## Development

```bash
npm test                          # run the filter tests
npm run build                     # write dist/yt-music-codec-picker-<version>.zip and .sha256
npm run verify-version            # check package.json and manifest agree
npm run verify-version -- v1.0.0  # also require the tag to match
```

There are no runtime or development dependencies, so CI runs without `npm install`.

```text
extension/                # loaded by Chrome, no build step
  manifest.json
  popup.html / popup.css / popup.js
  content.js              # isolated world: storage, page bridge, reload
  inject.js               # main world: fetch/XHR hooks, filtering, overrides
  icons/
  tests/                  # filter.test.js and a recorded player response
scripts/
  build.js                # stages runtime files and writes the zip
  sync-version.js         # copies the package version into the manifest
  verify-version.js       # version and tag checks
.github/workflows/        # ci.yml and release.yml
release-notes/            # hand-written notes per tag
openspec/                 # specs and change history
```

The tests load `inject.js` with fake browser globals and cover each fallback path against `player-response.fixture.json`.

## Releasing

1. Update `CHANGELOG.md` and add `release-notes/v<version>.md`, then commit. `npm version` requires a clean tree.
2. Bump the version and push the tag:

   ```bash
   npm version minor -m "chore(release): v%s"
   git push --follow-tags
   ```

3. The release workflow runs the tests, checks the tag against `manifest.json`, builds the zip and checksum, and publishes the GitHub Release.

A tag that does not match the manifest fails before anything is published.

## Privacy

The extension makes no network requests, collects no telemetry, and only stores the selected preference in `chrome.storage.local` plus a mirror in the site's `localStorage`. Host access is limited to `https://music.youtube.com/*`.

## License

[MIT](LICENSE)

Made by [FerikHelix](https://github.com/FerikHelix).
