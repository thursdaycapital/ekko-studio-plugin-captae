import { spawn } from 'node:child_process'
import { access, constants } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

function abortable(promise,signal) {
  if(!signal)return promise
  if(signal.aborted)return Promise.reject(new Error('Request cancelled'))
  return new Promise((resolve,reject)=>{
    const abort=()=>{reject(new Error('Request cancelled'));signal.removeEventListener('abort',abort)}
    signal.addEventListener('abort',abort,{once:true})
    promise.then(v=>{signal.removeEventListener('abort',abort);resolve(v)},e=>{signal.removeEventListener('abort',abort);reject(e)})
  })
}
export class Engine {
  constructor(home, { executable, env = process.env } = {}) {
    this.home = home
    this.executable = executable ?? fileURLToPath(new URL(`../runtime/${process.platform}-${process.arch}/captae-engine${process.platform === 'win32' ? '.exe' : ''}`, import.meta.url))
    this.env = env
    this.pending = new Map()
    this.counter = 0
    this.closed = false
    this.starting = null
    this.child = null
    this.stderr = ''
  }
  async open() {
    if (this.closed) throw new Error('Engine is closed')
    if (this.starting) return this.starting
    this.starting = this.launch().catch(e => { this.starting = null; throw e })
    return this.starting
  }
  async launch() {
    await access(this.executable, constants.X_OK).catch(() => { throw new Error(`No bundled Captae engine for ${process.platform}-${process.arch}. Build it with npm run build:engine; see README.`) })
    if (this.closed) throw new Error('Engine was closed during startup')
    const env = { ...this.env, CAPTAE_HOME:this.home, PATH:[path.dirname(process.execPath),this.env.PATH,'/opt/homebrew/bin','/usr/local/bin','/usr/bin','/bin'].filter(Boolean).join(path.delimiter) }
    this.child = spawn(this.executable, ['--home',this.home], {env, shell:false, windowsHide:true, stdio:['pipe','pipe','pipe']})
    let buffer = ''
    this.child.stdout.setEncoding('utf8')
    this.child.stdout.on('data', chunk => {
      buffer += chunk
      if (Buffer.byteLength(buffer) > 8 * 1024 * 1024) { this.fail(new Error('Engine output limit exceeded')); this.child.kill(); return }
      let nl
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0,nl); buffer = buffer.slice(nl+1)
        if (!line.trim()) continue
        let msg
        try { msg = JSON.parse(line) } catch { this.fail(new Error('Engine returned invalid JSON')); this.child.kill(); return }
        if(!msg||typeof msg!=='object'||Array.isArray(msg)||!['string','number'].includes(typeof msg.id)){this.fail(new Error('Invalid engine response envelope'));this.child.kill();return}
        const pending = this.pending.get(String(msg.id))
        if (!pending) continue
        this.pending.delete(String(msg.id)); clearTimeout(pending.timer)
        if (msg.error) pending.reject(new Error(`${msg.error.code ?? 'ENGINE_ERROR'}: ${String(msg.error.message ?? 'Native engine failed').slice(0,3500)}`))
        else if (Object.hasOwn(msg,'result')) pending.resolve(msg.result)
        else pending.reject(new Error('Engine response has no result'))
      }
    })
    this.child.stderr.on('data', chunk => { this.stderr = (this.stderr + String(chunk)).slice(-4000) })
    this.child.stdin.on('error', e => this.fail(e))
    this.child.on('error', e => this.fail(e))
    this.child.on('exit', (code,signal) => { this.closed = true; this.fail(new Error(`Captae engine exited (${signal ?? code}). ${this.stderr.slice(-1000)}`)) })
    return this.request('status',{}, {timeout:30000, skipOpen:true})
  }
  fail(error) {
    for (const p of this.pending.values()) { clearTimeout(p.timer); p.reject(error) }
    this.pending.clear()
  }
  async request(method, params = {}, {timeout = 90000, skipOpen = false, onId, signal} = {}) {
    if (!skipOpen) await abortable(this.open(),signal)
    if(signal?.aborted)throw new Error('Request cancelled')
    if (this.closed || !this.child?.stdin.writable) throw new Error('Captae engine is unavailable; retry to start a new instance')
    if (this.pending.size >= 32) throw new Error('Too many pending engine requests')
    const id = String(++this.counter)
    const line = JSON.stringify({id,method,params})+'\n'
    if (Buffer.byteLength(line) > 1000000) throw new Error('Engine input exceeds 1 MB')
    return new Promise((resolve,reject) => {
      const done=value=>{signal?.removeEventListener('abort',abort);resolve(value)}
      const fail=error=>{signal?.removeEventListener('abort',abort);reject(error)}
      const abort=()=>{
        clearTimeout(timer);this.pending.delete(id);fail(new Error('Request cancelled'))
        void this.request('cancel-request',{id},{timeout:5000}).catch(()=>{})
      }
      signal?.addEventListener('abort',abort,{once:true})
      const timer = setTimeout(() => {
        this.pending.delete(id)
        fail(new Error('Operation timed out; cancellation was requested'))
        if (method !== 'cancel-request') void this.request('cancel-request',{id},{timeout:5000}).catch(()=>{})
      },timeout)
      timer.unref?.()
      this.pending.set(id,{resolve:done,reject:fail,timer})
      onId?.(id)
      this.child.stdin.write(line, error => { if (error) {clearTimeout(timer); this.pending.delete(id); fail(error)} })
    })
  }
  async cancel(id) {
    const result = await this.request('cancel-request',{id},{timeout:10000})
    const pending = this.pending.get(String(id))
    if (pending && result.cancelled) {clearTimeout(pending.timer); this.pending.delete(String(id)); pending.reject(new Error('Operation cancelled'))}
    return result
  }
  async close() {
    if (this.closed && !this.child) return
    this.closed = true
    this.fail(new Error('Plugin stopped; unfinished operations are interrupted'))
    const child = this.child
    if (!child) return
    child.stdin.end()
    await new Promise(resolve => {
      if (child.exitCode !== null) return resolve()
      const term = setTimeout(()=>child.kill('SIGTERM'),1500)
      const kill = setTimeout(()=>{child.kill('SIGKILL');resolve()},3500)
      child.once('exit',()=>{clearTimeout(term);clearTimeout(kill);resolve()})
    })
  }
}
