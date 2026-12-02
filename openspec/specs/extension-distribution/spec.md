# extension-distribution Specification

## Purpose

Defines how a version of the extension is packaged, releases consistently to users, and is installed without a browser-store listing.

## Requirements

### Requirement: Version identity is consistent
The extension version SHALL be identical in `package.json`, `extension/manifest.json`, and the release tag (with a leading `v`), and no release SHALL be published when they disagree.

#### Scenario: Matching versions
- **WHEN** `package.json` and `extension/manifest.json` both contain `1.0.0` and tag `v1.0.0` is pushed
- **THEN** version verification succeeds and the release proceeds

#### Scenario: Tag does not match the manifest
- **WHEN** tag `v1.0.1` is pushed while the manifest contains `1.0.0`
- **THEN** verification fails, the reason is printed, and no release is created

#### Scenario: Non-semver tag
- **WHEN** a tag such as `v1.0` or `1.0.0` (no leading `v`) is pushed
- **THEN** verification rejects the tag format and no release is created

### Requirement: Release artifact is a self-contained extension package
A release SHALL attach a zip named `yt-music-codec-picker-<version>.zip` whose root contains `manifest.json` and every runtime file the extension needs, and which excludes test files and OS metadata.

#### Scenario: Building the package
- **WHEN** the build runs for version `1.0.0`
- **THEN** it produces `dist/yt-music-codec-picker-1.0.0.zip` with `manifest.json` at the archive root

#### Scenario: Test-only files stay out
- **WHEN** the package is built from a checkout that contains `extension/tests/`
- **THEN** the archive contains no `tests/` directory and no `.DS_Store` or `Thumbs.db` entries

### Requirement: Releases are published automatically from version tags
Pushing a tag matching `v<major>.<minor>.<patch>` SHALL run the test suite and, only on success, create a GitHub Release titled with the tag that contains the zip, its SHA-256 checksum, and release notes.

#### Scenario: Successful release
- **WHEN** a valid version tag is pushed and all tests pass
- **THEN** a GitHub Release is published with the zip, checksum, and notes attached

#### Scenario: Failing tests
- **WHEN** a valid version tag is pushed and any test fails
- **THEN** the job stops before building or publishing

#### Scenario: Re-running a release
- **WHEN** the release workflow runs again for a tag that already has a release
- **THEN** the existing release is updated with the rebuilt artifact instead of the job failing

### Requirement: Users can install from the release without a store
The README SHALL document a download-and-load-unpacked installation path that requires no source checkout, alongside the existing from-source path.

#### Scenario: Installing from a release
- **WHEN** a user downloads the release zip on Chrome or Edge
- **THEN** the documented steps let them extract it and load it as an unpacked extension

#### Scenario: Reporting a bug with a version
- **WHEN** a user files an issue
- **THEN** the README identifies where the installed version is displayed so it can be included
