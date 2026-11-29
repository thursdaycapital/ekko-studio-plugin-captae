# Findings and handling

Severity is estimated as P1 high, P2 medium, P3 low; confidence refers to evidence rather than impact. All findings from the implementation review are retained here, including static observations.

## Fixed or guarded; evidence shown per item

| Finding | Severity / confidence | Handling |
|---|---|---|
| Internal transport request ids could be persisted, invalidating the ledger on restart | P1 / high, reproduced | Private in-memory request state; every persisted task is validated |
| Cancel could falsely succeed or race completion into a permanent running state | P2 / high, reproduced | Confirm native acknowledgement; a completed result is never reverted |
| Large history could prevent later completion records being persisted | P2 / high, reproduced | Byte-bounded pruning of older completed records; latest and active tasks retained |
| Eight historical Profiles could permanently exhaust the workspace pool | P2 / high, reproduced | Reclaim idle instances without deleting their data |
| Empty dependency metadata could be shown as ready | P2 / high, reproduced | Require all four required tool checks |
| Closing while async process launch was pending could orphan a process | P2 / high, reproduced | Re-check closure before spawn and terminate registered processes |
| Duplicate full tool text and data could exceed Studio’s 2MB limit | P2 / high, static | Bound native metadata and cap tool text to16KB |
| Native download errors use semantic error fields rather than process exit status | P2 / high, source-verified | Propagate typed native failures; actual404 tested |
| Library returned asset_id, not rawAsset.id; tag/category arguments differed from initial UI assumptions | P2 / high, real media reproduced | Normalize ids and adapt tags/category by actual core contract; real host retested |
| Unfinished upstream MCP queues are not restored | P2 / high, source-verified | Durable plugin ledger marks interruption; no automatic replay |
| Upstream MCP lacks job queries/cancellation | P2 / high, source-verified | Native bridge exposes cancellation/status; plugin exposes durable task queries |
| Default upstream preset destination may leave portable home | P1 / high, source-verified | Native bridge scopes first-run default destinations; public plugin rejects paths and custom presets |
| Malformed upstream library filters silently revert to defaults | P3 / high, source-verified | Strict public schema validation before native calls |
| Non-ASCII subtitle language may hit upstream UTF-8 slicing panic | P2 / medium, static, not independently reproduced | Restrict public language input to ASCII BCP-47; pinned upstream is unmodified |
| Non-object native JSON response could throw in the transport callback | P2 / high, static | Validate the response envelope and close the failed transport |
| Normal read requests did not pass intermediate abort signals | P3 / high, static | Forward signals to the native request and cancellation protocol |
| A retiring plugin instance could persist after close returned | P3 / medium, static | Close awaits the background drain and serialized writes |
| Compiler metadata could expose the build machine’s absolute paths | P3 / high, binary inspection | Standard build path remapping; final release checked for private build roots |
| Artifact client initially interpreted next-offset as current-offset, blocking downloads | P2 / high, protocol comparison | Corrected chunk advancement and tested against actual host artifact response |
| Ready-state notice mixed English status prose with translated UI | P3 / high, real page observed | Use localized readiness/dependency notice; preserve raw errors when unavailable |
| Local .tgz paths are not accepted by the tested Studio installer | P3 / high, host reproduced | Deliver an unpacked-directory ZIP; document installation from extracted folder |
| The first package omitted plugin.harness.json from npm's file allowlist | P2 / high, package dry run | Include the harness config so validation can run on the unpacked package |

## Remaining explicit limits

| Finding | Severity / confidence | User-visible behavior |
|---|---|---|
| Local Whisper and translation model configuration are not installed by this integration | P2 / high | Platform subtitles work; no claim that automatic speech recognition/translation has been validated |
| share_video can succeed without transcript | P2 / high, source-verified | Explicit warning when transcript_source is absent; frames are still actual outputs |
| A second native playlist-selection request may retain the first request’s download origin, making request-based cancellation incomplete | P2 / medium, static, untested | Public plugin does not expose playlist selection and cancels returned choose jobs; explicit native job-action and engine shutdown remain available |
| Original core agent_calls/internal task rows may remain run after a cancelled Future | P3 / high, source-verified | These private native tables are not displayed; authoritative plugin ledger and actual process termination are tested |
| Core stdio supports paths as a local CLI but is not an OS filesystem sandbox | P1 / high, source-verified | Public RPC/tools expose only scoped asset ids, no arbitrary paths/output/command arguments; backend remains trusted Studio code |
| Windows/Linux/Intel macOS builds are not included or machine-tested | P2 / high | First release package is explicitly macOS Apple Silicon; build instructions included |
| Website extraction can break or require authentication | P2 / high | Deterministic local media flow tested; no all-sites claim |
| Browser/desktop-specific capture workflows and editable presets are outside this first plugin version | P3 / high | Scope is declared in README and capability descriptions |
| Browser automation did not emit a Blob download event; in-app-browser disk save was unconfirmed | P3 / medium, observed | Actual Chrome download found and compared byte-for-byte; in-app browser not claimed as verified |
| Browser export buffers files in memory with a512MB limit | P3 / high | Larger files remain accessible by their server path; explicit limit message |
| Newly registered sidebar entries are optional, not automatically shown by Studio | P3 / high, official SDK | Open from plugin center or add through navigation settings |

No host source, existing plugin code, real device firmware, browser cookies or model credentials were modified for this task. Testing on the user-selected host added only Captae and its generated test media/records.

## 0.2.0 follow-up

| Finding | Severity / confidence | Handling |
|---|---|---|
| Simultaneous requests for the ninth workspace created duplicate unmanaged scopes | P1 / high, reproduced | Shared creation promise and serialized eviction with in-use leases |
| Concurrent download submissions could exceed the workspace queue limit | P2 / high, reproduced | Check admission immediately before the durable queue insertion |
| Early request abort could persist a download before acknowledging the request | P2 / high, reproduced | Check cancellation before acceptance, then run accepted work independently |
| Queued assistant tasks could start after the user revoked access | P2 / high, reproduced | Cancel unstarted assistant tasks after revocation. Existing native operations can finish. |
| Saved recipes needed a declared and validated SDK storage schema | P2 / high, code review | Record version, validated steps and timestamps on load and save |
| Frontend tests referenced the single-page layout | P1 / high, reproduced | Exercise the new navigation, media, filters and actions across all locales |
| Expanded asset paths crowded the preview inspector | P3 / high, observed | Show paths on demand in a disclosure control |
| Native bridge dependencies are resolved separately from the upstream desktop app | P2 / high, audit | Include the actual dependency inventory, licenses and retained original notices under licenses/bridge |
| Publication CI runs JavaScript checks. Real macOS media and host testing is local | P3 / high | Separate runtime-test evidence in TEST-REPORT.md |
| A paused native request still has a six-hour overall time limit | P3 / high | Current engine timeout includes paused time. Use retry if the request expires. |
| The Studio companion sends selected links. Desktop site logins and background discovery remain in upstream Captae | P2 / high | Separate browser companion documentation and a desktop workflow link |
