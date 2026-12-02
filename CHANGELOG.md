# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-02

### Added

- Preference selector with five options: Auto, AAC Standard, AAC High, Opus Standard, and Opus High.
- Persisted preference in `chrome.storage.local`, restored on every page load and applied to newly opened tabs.
- Main-world filtering of `/youtubei/v1/player` responses and `ytInitialPlayerResponse`, keeping only formats for the selected codec and tier.
- Safe fallback chain: exact tier, then the same codec family, then all audio formats when the selected family is absent.
- `HTMLMediaElement.prototype.canPlayType` and `MediaSource.isTypeSupported` overrides that report the non-selected codec family as unsupported, without blocking the only available family.
- Automatic reload of open YouTube Music tabs when the preference changes.
- Card-based popup grouped by codec family, with itag labels, Premium badges, selected/hover/focus states, and dark mode support.
- Visible author credit linking to the maintainer's GitHub profile in the popup and manifest metadata.
- Automated release pipeline that builds `yt-music-codec-picker-<version>.zip`, publishes a SHA-256 checksum, and attaches both to a tag-driven GitHub Release.
- `CHANGELOG.md`, per-release notes, and install-from-release documentation.

### Changed

- Extension metadata now reports version `1.0.0` and points `homepage_url` at the repository.

### Notes

- Tiers 141 (AAC High) and 774 (Opus High) are premium-only; when absent, the extension falls back to the same codec family instead of breaking playback.
- SABR `serverAbrStreamingUrl` and related fields are left untouched.

[Unreleased]: https://github.com/FerikHelix/yt_music_codec_picker/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/FerikHelix/yt_music_codec_picker/releases/tag/v1.0.0
