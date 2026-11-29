# Third-party notices

This integration and its native bridge are AGPL-3.0-or-later. Copyright 2026 the Captae Studio integration contributors. The full corresponding source of this integration is included in this package.

Captae core 0.3.0, commit aa60a59af2c083d2f1b176f7d8ef7e244a255f28, is copyright its upstream contributors and AGPL-3.0-or-later. Its complete pinned source, LICENSE, notices and dependency-license texts are retained under vendor/Captae. This plugin links captae-core without the desktop feature; the Tauri UI and original browser extension are source only, not built into its runtime.

The Ekko Studio plugin SDK, harness and distributed host-development guides retain their MIT license: sdk/LICENSE, sdk/NOTICE, docs/SDK-LICENSE and docs/SDK-NOTICE.

The bridge uses the exact dependencies in engine/Cargo.lock. The dependency inventory and original license/notice texts for the shipped macOS arm64 executable are in licenses/bridge/. The separate upstream desktop dependency inventory is in vendor/Captae/licenses/rust-crates.md. No Rust dependency source has been modified. The native bridge adds no proprietary library dependency.

FFmpeg/ffprobe, yt-dlp, aria2 and Deno are external system-installed executables. Their binary files are not distributed in this package. Upstream desktop-distribution notices under vendor/Captae describe its own bundles and do not imply those bundles are included here.

The workbench client and film/capture icon are newly authored for this integration; they do not copy upstream UI assets. Source-only upstream demo images, fonts and other artwork retain their notices under vendor/Captae/licenses and their original source directories.
