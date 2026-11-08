# yt-music-audio-codec-selection Specification

## Purpose

Allows users to choose and persist a preferred audio codec and bitrate tier for YouTube Music web playback, and enforces that preference on music.youtube.com with safe fallback when a tier is unavailable.

## Requirements

### Requirement: User can select and persist an audio preference
The extension SHALL provide a popup with options Auto, AAC Standard, AAC High, Opus Standard, and Opus High, and SHALL persist the selected option in extension storage.

#### Scenario: Selecting a preference
- **WHEN** the user selects an option in the popup
- **THEN** the selection is saved to extension storage

#### Scenario: Preference persists across sessions
- **WHEN** the browser is restarted
- **THEN** the previously saved preference is restored

### Requirement: Preference is applied to YouTube Music tabs
The extension SHALL apply the saved preference to all tabs whose URL is on music.youtube.com, including tabs opened after the preference is saved.

#### Scenario: New tab uses saved preference
- **WHEN** a user opens music.youtube.com with a saved preference
- **THEN** the preference is applied to that tab

### Requirement: Selected codec and tier filters available formats
When a non-Auto preference is set, the extension SHALL filter YouTube Music player responses so only formats matching the selected codec and tier remain, falling back to the same codec family's available tier if the exact tier is absent, and to any audio format if no matching family format exists.

#### Scenario: Exact tier available
- **WHEN** the selected tier's itag is present in the player response
- **THEN** only formats with that itag remain

#### Scenario: Selected tier unavailable
- **WHEN** the selected tier's itag is absent but another tier of the same codec exists
- **THEN** formats of the same codec family remain and the other codec family is removed

#### Scenario: Selected codec family unavailable
- **WHEN** no format of the selected codec family exists
- **THEN** all audio formats remain unchanged

### Requirement: Capability override backs up filtering
The extension SHALL override `canPlayType` and `MediaSource.isTypeSupported` on music.youtube.com so the non-selected codec family is reported unsupported, while never reporting the only available audio family as unsupported.

#### Scenario: Non-selected family blocked
- **WHEN** a non-Auto preference is active and both codec families are available
- **THEN** the non-selected codec family reports as unsupported

#### Scenario: Fallback safety
- **WHEN** only one audio codec family is available
- **THEN** that family is not blocked

### Requirement: Auto-reload on preference change
The extension SHALL reload active YouTube Music tabs when the preference changes.

#### Scenario: Preference changed
- **WHEN** the user changes the preference in the popup
- **THEN** active music.youtube.com tabs reload

### Requirement: SABR streaming URL preserved
The extension SHALL NOT remove or modify `serverAbrStreamingUrl` or other SABR-related fields in player responses.

#### Scenario: SABR URL intact
- **WHEN** filtering player response formats
- **THEN** `serverAbrStreamingUrl` remains unchanged