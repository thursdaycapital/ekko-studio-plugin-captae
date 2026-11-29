//! Workbench APIs resolve media by this Core's library IDs and keep derived
//! files and preset destinations inside its portable home.

use crate::{RpcError, RpcResult};
use captae_core::library::{Asset, Query};
use captae_core::model::{Job, JobState, Phase, SegState};
use captae_core::presets::{Preset, Step};
use captae_core::{tools, AddRequest, Core};
use serde_json::{json, Value};
use std::collections::HashMap;
use std::path::{Component, Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::{Duration, UNIX_EPOCH};
use tokio::sync::Mutex as AsyncMutex;

pub struct Workspace {
    core: Core,
    home: PathBuf,
    media_locks: Mutex<HashMap<i64, Arc<AsyncMutex<()>>>>,
    presets_gate: AsyncMutex<()>,
}

impl Workspace {
    pub fn new(core: Core, home: PathBuf) -> Self {
        Self { core, home, media_locks: Mutex::new(HashMap::new()), presets_gate: AsyncMutex::new(()) }
    }

    fn lock(&self, id: i64) -> Arc<AsyncMutex<()>> {
        self.media_locks.lock().unwrap().entry(id).or_insert_with(|| Arc::new(AsyncMutex::new(()))).clone()
    }

    fn asset_record(&self, id: i64) -> Result<Asset, RpcError> {
        self.core.lib.get(id).map_err(RpcError::upstream)?
            .ok_or_else(|| RpcError::new("ASSET_NOT_FOUND", "No such asset in this scoped library"))
    }

    fn source(&self, asset: &Asset) -> Result<PathBuf, RpcError> {
        if !asset.exists { return Err(RpcError::new("FILE_NOT_FOUND", "The library media file is missing")); }
        let source = asset.path.canonicalize().map_err(|e| RpcError::new("FILE_NOT_FOUND", e.to_string()))?;
        if !source.starts_with(&self.home) || !source.is_file() {
            return Err(RpcError::new("ASSET_OUTSIDE_SCOPE", "The asset file is outside this scoped home"));
        }
        Ok(source)
    }

    /// Resolve the existing ancestor as well as lexical components, so a
    /// not-yet-created destination cannot escape through a parent symlink.
    fn destination(&self, path: &Path) -> Result<PathBuf, RpcError> {
        if !path.is_absolute() || path.components().any(|c| matches!(c, Component::ParentDir)) {
            return Err(RpcError::new("OUTSIDE_SCOPE", "Destination must be an absolute scoped path"));
        }
        let mut ancestor = path;
        let mut missing = Vec::new();
        while !ancestor.exists() {
            missing.push(ancestor.file_name().ok_or_else(|| RpcError::new("OUTSIDE_SCOPE", "Invalid destination"))?);
            ancestor = ancestor.parent().ok_or_else(|| RpcError::new("OUTSIDE_SCOPE", "Invalid destination"))?;
        }
        let mut resolved = ancestor.canonicalize().map_err(|e| RpcError::new("OUTSIDE_SCOPE", e.to_string()))?;
        for part in missing.into_iter().rev() { resolved.push(part); }
        if !resolved.starts_with(&self.home) { return Err(RpcError::new("OUTSIDE_SCOPE", "Destination is outside this scoped home")); }
        Ok(resolved)
    }

    pub async fn asset(&self, params: &Value) -> RpcResult {
        check_keys(params, &["id"])?;
        let id = asset_id(params, "id")?;
        let mut asset = self.asset_record(id)?;
        // Preserve the actual library thumbnail whenever available. Legacy
        // missing thumbnails are regenerated without importing another asset.
        if asset.exists && matches!(asset.kind.as_str(), "video" | "image")
            && !asset.thumb.as_ref().is_some_and(|p| p.is_file())
        {
            let lock = self.lock(id);
            let _guard = lock.lock().await;
            let source = self.source(&asset)?;
            let thumbnail = self.destination(&self.core.paths.thumbs.join(format!("asset-{id}.jpg")))?;
            if !thumbnail.is_file() {
                let partial = captae_core::tasks::Partial::new(thumbnail.clone());
                tokio::time::timeout(Duration::from_secs(30), captae_core::ffmpeg::thumbnail(
                    &self.core.toolbox(), &source, &asset.kind, asset.duration, &thumbnail,
                )).await.map_err(|_| RpcError::new("THUMBNAIL_TIMEOUT", "Thumbnail generation exceeded 30 seconds"))?
                    .map_err(RpcError::upstream)?;
                partial.keep();
            }
            asset.thumb = Some(thumbnail);
        }
        serde_json::to_value(asset).map_err(|e| RpcError::new("SERIALIZE_FAILED", e.to_string()))
    }

    pub fn library(&self, params: &Value) -> RpcResult {
        let mut query: Query = serde_json::from_value(params.clone())
            .map_err(|e| RpcError::new("BAD_ARGS", format!("Invalid library query: {e}")))?;
        query.limit = Some(query.limit.unwrap_or(40).clamp(1, 200));
        if let Some(kind) = query.kind.as_deref() {
            if !["video", "audio", "image", "page", "site", "web"].contains(&kind) {
                return Err(RpcError::new("BAD_ARGS", "Unknown media type"));
            }
        }
        let (items, count) = self.core.lib.query(&query).map_err(RpcError::upstream)?;
        Ok(json!({"items": items, "count": count}))
    }

    pub async fn preview(&self, params: &Value) -> RpcResult {
        check_keys(params, &["asset_id"])?;
        let id = asset_id(params, "asset_id")?;
        let lock = self.lock(id);
        let _guard = lock.lock().await;
        let asset = self.asset_record(id)?;
        if asset.kind != "video" { return Err(RpcError::new("NOT_VIDEO", "Only video assets have video previews")); }
        let source = self.source(&asset)?;
        let metadata = std::fs::metadata(&source).map_err(|e| RpcError::new("FILE_NOT_FOUND", e.to_string()))?;
        let modified = metadata.modified().ok().and_then(|t| t.duration_since(UNIX_EPOCH).ok()).map(|d| d.as_millis()).unwrap_or(0);
        let directory = self.destination(&self.core.paths.data.join("previews"))?;
        tokio::fs::create_dir_all(&directory).await.map_err(|e| RpcError::new("OUTPUT_NOT_WRITABLE", e.to_string()))?;
        let target = self.destination(&directory.join(format!("{id}-{}-{modified}.mp4", metadata.len())))?;
        if !target.is_file() {
            let staging = self.destination(&directory.join(format!(".{id}-{}.part.mp4", captae_core::util::now_ms())))?;
            let partial = captae_core::tasks::Partial::new(staging.clone());
            let mut command = self.core.toolbox().command(tools::Tool::Ffmpeg).map_err(RpcError::upstream)?;
            command.args(["-hide_banner", "-nostdin", "-loglevel", "error", "-y", "-i"]).arg(&source)
                .args(["-t", "15", "-map", "0:v:0", "-map", "0:a:0?", "-vf",
                    "scale=w='min(854,iw)':h='min(480,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
                    "-c:v", "libx264", "-preset", "fast", "-crf", "28", "-maxrate", "900k", "-bufsize", "1800k",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-sn", "-dn", "-movflags", "+faststart", "-f", "mp4"])
                .arg(&staging);
            tokio::time::timeout(Duration::from_secs(120), tools::run_ok(command)).await
                .map_err(|_| RpcError::new("PREVIEW_TIMEOUT", "Preview generation exceeded 120 seconds"))?
                .map_err(RpcError::upstream)?;
            let info = captae_core::ffmpeg::probe(&self.core.toolbox(), &staging).await.map_err(RpcError::upstream)?;
            if info.height.is_none_or(|h| h > 480) || info.width.is_none_or(|w| w > 854)
                || info.duration.is_none_or(|d| d > 15.5) || info.size > 8 * 1024 * 1024
            {
                return Err(RpcError::new("PREVIEW_INVALID", "Generated preview exceeds its fixed size or duration limits"));
            }
            tokio::fs::rename(&staging, &target).await.map_err(|e| RpcError::new("OUTPUT_NOT_WRITABLE", e.to_string()))?;
            partial.keep();
        }
        let info = captae_core::ffmpeg::probe(&self.core.toolbox(), &target).await.map_err(RpcError::upstream)?;
        Ok(json!({"path": target, "mime": "video/mp4", "duration": info.duration, "width": info.width,
            "height": info.height, "bytes": info.size, "maxHeight": 480, "maxDuration": 15}))
    }

    async fn dependencies(&self) -> Result<Vec<tools::DepStatus>, RpcError> {
        tokio::time::timeout(Duration::from_secs(30), self.core.toolbox().status()).await
            .map_err(|_| RpcError::new("DEPENDENCY_TIMEOUT", "Dependency checks exceeded 30 seconds"))
    }

    fn validate_preset(&self, preset: &Preset, dependencies: &[tools::DepStatus]) -> Result<(), String> {
        let available = |name| dependencies.iter().any(|d| d.key == name && d.ok);
        if preset.steps.is_empty() { return Err("The preset contains no steps".into()); }
        if let Some(directory) = &preset.dir { self.destination(directory).map_err(|e| e.message)?; }
        for text in &preset.steps {
            match Step::parse(text) {
                Step::Unknown(_) => return Err(format!("Unsupported preset step: {text}")),
                Step::MoveTo(_) => {
                    let directory = preset.dir.as_ref().ok_or("Preset move destination is not explicitly scoped")?;
                    self.destination(directory).map_err(|e| e.message)?;
                }
                Step::Convert(ref format) => {
                    captae_core::ffmpeg::target(format).map_err(|e| e.to_string())?;
                    if !available("ffmpeg") { return Err("FFmpeg is unavailable".into()); }
                }
                Step::TrimHead(seconds) => {
                    if !seconds.is_finite() || seconds <= 0.0 || seconds > 86_400.0 { return Err("Invalid preset clip duration".into()); }
                    if !available("ffmpeg") { return Err("FFmpeg is unavailable".into()); }
                }
                Step::Mute if !available("ffmpeg") => return Err("FFmpeg is unavailable".into()),
                Step::PlatformSubs if !available("ytdlp") => return Err("yt-dlp is unavailable".into()),
                Step::Transcribe => {
                    if !available("whisper") { return Err("Local faster-whisper is not installed; this action does not install it".into()); }
                    if !self.core.whisper_model_ready(&self.core.settings().whisper_model) {
                        return Err("The local Whisper model is not ready; this action does not download it".into());
                    }
                }
                _ => {}
            }
        }
        Ok(())
    }

    pub async fn presets(&self, params: &Value) -> RpcResult {
        check_keys(params, &[])?;
        let dependencies = self.dependencies().await?;
        let items: Vec<Value> = self.core.presets().iter().map(|preset| {
            let verdict = self.validate_preset(preset, &dependencies);
            let mut item = json!({"name": preset.name, "steps": preset.steps, "available": verdict.is_ok()});
            if let Err(reason) = verdict { item["reason"] = json!(reason); }
            item
        }).collect();
        Ok(json!({"items": items}))
    }

    pub async fn run_preset(&self, params: &Value, client: &str) -> RpcResult {
        check_keys(params, &["name", "url", "asset_id"])?;
        let name = params.get("name").and_then(Value::as_str).filter(|s| !s.trim().is_empty())
            .ok_or_else(|| RpcError::new("BAD_ARGS", "name must be a nonempty preset name"))?;
        let has_url = params.get("url").is_some();
        let has_asset = params.get("asset_id").is_some();
        if has_url == has_asset { return Err(RpcError::new("BAD_ARGS", "Provide exactly one of url or asset_id")); }
        let _guard = self.presets_gate.lock().await;
        let preset = self.core.preset(name).ok_or_else(|| RpcError::new("PRESET_NOT_FOUND", "No such preset in this scoped home"))?;
        self.validate_preset(&preset, &self.dependencies().await?)
            .map_err(|reason| RpcError::new("PRESET_UNAVAILABLE", reason))?;
        if has_url {
            let url = params["url"].as_str().filter(|s| captae_core::detect::detect(s).is_some())
                .ok_or_else(|| RpcError::new("BAD_ARGS", "url must be an HTTP or HTTPS media URL"))?;
            let audio = preset.steps.iter().any(|step| matches!(Step::parse(step), Step::Download { audio: Some(_), .. }));
            let job = self.core.add(AddRequest { url: url.into(), preset: Some(name.into()),
                output_dir: Some(if audio { self.core.paths.music.clone() } else { self.core.paths.movies.clone() }),
                origin: Some(format!("agent:{client}")), ..AddRequest::default() }).map_err(RpcError::upstream)?;
            let finished = self.core.wait(job.id).await.map_err(RpcError::upstream)?;
            if finished.state != JobState::Done {
                return Err(RpcError::new("PRESET_FAILED", finished.err.unwrap_or_else(|| "Preset download did not complete".into())));
            }
            return Ok(json!({"output": finished.path, "asset_id": finished.asset_id}));
        }
        let id = asset_id(params, "asset_id")?;
        let asset = self.asset_record(id)?;
        self.source(&asset)?;
        let outputs = captae_core::presets::run_post(&self.core, &preset, id, None).await.map_err(RpcError::upstream)?;
        for output in &outputs { self.destination(output)?; }
        let output = outputs.last().cloned();
        let asset_id = output.as_ref().and_then(|p| self.core.lib.by_path(p).ok().flatten()).map(|a| a.id);
        Ok(json!({"outputs": outputs, "output": output, "asset_id": asset_id}))
    }
}

pub fn asset_id(params: &Value, key: &str) -> Result<i64, RpcError> {
    params.get(key).and_then(Value::as_i64).filter(|id| *id > 0)
        .ok_or_else(|| RpcError::new("BAD_ARGS", format!("{key} must be a positive library asset integer")))
}

fn check_keys(params: &Value, allowed: &[&str]) -> Result<(), RpcError> {
    if params.as_object().is_some_and(|object| object.keys().all(|key| allowed.contains(&key.as_str()))) { Ok(()) }
    else { Err(RpcError::new("BAD_ARGS", "Unsupported method parameters")) }
}

fn request_id(origin: Option<&str>) -> Value {
    let origin = origin.unwrap_or("");
    if let Some(id) = origin.strip_prefix("agent:Ekko Studio s:") { return json!(id); }
    origin.strip_prefix("agent:Ekko Studio n:").and_then(|id| id.parse::<i64>().ok()).map_or(Value::Null, |id| json!(id))
}

pub fn jobs(jobs: Vec<Job>) -> Value {
    let summaries: Vec<Value> = jobs.iter().map(|job| {
        let pct = if job.state == JobState::Done { Some(100.0) }
            else if job.phase == Phase::Merge { Some(job.merge.clamp(0.0, 100.0)) }
            else if job.size > 0.0 { Some((100.0 * job.got / job.size).clamp(0.0, 100.0)) }
            else if !job.segs.is_empty() { Some(100.0 * job.segs.iter().filter(|s| **s == SegState::Done).count() as f64 / job.segs.len() as f64) }
            else { None };
        let eta = (job.speed > 0.0 && job.size >= job.got).then(|| ((job.size - job.got) / job.speed).ceil() as u64);
        json!({"id": job.id, "origin": job.req.origin, "requestId": request_id(job.req.origin.as_deref()),
            "state": job.state, "phase": job.phase, "pct": pct, "bytesTotal": (job.size.max(0.0) * 1e6).round() as u64,
            "bytesDownloaded": (job.got.max(0.0) * 1e6).round() as u64,
            "speedBytesPerSecond": (job.speed.max(0.0) * 1e6).round() as u64, "etaSeconds": eta,
            "assetId": job.asset_id, "title": job.title, "url": job.url})
    }).collect();
    let raw: Vec<Value> = jobs.into_iter().map(|mut job| {
        if job.log.len() > 40 { job.log = job.log.split_off(job.log.len() - 40); }
        let mut value = serde_json::to_value(&job).unwrap_or(Value::Null);
        value["origin"] = json!(job.req.origin);
        value["requestId"] = request_id(job.req.origin.as_deref());
        value
    }).collect();
    json!({"jobs": raw, "summaries": summaries})
}
