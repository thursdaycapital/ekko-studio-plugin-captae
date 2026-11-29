# Captae engine protocol v1

Run `runtime/<platform>-<arch>/captae-engine --home <absolute scoped directory>`.
The plugin derives this directory from trusted Studio user/profile identity. Each home has an exclusive process lock.
The engine opens only this portable Captae library and does not register browser native hosts.
Browser cookie access is always disabled, including legacy scoped settings that previously enabled cookiesFromBrowser.

stdin/stdout use UTF-8 NDJSON, one JSON object per line. Replies may arrive out of order.
An id is a nonempty string of at most 128 UTF-8 bytes, or a safe JSON integer; it must be unique among active requests.
The maximum input line is 1 MiB, output response 4 MiB, concurrent requests 64.
Oversized input is drained through its newline; the next request is still processed.
Errors are `{ "id": ..., "error": { "code": "...", "message": "..." } }`, never successful results containing an error.
Raw upstream agent errors retain their machine code and user-facing message. Huge results return RESULT_TOO_LARGE.
Images are local file paths; this protocol never embeds MCP image base64.

```json
{"id":"s1","method":"status","params":{}}
{"id":"c1","method":"catalog","params":{}}
{"id":"d1","method":"call","params":{"name":"download","args":{"url":"https://example.com/video.mp4","wait":true}}}
{"id":"q1","method":"call","params":{"name":"library_query","args":{"type":"video","limit":20}}}
{"id":"p1","method":"probe","params":{"url":"https://example.com/video.mp4"}}
{"id":"j1","method":"jobs","params":{}}
{"id":"a1","method":"job-action","params":{"id":1,"action":"pause"}}
{"id":"x1","method":"cancel-request","params":{"id":"d1"}}
{"id":"asset1","method":"asset","params":{"id":1}}
{"id":"library1","method":"library","params":{"type":"video","limit":40,"offset":0}}
{"id":"preview1","method":"preview","params":{"asset_id":1}}
{"id":"presets1","method":"safe-preset-list","params":{}}
{"id":"preset1","method":"safe-preset-run","params":{"name":"参考片段","asset_id":1}}
{"id":"limit1","method":"set-download-limit","params":{"limit":2}}
```

- status returns home, bridge version, upstreamVersion, upstreamCommit, protocolVersion, dependencies, limits, queueRestored=false, and whisper={installed,model,modelReady,canInstall:false}. Dependencies include yt-dlp, ffmpeg, ffprobe, aria2c, JS runtime and faster-whisper availability and resolved paths. This bridge does not install Whisper.
- catalog returns `{tools:[{name,title,description,inputSchema,readOnly}]}` directly from the pinned core's 12 agent definitions. The build writes the same result to engine/catalog.json.
- call returns the upstream agent tool's JSON as result. All path/asset_id and media behavior match that catalog.
- jobs returns `{jobs:[...],summaries:[...]}` with each original job's latest 40 log entries, plus origin/requestId. Each summary has id, origin, requestId, state, phase, pct (0–100 or null when unknown), bytesTotal, bytesDownloaded, speedBytesPerSecond, etaSeconds (integer or null), assetId, title and url. Origin is `agent:Ekko Studio s:<string NDJSON request id>`, or `agent:Ekko Studio n:<numeric id>`; requestId restores that original id. Upstream size/got are MB and speed is MB/s, converted by 1,000,000 for summaries. Job IDs belong to this process, while library asset IDs survive restarts.
- job-action accepts a positive job id and pause/resume/cancel/retry. Result is `{id,action,job}`; cancel removes the job, so job is null. Unsupported state/action combinations retain upstream behavior.
- probe returns the core's ProbeInfo JSON without downloading the media.
- cancel-request returns `{id,cancelled:boolean}`. An active target receives CANCELLED; dropped media futures terminate owned subprocess trees, and download jobs created by that request are cancelled. Already completed asynchronous downloads use job-action instead.
- asset accepts only a positive scoped library id, and returns the original Asset structure: id, type, title, desc, url, page, src, uploader, path, fmt, width, height, durS, bytes, thumb, tags, created_at, parent_id, has_transcript, live, category_id, category_by, ai_tags, res, dur, size, when, day, exists. Missing legacy thumbnails may be regenerated inside scoped thumbs using the core thumbnail function. A database entry can remain visible when its original file is missing; exists reflects that state.
- library uses the core query filters (including q, type, limit, offset and category), rejects malformed values, caps limit to 1–200, and returns `{items:Asset[],count}`.
- preview accepts only asset_id of an existing scoped video file. It returns `{path,mime:"video/mp4",duration,width,height,bytes,maxHeight:480,maxDuration:15}`. The fixed H.264/AAC preview is at most 15 seconds, 854×480 and 8 MiB, cached under scoped data/previews by source size/mtime. Generation has a 120-second timeout, is cancellable and never imports another library item. No arbitrary input/output paths or FFmpeg arguments are accepted.
- safe-preset-list returns `{items:[{name,steps,available,reason?}]}`, including all three original defaults regardless of the AI-only agent flag. Unknown steps, outside-scope/missing explicit move destinations and missing dependencies are marked unavailable with a reason. Transcription requires both the existing faster-whisper runtime and model; this action never installs or downloads either.
- safe-preset-run accepts only name plus exactly one url or asset_id, and returns the core preset result `{output,asset_id,outputs?}`. It validates the stored preset again, validates existing media paths against this home, and executes the core workflow. No path, output, command or custom step is accepted. This manual workbench method can run the safe reference-clip default whose agent flag is false.
- set-download-limit accepts only an integer limit from 1 to 4 and returns `{ok:true}` after patching only the scoped concurrency setting. New homes default to 2.

Closing stdin, SIGINT, SIGTERM or SIGHUP cancels outstanding requests and unfinished downloads, kills remaining tracked external process trees and cleans partial processing outputs. Completed media and the library are preserved. The process does not restore unfinished queues after a restart.

First initialization disables engine/app automatic updates, clipboard, AI automatic categorization, browser cookies and advanced arguments, and enables agent access. Default presets retain the upstream names and steps, with their move destinations explicitly set inside the scoped Movies/Documents directories. Subsequent starts preserve scoped settings and presets. Tools are resolved from explicitly configured paths, adjacent binaries, or system PATH/Homebrew. The faster-whisper Python environment must be provisioned separately. Invoking Whisper or an automatic fallback can download its model into scoped data/models (the upstream default small model is about 484 MB). Translation needs separately configured model settings. This bridge does not install Python packages or external media tools.

Build with `node scripts/build-engine.mjs`. CAPTAE_CARGO selects cargo, CAPTAE_TARGET_DIR selects an external target directory. Cross builds additionally require CAPTAE_RUST_TARGET, CAPTAE_BUILD_PLATFORM (darwin/linux/win32) and CAPTAE_BUILD_ARCH (arm64/x64). Catalog generation runs on native builds only.
