# YT Music Codec Picker

A Chromium browser extension (Manifest V3) for `music.youtube.com`. You pick an audio codec and quality tier (AAC or Opus, standard or high), and the YouTube Music web player is made to use it.

It has no backend and no build step. Everything runs in the page.

---

## Tech stack

| Area | Technology |
|---|---|
| Platform | Chromium extension, Manifest V3, version **0.1.0** |
| Language | Plain JavaScript (no framework, no bundler, no npm packages) |
| Storage | `chrome.storage.local`, mirrored into the page's `localStorage` |
| Tests | Node.js script with the built-in `assert` module |
| Specs | OpenSpec (`openspec/`) |

---

## Prerequisites

- A Chromium browser such as Chrome or Edge. It must support content scripts with `"world": "MAIN"` (Chrome 111 or newer).
- Node.js, only to run the tests.

---

## Getting started

```bash
# 1. Get the code
git clone https://github.com/FerikHelix/yt_music_codec_picker.git
```

Then load it into the browser:

1. Open `chrome://extensions` (or `edge://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.
4. Open or reload `https://music.youtube.com`.
5. Click the toolbar icon and pick a codec and tier.

---

## Configuration

There are no environment variables or build settings. The only setting is the user's choice in the popup.

| Name | Where it comes from | Used for |
|---|---|---|
| `preference` | `chrome.storage.local`, written by the popup | The chosen option. Default `auto`. |
| `ytMusicCodecPreference` | The page's `localStorage` on `music.youtube.com`, written by `content.js` | Lets `inject.js` read the choice synchronously at page start |

### Options

| Popup option | Value | Itag | Codec family |
|---|---|---|---|
| Auto | `auto` | none | No filtering |
| AAC Standard | `aac-std` | 140 | AAC (`mp4a`, `audio/mp4`) |
| AAC High | `aac-high` | 141 | AAC, Premium only |
| Opus Standard | `opus-std` | 251 | Opus (`audio/webm`) |
| Opus High | `opus-high` | 774 | Opus, Premium only |

---

## Commands

| Command | What it does |
|---|---|
| `node extension/tests/filter.test.js` | Run the filter and capability tests |

---

## Project structure

```text
extension/
├── manifest.json          # MV3 manifest: storage permission, music.youtube.com only
├── popup.html             # Popup with the five options
├── popup.css
├── popup.js               # Loads and saves the choice in chrome.storage.local
├── content.js             # Isolated world: syncs the choice into the page and reloads the tab on change
├── inject.js              # Main world: hooks fetch and XHR, patches ytInitialPlayerResponse, overrides codec checks
├── icons/                 # 16, 32, 48 and 128 px icons
└── tests/
    ├── filter.test.js               # Node test script
    └── player-response.fixture.json # Sample player response
openspec/                  # Current spec and archived changes
LICENSE
```

---

## How it works

1. **Popup.** `popup.js` saves the chosen value under `preference` in `chrome.storage.local`.
2. **Bridge.** `content.js` runs at `document_start` in the isolated world. It reads `preference`, writes it to the page's `localStorage` as `ytMusicCodecPreference`, and posts a `YTMC_PREF` message to the page.
3. **Reload.** When `preference` changes, `content.js` in every open YouTube Music tab reloads that tab.
4. **Page hook.** `inject.js` runs at `document_start` in the page's main world. It reads `ytMusicCodecPreference` from `localStorage`, then:
   - wraps `window.fetch` and `XMLHttpRequest` and filters every response from `/youtubei/v1/player`
   - replaces `window.ytInitialPlayerResponse` with a getter and setter, so the first player response is filtered too
   - overrides `HTMLMediaElement.prototype.canPlayType` and `MediaSource.isTypeSupported`
5. **Filter.** For a non-Auto choice, the filter looks at `streamingData.adaptiveFormats` and `streamingData.formats`. Video formats are never removed. For audio formats it picks the first rule that fits:

   | Case | Audio formats kept |
   |---|---|
   | The chosen itag is present | Only that itag |
   | The itag is missing, but its codec family is present | All formats of that family |
   | The family is missing too | All audio formats (no change) |

   `serverAbrStreamingUrl` and the other SABR fields are not touched.
6. **Capability override.** As a backup, the other codec family is reported as "not supported". This only happens when both families are in the last player response, so the player is never left with nothing to play.

`inject.js` also exposes its functions on `window.YTMC` for debugging, and through `module.exports` for the tests.

---

## Testing

```bash
node extension/tests/filter.test.js
```

The script loads `inject.js` with fake browser globals and runs it against `player-response.fixture.json`. It checks:

- `auto` keeps all four itags
- an exact tier keeps only that itag (`aac-high` → 141, `opus-std` → 251)
- a missing tier falls back to its family (`aac-high` → 140, `opus-high` → 251)
- a missing family keeps all audio formats
- `serverAbrStreamingUrl` is unchanged
- the capability override blocks the other family only when both families exist

It prints `All filter tests passed.` on success.

---

## Known issues

- **Reload after you install.** Chrome does not add content scripts to tabs that were already open, so reload YouTube Music once.
- **High tiers need YouTube Music Premium.** Itags 141 and 774 are missing on free accounts. The filter then falls back to the standard tier of the same codec.
- **Every YouTube Music tab reloads** when you change the option, not only the active one. Playback in those tabs stops.
- **It depends on YouTube's internal API.** If YouTube changes the `/youtubei/v1/player` response or moves fully to SABR streaming, the filter may stop having an effect without any error.
- The popup title says "YT Music Codec Selector", while the manifest name is "YT Music Codec Picker".

---

Released under the MIT License (see `LICENSE`).
