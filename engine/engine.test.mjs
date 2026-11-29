import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFile } from 'node:child_process';
import { EventEmitter, once } from 'node:events';
import { createServer } from 'node:http';
import { mkdtemp, readFile, writeFile, rm, realpath, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const executable = process.env.CAPTAE_ENGINE_BIN || path.join(root, 'runtime', `${process.platform}-${process.arch}`, process.platform === 'win32' ? 'captae-engine.exe' : 'captae-engine');

function engine(home) {
  const child = spawn(executable, ['--home', home], { stdio: ['pipe', 'pipe', 'pipe'] });
  const events = new EventEmitter();
  const pending = new Map();
  let buffer = '', stderr = '', nextId = 0;
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', text => { stderr += text; });
  child.stdout.on('data', text => {
    buffer += text;
    let i;
    while ((i = buffer.indexOf('\n')) >= 0) {
      const message = JSON.parse(buffer.slice(0, i));
      buffer = buffer.slice(i + 1);
      const waiter = pending.get(message.id);
      if (waiter) {
        pending.delete(message.id); clearTimeout(waiter.timer);
        message.error ? waiter.reject(Object.assign(new Error(message.error.message), { code: message.error.code })) : waiter.resolve(message.result);
      }
      events.emit('message', message);
    }
  });
  const closed = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      for (const { reject, timer } of pending.values()) { clearTimeout(timer); reject(new Error(`Engine exited ${code ?? signal}: ${stderr}`)); }
      pending.clear(); resolve({ code, signal, stderr });
    });
  });
  return {
    child, events, closed,
    request(method, params = {}, id = `test-${++nextId}`) {
      const promise = new Promise((resolve, reject) => {
        const timer = setTimeout(() => { pending.delete(id); reject(new Error(`Engine request ${method} timed out`)); }, 60_000);
        pending.set(id, { resolve, reject, timer });
        child.stdin.write(JSON.stringify({ id, method, params }) + '\n');
      });
      return promise;
    },
    async close() { child.stdin.end(); const result = await closed; assert.equal(result.code, 0, result.stderr); },
  };
}

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function eventually(fn, timeout = 10_000) {
  const until = Date.now() + timeout;
  while (Date.now() < until) { const result = await fn(); if (result) return result; await delay(40); }
  throw new Error('Condition did not become true');
}

async function descendants(pid) {
  if (process.platform === 'win32') return [];
  const rows = (await exec('ps', ['-axo', 'pid=,ppid='])).stdout.trim().split('\n').map(line => line.trim().split(/\s+/).map(Number));
  const found = new Set([pid]);
  for (;;) {
    const before = found.size;
    for (const [child, parent] of rows) if (found.has(parent)) found.add(child);
    if (found.size === before) return [...found].filter(id => id !== pid);
  }
}

async function processesGone(pids) {
  return eventually(() => pids.every(pid => {
    try { process.kill(pid, 0); return false; } catch (error) { return error.code === 'ESRCH'; }
  }));
}

test('real scoped engine: protocol, aria2/yt-dlp/ffmpeg/subtitles, persistence and cancellation', { timeout: 180_000 }, async t => {
  const temp = await mkdtemp(path.join(tmpdir(), 'captae-engine-e2e-'));
  let current;
  const server = createServer();
  t.after(async () => {
    if (current?.child.exitCode === null) { current.child.kill('SIGTERM'); await current.closed; }
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await rm(temp, { recursive: true, force: true });
  });
  const clip = path.join(temp, 'clip.mp4');
  await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=20:duration=2', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', '-movflags', '+faststart', clip]);
  const media = await readFile(clip);
  const longClip = path.join(temp, 'long.mp4');
  await exec('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=10:duration=18', '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', longClip]);
  const longMedia = await readFile(longClip);
  let releasePausedDownload = false;
  let pauseBytesSent = 0;
  const vtt = Buffer.from('WEBVTT\n\n00:00:00.000 --> 00:00:01.500\nCaptae engine verified subtitle.\n');
  const html = Buffer.from('<html><head><title>Scoped Captae test</title></head><body><video controls src="clip.mp4"><track kind="subtitles" src="captions.vtt" srclang="en" label="English"></video></body></html>');
  server.on('request', (req, res) => {
    let data, type;
    if (['/clip.mp4', '/slow.mp4', '/pause.mp4'].includes(req.url)) [data, type] = [media, 'video/mp4'];
    else if (req.url === '/long.mp4') [data, type] = [longMedia, 'video/mp4'];
    else if (req.url === '/watch.html') [data, type] = [html, 'text/html'];
    else if (req.url === '/captions.vtt') [data, type] = [vtt, 'text/vtt'];
    else { res.writeHead(404); res.end(); return; }
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    const start = range ? Number(range[1]) : 0;
    const end = range?.[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
    if (start >= data.length) { res.writeHead(416, { 'content-range': `bytes */${data.length}` }); res.end(); return; }
    const headers = { 'content-type': type, 'content-length': end - start + 1, 'accept-ranges': 'bytes' };
    if (range) headers['content-range'] = `bytes ${start}-${end}/${data.length}`;
    res.writeHead(range ? 206 : 200, headers);
    if (req.method === 'HEAD') { res.end(); return; }
    if (!['/slow.mp4', '/pause.mp4'].includes(req.url)) { res.end(data.subarray(start, end + 1)); return; }
    let at = start;
    const timer = setInterval(() => {
      const chunk = req.url === '/pause.mp4' && releasePausedDownload ? data.length : 512;
      const next = Math.min(at + chunk, end + 1);
      if (req.url === '/pause.mp4') pauseBytesSent += next - at;
      res.write(data.subarray(at, next)); at = next;
      if (at > end) { clearInterval(timer); res.end(); }
    }, 100);
    res.once('close', () => clearInterval(timer));
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const home = path.join(temp, 'user-a');
  current = engine(home);
  const initial = await current.request('catalog');
  assert.equal(initial.tools.length, 12);
  const settingsPath = path.join(home, 'data/settings.json');
  const settings = JSON.parse(await readFile(settingsPath, 'utf8'));
  for (const key of ['clipboard', 'autoUpdate', 'appAutoUpdate', 'aiAutoCategorize', 'adv']) assert.equal(settings[key], false, key);
  assert.equal(settings.mcpOn, true);
  assert.equal(settings.concurrency, 2);
  assert.equal(settings.cookiesFromBrowser, '');
  const scopedPresets = JSON.parse(await readFile(path.join(home, 'data/presets.json'), 'utf8'));
  const realHome = await realpath(home);
  for (const preset of scopedPresets) assert.ok(preset.dir.startsWith(realHome + path.sep), preset.dir);
  await writeFile(settingsPath, JSON.stringify({ ...settings, proxyMode: 'none', cookiesFromBrowser: 'firefox' }));
  const status = await current.request('status');
  assert.equal(JSON.parse(await readFile(settingsPath, 'utf8')).cookiesFromBrowser, '');
  for (const name of ['ffmpeg', 'ffprobe', 'yt-dlp', 'aria2c']) assert.equal(status.dependencies.find(d => d.name === name)?.available, true, name);
  assert.equal(status.whisper.canInstall, false);
  const beforeLimit = JSON.parse(await readFile(settingsPath, 'utf8'));
  assert.deepEqual(await current.request('set-download-limit', { limit: 3 }), { ok: true });
  const afterLimit = JSON.parse(await readFile(settingsPath, 'utf8'));
  assert.deepEqual(afterLimit, { ...beforeLimit, concurrency: 3 });
  await assert.rejects(current.request('set-download-limit', { limit: 5 }), error => error.code === 'BAD_ARGS');
  await assert.rejects(current.request('set-download-limit', { limit: 1, adv: true }), error => error.code === 'BAD_ARGS');

  const collision = engine(home);
  assert.equal((await collision.closed).code, 1, 'same scoped home must have one process owner');
  const independent = engine(path.join(temp, 'user-b'));
  assert.deepEqual((await independent.request('call', { name: 'library_query', args: {} })).items, []);
  await independent.close();

  const call = (name, args) => current.request('call', { name, args });
  const probe = await current.request('probe', { url: `${base}/clip.mp4` });
  assert.ok(probe.size > 0);
  const direct = await call('download', { url: `${base}/clip.mp4`, wait: true });
  assert.ok(direct.asset_id > 0); assert.ok((await stat(direct.path)).size > 0);
  const rawAsset = await current.request('asset', { id: direct.asset_id });
  assert.equal(rawAsset.id, direct.asset_id); assert.equal(rawAsset.type, 'video');
  assert.equal(rawAsset.exists, true); assert.ok(rawAsset.bytes > 0); assert.ok((await stat(rawAsset.thumb)).size > 0);
  const rawLibrary = await current.request('library', { type: 'video', limit: 1 });
  assert.equal(rawLibrary.items[0].id, direct.asset_id); assert.ok(rawLibrary.count > 0);
  await assert.rejects(current.request('asset', { id: 0 }), error => error.code === 'BAD_ARGS');
  await assert.rejects(current.request('asset', { id: 999999 }), error => error.code === 'ASSET_NOT_FOUND');
  await assert.rejects(current.request('preview', { asset_id: direct.asset_id, path: '/etc/passwd' }), error => error.code === 'BAD_ARGS');
  const longDownloaded = await call('download', { url: `${base}/long.mp4`, wait: true });
  const preview = await current.request('preview', { asset_id: longDownloaded.asset_id });
  assert.ok(preview.path.startsWith(path.join(realHome, 'data', 'previews') + path.sep));
  assert.ok(preview.duration >= 14.8 && preview.duration <= 15.5); assert.ok(preview.height <= 480 && preview.width <= 854);
  assert.ok(preview.bytes > 0 && preview.bytes <= 8 * 1024 * 1024);
  const previewInfo = JSON.parse((await exec('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', preview.path])).stdout);
  assert.equal(previewInfo.streams[0].codec_name, 'h264');
  assert.equal((await current.request('preview', { asset_id: longDownloaded.asset_id })).path, preview.path);
  const downloaded = await call('download', { url: `${base}/watch.html`, wait: true });
  const sub = await call('subtitle', { asset_id: downloaded.asset_id, source: 'platform', language: 'en', format: 'srt' });
  assert.match(await readFile(sub.path, 'utf8'), /Captae engine verified subtitle/);
  const converted = await call('convert', { asset_id: downloaded.asset_id, format: 'MP3' });
  const audio = JSON.parse((await exec('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', converted.path])).stdout);
  assert.equal(audio.streams[0].codec_type, 'audio');
  const trimmed = await call('trim', { asset_id: downloaded.asset_id, start: 0, end: 1, precise: true });
  const combined = await call('concat', { inputs: [trimmed.asset_id, trimmed.asset_id] });
  const combinedInfo = JSON.parse((await exec('ffprobe', ['-v', 'error', '-show_format', '-of', 'json', combined.path])).stdout);
  assert.ok(Number(combinedInfo.format.duration) >= 1.8);
  await call('library_add_tag', { asset_id: downloaded.asset_id, tags: ['verified'] });
  await call('library_set_category', { asset_id: downloaded.asset_id, category: 'Engine regression' });
  const found = await call('library_query', { category: 'Engine regression', tags: ['verified'] });
  assert.equal(found.items.length, 1); assert.equal(found.items[0].asset_id, downloaded.asset_id);
  assert.ok((await call('library_categories', {})).categories.some(category => category.name === 'Engine regression'));
  const presets = await call('preset_list', {});
  const moviePreset = presets.presets.find(preset => preset.steps.some(step => step.includes('ProRes')));
  assert.ok(moviePreset);
  const presetResult = await call('preset_run', { asset_id: downloaded.asset_id, name: moviePreset.name });
  assert.ok(presetResult.output.startsWith(path.join(await realpath(home), 'Movies') + path.sep), presetResult.output);
  assert.ok((await stat(presetResult.output)).size > 0);
  const safePresets = await current.request('safe-preset-list');
  assert.equal(safePresets.items.length, 3);
  const referencePreset = safePresets.items.find(preset => preset.steps.includes('转为 WebM'));
  assert.equal(referencePreset.available, true);
  if (!status.whisper.installed || !status.whisper.modelReady) {
    const podcast = safePresets.items.find(preset => preset.steps.includes('语音转文字'));
    assert.equal(podcast.available, false); assert.match(podcast.reason, /Whisper|whisper/);
  }
  await assert.rejects(current.request('safe-preset-run', { name: referencePreset.name, asset_id: direct.asset_id, path: direct.path }), error => error.code === 'BAD_ARGS');
  await assert.rejects(current.request('safe-preset-run', { name: referencePreset.name, asset_id: direct.asset_id, url: `${base}/clip.mp4` }), error => error.code === 'BAD_ARGS');
  const safeResult = await current.request('safe-preset-run', { name: referencePreset.name, asset_id: direct.asset_id });
  assert.ok(safeResult.output.startsWith(realHome + path.sep)); assert.ok((await stat(safeResult.output)).size > 0);
  const shared = await call('share_video', { asset_id: downloaded.asset_id, language: 'en', max_frames: 2 });
  assert.equal(shared.transcript_source, 'platform');
  assert.match(shared.markdown, /Captae engine verified subtitle/);
  assert.ok(shared.frames.length > 0);
  for (const frame of shared.frames) assert.ok((await stat(frame)).size > 0);
  await assert.rejects(call('download', { url: `${base}/missing.mp4` }), error => error.code === 'DOWNLOAD_FAILED');
  await assert.rejects(call('library_query', { limit: 'broken', category: 'Engine regression' }), error => error.code === 'BAD_ARGS');

  const pauseDownload = current.request('call', { name: 'download', args: { url: `${base}/pause.mp4`, wait: true } }, 'pause-and-resume');
  const runningJob = await eventually(async () => (await current.request('jobs')).summaries.find(job => job.requestId === 'pause-and-resume' && job.state === 'run' && job.bytesDownloaded > 0));
  assert.equal(runningJob.origin, 'agent:Ekko Studio s:pause-and-resume');
  assert.equal(typeof runningJob.bytesTotal, 'number'); assert.equal(typeof runningJob.speedBytesPerSecond, 'number');
  assert.equal((await current.request('job-action', { id: runningJob.id, action: 'pause' })).job.state, 'pause');
  await delay(150);
  assert.equal((await current.request('jobs')).summaries.find(job => job.id === runningJob.id).state, 'pause');
  const stoppedBytes = pauseBytesSent;
  await delay(250);
  assert.equal(pauseBytesSent, stoppedBytes, 'paused aria2 transfer must stop reading the HTTP body');
  releasePausedDownload = true;
  await current.request('job-action', { id: runningJob.id, action: 'resume' });
  assert.ok((await stat((await pauseDownload).path)).size > 0);
  assert.equal((await current.request('jobs')).summaries.find(job => job.id === runningJob.id).pct, 100);

  const slow = current.request('call', { name: 'download', args: { url: `${base}/slow.mp4`, wait: true } }, 'cancel-this-download');
  const slowResult = slow.catch(error => error);
  await eventually(async () => (await current.request('jobs')).jobs.some(j => j.url.endsWith('/slow.mp4') && j.state === 'run'));
  const childPids = process.platform === 'win32' ? [] : await eventually(async () => { const pids = await descendants(current.child.pid); return pids.length ? pids : null; });
  const cancelled = await current.request('cancel-request', { id: 'cancel-this-download' });
  assert.equal(cancelled.cancelled, true);
  assert.equal((await slowResult).code, 'CANCELLED');
  assert.equal((await current.request('jobs')).jobs.some(j => j.url.endsWith('/slow.mp4')), false);
  await processesGone(childPids);
  assert.equal((await current.request('cancel-request', { id: 'finished-id' })).cancelled, false);

  let message = once(current.events, 'message');
  current.child.stdin.write('x'.repeat(1024 * 1024 + 1) + '\n');
  assert.equal((await message)[0].error.code, 'INPUT_TOO_LARGE');
  assert.equal((await current.request('catalog')).tools.length, 12);
  message = once(current.events, 'message');
  current.child.stdin.write('{bad json}\n');
  assert.equal((await message)[0].error.code, 'PARSE_ERROR');
  const eofRequest = current.request('call', { name: 'download', args: { url: `${base}/slow.mp4`, wait: true } }, 'eof-download').catch(error => error);
  const eofPids = process.platform === 'win32' ? [] : await eventually(async () => { const pids = await descendants(current.child.pid); return pids.length ? pids : null; });
  await current.close();
  assert.equal((await eofRequest).code, 'CANCELLED');
  await processesGone(eofPids);

  const maliciousPresets = [
    ...JSON.parse(await readFile(path.join(home, 'data/presets.json'), 'utf8')),
    { name: 'Unsafe legacy move', steps: ['去掉声音', '移动到指定文件夹'], agent: true, dir: path.join(temp, 'outside-scope') },
    { name: 'Unknown legacy command', steps: ['run arbitrary shell'], agent: true, dir: path.join(home, 'Movies') },
  ];
  await writeFile(path.join(home, 'data/presets.json'), JSON.stringify(maliciousPresets));
  current = engine(home);
  const legacyPresets = (await current.request('safe-preset-list')).items;
  assert.equal(legacyPresets.find(preset => preset.name === 'Unsafe legacy move').available, false);
  assert.equal(legacyPresets.find(preset => preset.name === 'Unknown legacy command').available, false);
  await assert.rejects(current.request('safe-preset-run', { name: 'Unsafe legacy move', asset_id: direct.asset_id }), error => error.code === 'PRESET_UNAVAILABLE');
  assert.ok((await call('library_query', { category: 'Engine regression' })).items.some(item => item.asset_id === downloaded.asset_id));
  assert.deepEqual((await current.request('jobs')).jobs, []);
  // A signal must terminate an active subprocess even while stdin stays open.
  const signalRequest = current.request('call', { name: 'download', args: { url: `${base}/slow.mp4`, wait: true } }, 'signal-download').catch(error => error);
  const signalPids = process.platform === 'win32' ? [] : await eventually(async () => { const pids = await descendants(current.child.pid); return pids.length ? pids : null; });
  const started = Date.now(); current.child.kill('SIGTERM');
  assert.equal((await current.closed).code, 0);
  assert.equal((await signalRequest).code, 'CANCELLED');
  await processesGone(signalPids);
  assert.ok(Date.now() - started < 5_000);
});
