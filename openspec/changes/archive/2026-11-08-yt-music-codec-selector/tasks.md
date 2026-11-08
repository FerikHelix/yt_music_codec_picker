# Tasks

## 1. Extension scaffolding

- [x] 1.1 Create `extension/` directory with `manifest.json` (MV3, host permission for `https://music.youtube.com/*`, content scripts for isolated + MAIN world at document_start, popup action) and verify manifest passes `chrome://extensions` load
- [x] 1.2 Add placeholder icons and verify extension loads without errors

## 2. Tier mapping and filtering logic

- [x] 2.1 Implement itag tier map (Auto/140/141/251/774) in `inject.js` and verify map covers all popup options
- [x] 2.2 Implement player response filter function (exact itag -> same-family -> all) leaving SABR fields intact and verify with a sample player response fixture
- [x] 2.3 Hook `fetch` and `XMLHttpRequest` for `/youtubei/v1/player` to apply filter and verify filtered response parses in browser
- [x] 2.4 Patch `ytInitialPlayerResponse` setter to filter initial payload and verify initial playback uses selected tier

## 3. Capability override

- [x] 3.1 Override `canPlayType` and `MediaSource.isTypeSupported` to block non-selected codec family and verify override reports blocked family unsupported
- [x] 3.2 Add fallback safety so the only available family is never blocked and verify with a single-family scenario

## 4. Popup and storage

- [x] 4.1 Build popup UI with radio options and verify selection updates `chrome.storage.local`
- [x] 4.2 Implement `content.js` bridge: read storage on load, post preference to `inject.js`, and verify preference reaches main world
- [x] 4.3 Implement tab reload on preference change and verify active music.youtube.com tab reloads

## 5. Integration and manual verification

- [x] 5.1 Manual test on free account: AAC Standard/Opus Standard playback and fallback for High tiers
- [x] 5.2 Manual test on premium account: AAC High and Opus High playback
- [x] 5.3 Verify SABR `serverAbrStreamingUrl` remains intact and playback completes

## Workflow follow-up

- Archive the change after review requirements are satisfied.