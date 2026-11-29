# Plugin data contract

`contracts/plugin.json` is the runtime contract, authored in `lib/schema.mjs`. Every RPC input/output, tool input/output and task/ledger record is validated through the shipped SDK harness.

## RPC

- `status(null)` checks the native engine and all four required media tools; an empty dependency list is unavailable, not ready.
- `library({q?,type?,limit?,offset?})` searches current library content, with its native media type filter. It returns `items`, the matching `count`, and whether another page exists. `limit` defaults to 30 and caps at 100.
- `asset({assetId})` reads native metadata for a single asset. `asset-file({assetId,kind,offset?})` reads a real thumbnail, original file or bounded video preview. The preview has a 15-second, 480-pixel height and 8 MiB limit.
- `probe({url})` reads metadata and available qualities. It returns selected title, site, duration and size fields. It does not add a task or forward extractor URLs.
- `categories(null)` lists category names and counts.
- `start({kind,args})` validates the operation-specific model and durably queues a task before returning `{id}`. It does not claim media completion. Jobs continue if the page is closed.
- `jobs(null)` and `details({id})` report queued, running, paused, done, failed, cancelled or interrupted. The list includes brief results and native download progress when available. Details include actual output files. `origin` records whether the action began in the workbench or from an assistant tool.
- `cancel({id})` confirms native cancellation when a request is active. An already completed or refused cancellation returns `{ok:false}`. It never rewinds completion back to running.
- `task-action({id,action})` controls a queued or active download with pause/resume/cancel, or retries a failed, interrupted or cancelled task as a fresh task. Running threads and their native identifiers remain private to the workbench.
- `artifact({taskId,path,offset?})` serves at most 256 KiB of a completed or recorded partial output as base64. The exact path must be in that task’s artifacts list, stay inside the identity workspace after realpath and reference a regular file. `offset` is the next byte position, and `eof` marks the end.
- `preferences(null)` and `save-preferences(...)` read/write the full set of format, resolution, parallel limit and assistant access. Defaults are MP4, best, 2 and enabled. The assistant permission is checked on each call.
- `presets(null)` shows native recipes and user recipes. `save-preset({name,steps})` creates or replaces a named recipe, and `delete-preset({name})` removes a user recipe. Up to 20 user recipes and five steps per recipe are allowed. `preset_run` accepts exactly one asset id or one URL.

## Operations

Download accepts credential-free HTTP(S) URLs, declared formats and maximum resolution. Processing accepts only asset ids from the scoped library. No public tool accepts arbitrary local paths, output directories, executable arguments, browser cookies, credentials or caller identity. Trim validates the timestamp format and increasing time bounds. Language codes are validated as ASCII BCP-47 before reaching the upstream subtitle parser.

Tag accepts one `tag` string and maps to upstream `tags:[tag]`. Category accepts a name and creates it if needed; empty string clears it. Concatenation retains the caller’s supplied selection order. Playlist-selection, live recording and advanced custom presets are not exposed by this version.

`share_video` is allowed to produce frames without a transcript upstream. The plugin adds an explicit warning when `transcript_source` is absent and does not claim speech recognition succeeded.

## Storage and lifecycle

The trustworthy caller is `run.identity`, never request fields. Its numeric userId and nonempty Profile are hashed together with SHA-256 for the filesystem namespace. No global configuration or frontend storage is used for per-user data.

Ledger version1 is atomically renamed after serialized writes. Transport request ids are kept only in memory. On restart unfinished tasks become interrupted and are not replayed. Optional `truncated` defaults to false for the original version1 ledger; this records pruning of completed history. Up to200 records and approximately4MB are retained. The most recent record and active jobs are preserved.

Each identity has a queue with at most 24 active jobs. Consecutive downloads can run with a user limit of 1 to 4. Other processing runs serially, and idle native workspaces are reclaimed. Plugin close stops children and records unfinished tasks as interrupted. RPC cancellation reaches native reads, and accepted jobs run under the plugin's lifetime.

Tool calls use the same handlers. Mutating tools return accepted task ids, read-only tools are explicitly marked. Plain tool text is capped at16KB, with bounded structured data delivered separately to stay within Studio’s2MB channel.
