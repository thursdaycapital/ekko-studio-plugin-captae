import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readdir, copyFile, chmod, rename, writeFile, readFile, access, mkdtemp, rm } from 'node:fs/promises';
import { constants } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = process.env.CAPTAE_TARGET_DIR || process.env.CARGO_TARGET_DIR || path.join(tmpdir(), 'ekko-captae-cargo-target');
const cargo = process.env.CAPTAE_CARGO || 'cargo';
const rustTarget = process.env.CAPTAE_RUST_TARGET;
const platform = process.env.CAPTAE_BUILD_PLATFORM || process.platform;
const arch = process.env.CAPTAE_BUILD_ARCH || process.arch;
if (!['darwin', 'linux', 'win32'].includes(platform) || !['arm64', 'x64'].includes(arch)) {
  throw new Error(`Unsupported runtime platform: ${platform}-${arch}`);
}
if ((platform !== process.platform || arch !== process.arch) && !rustTarget) {
  throw new Error('Cross builds require CAPTAE_RUST_TARGET with matching CAPTAE_BUILD_PLATFORM and CAPTAE_BUILD_ARCH');
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, stdio: 'inherit', ...options });
    child.once('error', reject);
    child.once('exit', (code, signal) => code === 0 ? resolve() : reject(new Error(`${path.basename(command)} exited ${code ?? signal}`)));
  });
}

async function sourceDigest() {
  const files = [path.join(root, 'engine/Cargo.toml')];
  async function visit(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) await visit(file);
      else if (entry.isFile()) files.push(file);
    }
  }
  await visit(path.join(root, 'engine/src'));
  const hash = createHash('sha256');
  for (const file of files.sort()) hash.update(path.relative(root, file)).update('\0').update(await readFile(file)).update('\0');
  return hash.digest('hex');
}

const args = ['build', '--manifest-path', path.join(root, 'engine/Cargo.toml'), '--release', '--target-dir', target];
try { await access(path.join(root, 'engine/Cargo.lock'), constants.R_OK); args.push('--locked'); } catch {}
if (rustTarget) args.push('--target', rustTarget);
if (process.env.RUSTFLAGS?.trim() && !process.env.CARGO_ENCODED_RUSTFLAGS) {
  throw new Error('Use CARGO_ENCODED_RUSTFLAGS instead of RUSTFLAGS so build path remapping preserves arguments containing spaces');
}
const rustFlags = [
  ...(process.env.CARGO_ENCODED_RUSTFLAGS ? process.env.CARGO_ENCODED_RUSTFLAGS.split('\x1f') : []),
  `--remap-path-prefix=${homedir()}=/build-home`,
  `--remap-path-prefix=${process.env.CARGO_HOME || path.join(homedir(), '.cargo')}=/cargo`,
  `--remap-path-prefix=${root}=/captae-plugin`,
];
const sourceSha256 = await sourceDigest();
await run(cargo, args, { env: { ...process.env, CARGO_ENCODED_RUSTFLAGS: rustFlags.join('\x1f') } });
if (await sourceDigest() !== sourceSha256) throw new Error('Engine sources changed during compilation; rerun the build before packaging');

const executable = platform === 'win32' ? 'captae-engine.exe' : 'captae-engine';
const source = path.join(target, ...(rustTarget ? [rustTarget] : []), 'release', executable);
const runtimeDir = path.join(root, 'runtime', `${platform}-${arch}`);
await mkdir(runtimeDir, { recursive: true });
const destination = path.join(runtimeDir, executable);
const staged = `${destination}.build-${process.pid}`;
try {
  await copyFile(source, staged);
  if (platform !== 'win32') await chmod(staged, 0o755);
  // Atomic replacement keeps already-running engine processes on their own inode.
  await rename(staged, destination);
} finally { await rm(staged, { force: true }); }
const binary = await readFile(destination);
await writeFile(path.join(runtimeDir, 'build.json'), JSON.stringify({
  version: '0.1.0', upstreamVersion: '0.3.0', upstreamCommit: 'aa60a59af2c083d2f1b176f7d8ef7e244a255f28',
  platform, arch, rustTarget: rustTarget || null, sourceSha256, sha256: createHash('sha256').update(binary).digest('hex'),
}, null, 2) + '\n');

// The canonical catalog comes from the compiled core, never a handwritten schema copy.
if (platform === process.platform && arch === process.arch) {
  const home = await mkdtemp(path.join(tmpdir(), 'captae-catalog-'));
  try {
    const catalog = await new Promise((resolve, reject) => {
      const child = spawn(destination, ['--home', home], { cwd: root, stdio: ['pipe', 'pipe', 'inherit'] });
      let buffer = '';
      let result;
      const timer = setTimeout(() => { child.kill('SIGTERM'); reject(new Error('Catalog request timed out')); }, 30_000);
      child.stdout.setEncoding('utf8');
      child.stdout.on('data', chunk => {
        buffer += chunk;
        if (buffer.length > 4 * 1024 * 1024) { child.kill('SIGTERM'); return reject(new Error('Catalog exceeded 4 MiB')); }
        const newline = buffer.indexOf('\n');
        if (newline < 0 || result) return;
        try {
          const response = JSON.parse(buffer.slice(0, newline));
          if (response.error) throw new Error(response.error.message);
          result = response.result;
          child.stdin.end();
        } catch (error) { child.kill('SIGTERM'); reject(error); }
      });
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.once('exit', code => { clearTimeout(timer); code === 0 && result ? resolve(result) : reject(new Error(`Catalog engine exited ${code}`)); });
      child.stdin.write(JSON.stringify({ id: 'build-catalog', method: 'catalog', params: {} }) + '\n');
    });
    await writeFile(path.join(root, 'engine/catalog.json'), JSON.stringify(catalog, null, 2) + '\n');
  } finally { await rm(home, { recursive: true, force: true }); }
}
console.log(`Built ${path.relative(root, destination)} (${binary.length} bytes)`);
