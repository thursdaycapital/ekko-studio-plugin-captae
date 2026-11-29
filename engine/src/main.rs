//! Each process owns one trusted Studio user/profile's portable home.
//! stdout is exclusively bounded NDJSON; diagnostics go to stderr.

use anyhow::{bail, Context, Result};
use captae_core::{agent, tools, Core, JobAction, Options, Paths, Settings};
use futures_util::FutureExt;
use serde::Deserialize;
use serde_json::{json, Value};
use std::collections::{BTreeMap, HashMap};
use std::fs::{File, OpenOptions};
use std::io;
use std::panic::AssertUnwindSafe;
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tokio::io::{AsyncBufRead, AsyncBufReadExt, AsyncWriteExt, BufReader};
use tokio::sync::mpsc;
use tokio::task::JoinSet;
use tokio_util::sync::CancellationToken;

mod workspace;

const UPSTREAM_COMMIT: &str = "aa60a59af2c083d2f1b176f7d8ef7e244a255f28";
const MAX_INPUT: usize = 1024 * 1024;
const MAX_OUTPUT: usize = 4 * 1024 * 1024;
const MAX_IN_FLIGHT: usize = 64;
const MAX_ERROR_CHARS: usize = 16_000;

type Active = Arc<Mutex<HashMap<String, CancellationToken>>>;

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct Request {
    id: Value,
    method: String,
    #[serde(default = "empty_object")]
    params: Value,
}

fn empty_object() -> Value { json!({}) }

#[derive(Debug)]
struct RpcError { code: String, message: String }

impl RpcError {
    fn new(code: &str, message: impl Into<String>) -> Self {
        Self { code: code.into(), message: message.into() }
    }
    fn upstream(error: anyhow::Error) -> Self {
        let v = agent::error_json(&error);
        Self::new(v["error"].as_str().unwrap_or("FAILED"), v["message"].as_str().unwrap_or("Captae operation failed"))
    }
}

type RpcResult = std::result::Result<Value, RpcError>;

fn id_key(id: &Value) -> Option<String> {
    match id {
        Value::String(s) if !s.is_empty() && s.len() <= 128 => Some(format!("s:{s}")),
        Value::Number(n) if n.as_i64().is_some_and(|i| i.unsigned_abs() <= 9_007_199_254_740_991) => Some(format!("n:{n}")),
        _ => None,
    }
}

fn response(id: Value, result: RpcResult) -> String {
    let value = match result {
        Ok(v) => json!({"id": id, "result": v}),
        Err(e) => json!({"id": id, "error": {"code": e.code, "message": e.message.chars().take(MAX_ERROR_CHARS).collect::<String>()}}),
    };
    let line = serde_json::to_string(&value).expect("JSON values serialize");
    if line.len() > MAX_OUTPUT {
        serde_json::to_string(&json!({"id": value["id"], "error": {"code": "RESULT_TOO_LARGE", "message": "Result exceeds the 4 MiB protocol limit; use a smaller query or inspect generated files directly"}})).unwrap()
    } else { line }
}

enum Frame { Eof, Data(Vec<u8>), Oversized }

/// Bound memory before parsing, and drain an oversized frame through its newline.
async fn read_frame<R: AsyncBufRead + Unpin>(input: &mut R) -> io::Result<Frame> {
    let mut line = Vec::new();
    let mut oversized = false;
    loop {
        let buf = input.fill_buf().await?;
        if buf.is_empty() {
            return Ok(if oversized { Frame::Oversized } else if line.is_empty() { Frame::Eof } else { Frame::Data(line) });
        }
        let end = buf.iter().position(|b| *b == b'\n');
        let count = end.unwrap_or(buf.len());
        if !oversized {
            if line.len() + count > MAX_INPUT { oversized = true; line.clear(); }
            else { line.extend_from_slice(&buf[..count]); }
        }
        input.consume(count + usize::from(end.is_some()));
        if end.is_some() { return Ok(if oversized { Frame::Oversized } else { Frame::Data(line) }); }
    }
}

fn home_arg() -> Result<PathBuf> {
    let mut args = std::env::args_os().skip(1);
    if args.next().as_deref() != Some(std::ffi::OsStr::new("--home")) {
        bail!("usage: captae-engine --home <absolute scoped directory>");
    }
    let home = PathBuf::from(args.next().context("--home requires a directory")?);
    if args.next().is_some() || !home.is_absolute() || home.parent().is_none() {
        bail!("--home must be an absolute scoped directory; no other arguments are accepted");
    }
    std::fs::create_dir_all(&home)?;
    Ok(home.canonicalize()?)
}

fn lock_home(paths: &Paths) -> Result<File> {
    paths.ensure()?;
    let mut options = OpenOptions::new();
    options.read(true).write(true).create(true);
    #[cfg(unix)]
    { use std::os::unix::fs::OpenOptionsExt; options.mode(0o600); }
    let file = options.open(paths.data.join("engine.lock"))?;
    file.try_lock().context("another captae-engine already owns this scoped home")?;
    Ok(file)
}

fn catalog() -> Value {
    json!({"tools": agent::TOOLS.iter().map(|t| json!({
        "name": t.name, "title": captae_core::i18n::dynamic(t.label),
        "description": t.description, "inputSchema": (t.schema)(), "readOnly": t.read_only
    })).collect::<Vec<_>>()})
}

fn string<'a>(p: &'a Value, key: &str) -> std::result::Result<&'a str, RpcError> {
    p.get(key).and_then(Value::as_str).filter(|s| !s.trim().is_empty())
        .ok_or_else(|| RpcError::new("BAD_ARGS", format!("{key} must be a nonempty string")))
}

async fn dispatch(core: &Core, workspace: &workspace::Workspace, home: &std::path::Path, client: &str, method: &str, p: &Value) -> RpcResult {
    core.reload_settings();
    // This plugin never uses a user's browser cookies, including a legacy
    // scoped settings file that enabled them before this bridge was started.
    if !core.settings().cookies_from_browser.is_empty() {
        core.patch_settings(&json!({"cookiesFromBrowser": ""})).map_err(RpcError::upstream)?;
    }
    match method {
        "status" => {
            let tb = core.toolbox();
            let mut deps = tokio::time::timeout(Duration::from_secs(30), tb.status()).await
                .map_err(|_| RpcError::new("DEPENDENCY_TIMEOUT", "Dependency checks exceeded 30 seconds"))?;
            let path = tb.path(tools::Tool::Ffprobe).ok();
            let version = if let Ok(mut cmd) = tb.command(tools::Tool::Ffprobe) {
                tokio::time::timeout(Duration::from_secs(10), tools::output(cmd.arg("-version"))).await.ok()
                    .and_then(|r| r.ok()).filter(|o| o.status.success())
                    .map(|o| String::from_utf8_lossy(&o.stdout).lines().next().unwrap_or("").trim().to_string())
            } else { None };
            deps.push(tools::DepStatus { key: "ffprobe", ok: version.is_some(), version, path, source: None });
            let whisper_installed = deps.iter().any(|d| d.key == "whisper" && d.ok);
            let settings = core.settings();
            let dependencies: Vec<Value> = deps.into_iter().map(|d| json!({
                "name": match d.key { "ytdlp" => "yt-dlp", "aria2" => "aria2c", "whisper" => "faster-whisper", name => name },
                "available": d.ok, "version": d.version, "path": d.path, "source": d.source
            })).collect();
            Ok(json!({"home": home, "version": env!("CARGO_PKG_VERSION"), "upstreamVersion": "0.3.0", "upstreamCommit": UPSTREAM_COMMIT,
                "protocolVersion": 1, "dependencies": dependencies,
                "limits": {"inputBytes": MAX_INPUT, "outputBytes": MAX_OUTPUT, "inFlight": MAX_IN_FLIGHT},
                "queueRestored": false,
                "whisper": {"installed": whisper_installed, "model": settings.whisper_model,
                    "modelReady": core.whisper_model_ready(&settings.whisper_model), "canInstall": false}}))
        }
        "catalog" => Ok(catalog()),
        "call" => {
            let name = string(p, "name")?;
            if !agent::TOOLS.iter().any(|t| t.name == name) { return Err(RpcError::new("UNKNOWN_TOOL", format!("Unknown Captae tool: {name}"))); }
            let args = p.get("args").cloned().unwrap_or_else(empty_object);
            if !args.is_object() { return Err(RpcError::new("BAD_ARGS", "args must be an object")); }
            // Upstream silently resets malformed library filters. Reject them here.
            if name == "library_query" {
                serde_json::from_value::<captae_core::library::Query>(args.clone())
                    .map_err(|e| RpcError::new("BAD_ARGS", format!("Invalid library query: {e}")))?;
            }
            agent::call(core, client, name, args).await.map_err(RpcError::upstream)
        }
        "asset" => workspace.asset(p).await,
        "library" => workspace.library(p),
        "preview" => workspace.preview(p).await,
        "safe-preset-list" => workspace.presets(p).await,
        "safe-preset-run" => workspace.run_preset(p, client).await,
        "jobs" => Ok(workspace::jobs(core.jobs())),
        "set-download-limit" => {
            if p.as_object().is_none_or(|map| map.len() != 1 || !map.contains_key("limit")) {
                return Err(RpcError::new("BAD_ARGS", "Only limit is accepted"));
            }
            let limit = p["limit"].as_u64().filter(|n| (1..=4).contains(n))
                .ok_or_else(|| RpcError::new("BAD_ARGS", "limit must be an integer from 1 to 4"))?;
            core.patch_settings(&json!({"concurrency": limit})).map_err(RpcError::upstream)?;
            Ok(json!({"ok": true}))
        }
        "job-action" => {
            let id = p.get("id").and_then(Value::as_u64).filter(|id| *id > 0)
                .ok_or_else(|| RpcError::new("BAD_ARGS", "id must be a positive job integer"))?;
            let action = string(p, "action")?;
            let operation = match action {
                "pause" => JobAction::Pause, "resume" => JobAction::Resume,
                "cancel" => JobAction::Cancel, "retry" => JobAction::Retry,
                _ => return Err(RpcError::new("BAD_ARGS", "action must be pause, resume, cancel or retry")),
            };
            core.act(id, operation).map_err(RpcError::upstream)?;
            Ok(json!({"id": id, "action": action, "job": core.job(id)}))
        }
        "probe" => {
            let url = string(p, "url")?;
            if captae_core::detect::detect(url).is_none() { return Err(RpcError::new("BAD_ARGS", "url must be an HTTP or HTTPS media URL")); }
            let info = captae_core::probe::probe(&core.toolbox(), &core.http(), url, &BTreeMap::new()).await.map_err(RpcError::upstream)?;
            serde_json::to_value(info).map_err(|e| RpcError::new("SERIALIZE_FAILED", e.to_string()))
        }
        _ => Err(RpcError::new("METHOD_NOT_FOUND", format!("Unknown method: {method}"))),
    }
}

fn cancel_owned_jobs(core: &Core, client: &str) {
    let origin = format!("agent:{client}");
    for job in core.jobs().into_iter().filter(|j| j.req.origin.as_deref() == Some(origin.as_str()) && j.state.is_active()) {
        let _ = core.act(job.id, JobAction::Cancel);
    }
}

async fn shutdown_signal() {
    #[cfg(unix)]
    {
        use tokio::signal::unix::{signal, SignalKind};
        let mut term = signal(SignalKind::terminate()).expect("SIGTERM handler");
        let mut hup = signal(SignalKind::hangup()).expect("SIGHUP handler");
        tokio::select! { _ = tokio::signal::ctrl_c() => {}, _ = term.recv() => {}, _ = hup.recv() => {} }
    }
    #[cfg(not(unix))]
    { let _ = tokio::signal::ctrl_c().await; }
}

async fn run() -> Result<()> {
    let home = home_arg()?;
    let paths = Paths::portable(&home);
    let _lock = lock_home(&paths)?;
    if !paths.settings().exists() {
        Settings { concurrency: 2, clipboard: false, auto_update: false, app_auto_update: false, ai_auto_categorize: false,
            ai_send_covers: false, mcp_on: true, adv: false, cookies_from_browser: String::new(),
            ..Settings::default() }.save(&paths.settings())?;
    }
    let mut existing_settings = Settings::load(&paths.settings());
    if !existing_settings.cookies_from_browser.is_empty() {
        existing_settings.cookies_from_browser.clear();
        existing_settings.save(&paths.settings())?;
    }
    let sidecar_dir = std::env::current_exe().ok().and_then(|p| p.parent().map(std::path::Path::to_path_buf));
    let core = Core::open(Options { paths, sidecar_dir, restore: false }).await?;
    if !core.paths.presets().exists() {
        // Upstream default "Move to" steps use the OS user's real Documents /
        // Movies directories. Portable plugin defaults must stay in this scope.
        let mut presets = core.presets();
        for preset in &mut presets {
            let base = if preset.steps.iter().any(|step| step.contains("文稿")) { &core.paths.documents } else { &core.paths.movies };
            preset.dir = Some(base.join("Presets").join(captae_core::util::safe_name(&preset.name)));
        }
        core.set_presets(presets)?;
    }
    let workspace = Arc::new(workspace::Workspace::new(core.clone(), home.clone()));
    let active: Active = Arc::new(Mutex::new(HashMap::new()));
    let stop = CancellationToken::new();
    let (tx, mut rx) = mpsc::channel::<String>(MAX_IN_FLIGHT);
    let writer_stop = stop.clone();
    let writer = tokio::spawn(async move {
        let mut out = tokio::io::stdout();
        while let Some(mut line) = rx.recv().await {
            line.push('\n');
            if out.write_all(line.as_bytes()).await.is_err() || out.flush().await.is_err() {
                writer_stop.cancel(); break;
            }
        }
    });
    let mut input = BufReader::new(tokio::io::stdin());
    let mut requests = JoinSet::new();
    let signal = shutdown_signal();
    tokio::pin!(signal);
    loop {
        let frame = tokio::select! {
            _ = &mut signal => break,
            _ = stop.cancelled() => break,
            f = read_frame(&mut input) => f?,
        };
        let bytes = match frame {
            Frame::Eof => break,
            Frame::Oversized => { let _ = tx.send(response(Value::Null, Err(RpcError::new("INPUT_TOO_LARGE", "Input exceeds 1 MiB")))).await; continue; },
            Frame::Data(b) if b.iter().all(u8::is_ascii_whitespace) => continue,
            Frame::Data(b) => b,
        };
        let raw: Value = match serde_json::from_slice(&bytes) {
            Ok(v) => v,
            Err(e) => { let _ = tx.send(response(Value::Null, Err(RpcError::new("PARSE_ERROR", e.to_string())))).await; continue; },
        };
        let id = raw.get("id").cloned().filter(|v| id_key(v).is_some()).unwrap_or(Value::Null);
        let request: Request = match serde_json::from_value::<Request>(raw) {
            Ok(r) if id_key(&r.id).is_some() && r.params.is_object() => r,
            _ => { let _ = tx.send(response(id, Err(RpcError::new("INVALID_REQUEST", "Expected {id:string|safe integer, method:string, params:object}")))).await; continue; },
        };
        let key = id_key(&request.id).unwrap();
        if request.method == "cancel-request" {
            let result = match request.params.get("id").and_then(id_key) {
                Some(target) => {
                    let token = active.lock().unwrap().get(&target).cloned();
                    if let Some(t) = &token { t.cancel(); }
                    Ok(json!({"id": request.params["id"], "cancelled": token.is_some()}))
                }
                None => Err(RpcError::new("BAD_ARGS", "id must identify an active request")),
            };
            let _ = tx.send(response(request.id, result)).await;
            continue;
        }
        let token = CancellationToken::new();
        let admission = {
            let mut map = active.lock().unwrap();
            if map.contains_key(&key) { Err(RpcError::new("DUPLICATE_ID", "Request id is already active")) }
            else if map.len() >= MAX_IN_FLIGHT { Err(RpcError::new("BUSY", "At most 64 requests may be active")) }
            else { map.insert(key.clone(), token.clone()); Ok(()) }
        };
        if let Err(error) = admission { let _ = tx.send(response(request.id, Err(error))).await; continue; }
        let (core, workspace, home, active, tx) = (core.clone(), workspace.clone(), home.clone(), active.clone(), tx.clone());
        requests.spawn(async move {
            let client = format!("Ekko Studio {key}");
            let work = AssertUnwindSafe(dispatch(&core, &workspace, &home, &client, &request.method, &request.params)).catch_unwind();
            let result = tokio::select! {
                biased;
                _ = token.cancelled() => {
                    cancel_owned_jobs(&core, &client);
                    Err(RpcError::new("CANCELLED", "Request cancelled"))
                },
                r = work => r.unwrap_or_else(|_| Err(RpcError::new("ENGINE_PANIC", "Captae operation panicked"))),
            };
            active.lock().unwrap().remove(&key);
            let _ = tx.send(response(request.id, result)).await;
        });
        // Reap completed tasks without serializing active requests.
        while requests.try_join_next().is_some() {}
    }
    for token in active.lock().unwrap().values() { token.cancel(); }
    for job in core.jobs().into_iter().filter(|j| j.state.is_active()) { let _ = core.act(job.id, JobAction::Cancel); }
    let _ = tokio::time::timeout(Duration::from_secs(5), async { while requests.join_next().await.is_some() {} }).await;
    requests.abort_all();
    tools::kill_all();
    drop(tx);
    let _ = tokio::time::timeout(Duration::from_secs(2), writer).await;
    Ok(())
}

fn main() {
    let runtime = tokio::runtime::Builder::new_multi_thread().enable_all().build().expect("Tokio runtime");
    let result = runtime.block_on(run());
    // Tokio stdin uses a blocking reader that cannot be cancelled while its pipe
    // stays open. Bound runtime shutdown so SIGTERM does not wait for that pipe.
    runtime.shutdown_timeout(Duration::from_secs(1));
    if let Err(error) = result {
        tools::kill_all();
        eprintln!("captae-engine: {error:#}");
        std::process::exit(1);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn oversized_frame_is_drained_and_next_request_survives() {
        let mut bytes = vec![b'x'; MAX_INPUT + 1];
        bytes.extend_from_slice(b"\n{}\n");
        let mut input = BufReader::new(bytes.as_slice());
        assert!(matches!(read_frame(&mut input).await.unwrap(), Frame::Oversized));
        assert!(matches!(read_frame(&mut input).await.unwrap(), Frame::Data(b) if b == b"{}"));
        assert!(matches!(read_frame(&mut input).await.unwrap(), Frame::Eof));
    }

    #[test]
    fn result_limit_is_an_error_and_preserves_id() {
        let value: Value = serde_json::from_str(&response(json!("large"), Ok(json!({"text": "x".repeat(MAX_OUTPUT)})))).unwrap();
        assert_eq!(value["id"], "large");
        assert_eq!(value["error"]["code"], "RESULT_TOO_LARGE");
        assert!(value.get("result").is_none());
    }
}
