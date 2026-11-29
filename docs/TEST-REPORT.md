# Captae 0.2.0 verification — 2026-11-29

The five-view workspace was built and tested against the real Ekko Studio server on macOS Apple Silicon. The bridge protocol and executable retain their own version 0.1.0. The plugin package is version 0.2.0.

| Check | Result |
|---|---|
| SDK manifest and contract harness | Passed |
| JavaScript suite | 67 passed, no skips. Includes 12 locales, 96 operation forms, navigation, previews, task controls, pagination, permission checks, presets and browser link routing. |
| Rust bridge unit tests | 2 passed, no skips. |
| Native integration | Real 18-second source generated a bounded 15-second preview. Pause stopped incoming HTTP bytes and resume completed the download. Covers scope lock, preset safety and shutdown. |
| Real media integration | Actual MP4, MP3, precise trim, concat, platform captions, thumbnails and preview, download pause/resume/cancel, custom two-step recipe, assistant access and restart persistence. |
| Ekko Studio host | Candidate package installed in the user-selected local Studio. Real media tool/RPC calls produced MP4, MP3, preview and SRT. Asset lookup, tag search, invalid input and reload were checked. |
| Browser application | The multi-page workbench loaded, the actual library thumbnail rendered and the video control played the real six-second preview without a decoder error. |

Native release SHA256 `d3865356ca8ca647e959540c1ebc463aa9e4551224e2078b60d2900cc5f6a1c3`. Corresponding upstream source is fixed at `aa60a59af2c083d2f1b176f7d8ef7e244a255f28`. Tests use a generated local-video fixture rather than live third-party services. The included browser companion's route construction was tested. The browser extension was not installed for this verification. Native website sign-in, background capture and external assistant config remain desktop workflows.

Run `npm test`, `npm run test:media` and `node --test engine/engine.test.mjs`. To install and test on a selected Studio, use `CAPTAE_HOST_URL=http://127.0.0.1:8748 npm run test:host`. See [all findings](FINDINGS.md).

## 0.1.0 verification record

## Environment and delivered scope

macOS Apple Silicon, Node25.8.1, Rust1.100.1, FFmpeg/ffprobe9.0.2, yt-dlp2026.03.17, aria2 and Deno installed locally. Official Ekko Studio SDK from the installed0.8.32 application. Final host testing used the user-selected `http://127.0.0.1:8748`, authenticated as its test administrator. No production host source or existing plugin version/enabled state was changed.

Pinned Captae source: `aa60a59af2c083d2f1b176f7d8ef7e244a255f28`.
Final darwin-arm64 engine SHA256:
`6b8a5a318fae1886a4b7885bb9f7d08cdbabc3d1bd6bf8360709defa09542a56`.

## Completed checks

| Check | Result | Evidence |
|---|---|---|
| Official SDK harness and manifest | Pass | `npm run harness:check`; all12 Studio locales |
| JS contract, backend and client behavior | 38 passed /0 skipped | `evidence/unit-tests.log`; includes96 form submissions across12 locales |
| Rust protocol boundaries | 2 passed /0 ignored | `cargo test --manifest-path engine/Cargo.toml --locked`; oversized input recovery and bounded result errors |
| Real native engine integration | 1 integrated test passed /0 skipped | `evidence/engine-tests.log`; all12 upstream agent tools, scoped presets, locking and actual process cancellation |
| Real Node media pipeline | 1 integrated test passed /0 skipped | `evidence/media-tests.log`; real local HTTP, yt-dlp, aria2c, FFmpeg and SQLite |
| Actual Studio plugin installation | Pass | Packed source extracted to a clean folder, installed/enabled through official authenticated plugin API on8748 |
| Actual Studio tools/RPC | Pass | Download tool returns accepted task id; polling reaches done; actual MP4, MP3 and SRT produced; invalid trim returns failure; tag search and reload persistence work |
| Visible browser workflow | Pass for tested operations | Actual page download reaches done; actual selected MP4→MP3 reaches done; subtitle text read through authenticated RPC in the UI |
| Browser file export | Pass in Chrome | Generated SRT saved to the configured Downloads folder;134 bytes, byte-identical to server output |
| Shutdown/cancellation | Pass | Real aria2 child PIDs disappear after request cancellation, stdin EOF and SIGTERM; no false completion |
| Build metadata | Pass | Binary digest matches build.json; source fingerprint recorded; no private build roots in final native executable |

Exported SRT SHA256: `bd5be480833ea83ca3012cb124ecc384f3e50b987970fd1d853245d284ca0970`.
Browser download-event automation did not receive a Blob download event; actual Chrome filesystem evidence was used instead. In-app-browser file saving was not independently confirmed. The client’s multi-chunk byte assembly and UTF-8 text preview are additionally covered by repeatable JSDOM tests.

The deterministic media fixture is a generated6-second160×90 H.264/AAC clip and a local HTML video with two English VTT cues. FFprobe independently checks actual streams and approximately2-second trimmed/4-second concatenated durations; SRT contents and frame files are read back. A missing URL must fail, a throttled download must cancel, and a second identity must see an empty library. This verifies the real media chain without relying on a changing third-party website.

## Limits and remaining observations

- Only the bundled macOS Apple Silicon native engine was machine-tested. Other platforms have source/build instructions but no tested binary.
- No Whisper package/model or cloud AI translation service was installed. Platform captions were tested. No natural-language model selection/automatic assistant planning claim is made; registered tools were invoked through the authenticated real host interface.
- Browser extension sniffing, webpage/site recording, login cookies, live recording and editable presets are not exposed in this first workbench version. Native CLI catalog coverage does not imply those desktop workflows were migrated.
- All discovered issues and uncertainties, with severity/confidence and handling, are retained in `FINDINGS.md`.

## Reproduce

```sh
npm install
npm run harness:check
npm test
npm run test:media
node --test engine/engine.test.mjs
# Explicitly installs/updates only Captae on the chosen local Studio host:
CAPTAE_HOST_URL=http://127.0.0.1:8748 npm run test:host
```

Tests create disposable fixture directories and media; real host tests intentionally retain Captae’s copied test assets and task history so the visible results can be inspected. Temporary HTTP fixtures and isolated host processes are stopped after verification. The delivered package contains code/runtime/licenses only, with no Studio token, user library, model credentials or Wi-Fi settings.
