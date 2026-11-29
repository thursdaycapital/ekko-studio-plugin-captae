import { mkdir, readFile, writeFile, rename, realpath, stat, open } from 'node:fs/promises'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { assertContracts, validateModel } from '../sdk/harness/contracts.mjs'
import { Engine } from './engine.mjs'
import { readPreferences, savePreferences, readAsset, readAssetFile, readPresets } from './media-workspace.mjs'
import { listCustomPresets, saveCustomPreset, deleteCustomPreset, runCustomPreset, PresetExecutionError } from './custom-presets.mjs'
export const contract = assertContracts(JSON.parse(readFileSync(new URL('../contracts/plugin.json',import.meta.url),'utf8')))
const pluginVersion = JSON.parse(readFileSync(new URL('../plugin.json', import.meta.url), 'utf8')).version
const active = new Set(['queued','running','paused'])
const errorText = e => String(e?.message ?? e).slice(0,3500)
export function identityKey(identity) {
  if (!Number.isSafeInteger(identity?.userId) || identity.userId < 1 || typeof identity.profile !== 'string' || !identity.profile || identity.profile.length > 256) throw new Error('A trusted Studio user and Profile are required')
  return createHash('sha256').update(JSON.stringify([identity.userId,identity.profile])).digest('hex')
}
function mediaUrl(value) {
  const url = new URL(value)
  if (!['http:','https:'].includes(url.protocol) || url.username || url.password) throw new Error('Only HTTP(S) media URLs without embedded credentials are supported')
  return url.href
}
export function validateOperation(kind, args) {
  validateModel(contract,kind,args)
  if (kind === 'download' || args.url !== undefined) mediaUrl(args.url)
  if (kind === 'download' && args.resolution !== undefined && !/^(?:best|[1-9]\d{0,3})$/.test(args.resolution)) throw new Error('Choose best or a positive video height')
  if (kind === 'preset_run' && ((args.url === undefined) === (args.asset_id === undefined))) throw new Error('Choose exactly one library asset or media link')
  if (args.language !== undefined && !/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(args.language)) throw new Error('Use an ASCII language code such as en or zh-Hans')
  if (kind === 'trim') {
    const time = x => {
      if (!/^\d+(?:\.\d+)?$/.test(x) && !/^\d{1,6}:[0-5]\d:[0-5]\d(?:\.\d+)?$/.test(x)) throw new Error('Use seconds or HH:MM:SS.mmm for clip times')
      return x.split(':').reduce((a,b)=>a*60+Number(b),0)
    }
    if (time(args.end) <= time(args.start)) throw new Error('Clip end must be after its start')
  }
  if (kind === 'concat' && args.inputs.length < 2) throw new Error('Select at least two assets to concatenate')
  return structuredClone(args)
}
export function mime(file) {
  return ({'.mp4':'video/mp4','.mov':'video/quicktime','.mkv':'video/x-matroska','.webm':'video/webm','.mp3':'audio/mpeg','.m4a':'audio/mp4','.wav':'audio/wav','.flac':'audio/flac','.ogg':'audio/ogg','.jpg':'image/jpeg','.png':'image/png','.gif':'image/gif','.srt':'application/x-subrip','.vtt':'text/vtt','.txt':'text/plain','.md':'text/markdown','.json':'application/json'})[path.extname(file).toLowerCase()] ?? 'application/octet-stream'
}
function inside(root,file) { const rel = path.relative(root,file); return rel !== '' && rel !== '..' && !rel.startsWith('..'+path.sep) && !path.isAbsolute(rel) }
async function artifacts(result,home) {
  const candidates = new Set()
  const walk = value => {
    if (typeof value === 'string' && path.isAbsolute(value)) candidates.add(value)
    else if (Array.isArray(value)) value.forEach(walk)
    else if (value && typeof value === 'object') Object.values(value).forEach(walk)
  }
  walk(result)
  const root = await realpath(home)
  const output = []
  for (const file of candidates) {
    if (output.length >= 50) break
    try {
      const resolved = await realpath(file)
      if (!inside(root,resolved)) continue
      const info = await stat(resolved)
      if (info.isFile()) output.push({path:file,name:path.basename(file),mime:mime(file),size:info.size})
    } catch { /* Missing optional frame is not presented as a downloadable artifact. */ }
  }
  return output
}
class Scope {
  constructor(home, engineFactory) {
    this.home = home
    this.engineFactory = engineFactory
    this.tasks = []
    this.historyTruncated = false
    this.writeChain = Promise.resolve()
    this.engine = null
    this.closed = false
    this.running = new Map()
    this.requests = 0
    this.scheduling = null
    this.preferencesWrite = Promise.resolve()
    this.lastUsed = Date.now()
  }
  get busy() { return this.running.size > 0 || this.scheduling !== null }
  async init() {
    await mkdir(this.home,{recursive:true,mode:0o700})
    try {
      const ledger = validateModel(contract,'ledger',JSON.parse(await readFile(path.join(this.home,'tasks.json'),'utf8')))
      this.historyTruncated=ledger.truncated??false
      this.tasks=ledger.tasks.map(task=>validateModel(contract,'task',task))
      for (const task of this.tasks) if (active.has(task.state)) {task.state='interrupted';task.error='Studio or the plugin stopped before completion. Retry explicitly; unfinished work is never replayed automatically.';task.updatedAt=Date.now()}
      await this.persist()
    } catch(e) { if (e.code !== 'ENOENT') throw new Error(`Cannot read the task ledger: ${errorText(e)}. Existing media has not been changed.`) }
    return this
  }
  persist() {
    for(const task of this.tasks)validateModel(contract,'task',task)
    let ledger={version:1,tasks:this.tasks,truncated:this.historyTruncated}
    while(Buffer.byteLength(JSON.stringify(ledger))>4000000){
      const index=this.tasks.findIndex((t,i)=>!active.has(t.state)&&i<this.tasks.length-1)
      if(index<0)throw new Error('Active task metadata exceeds the history limit')
      this.tasks.splice(index,1);this.historyTruncated=true;ledger.truncated=true
    }
    validateModel(contract,'ledger',ledger)
    const json=JSON.stringify(ledger)
    const next=this.writeChain.then(async()=>{ const file=path.join(this.home,'tasks.json'); await writeFile(file+'.tmp',json,{mode:0o600}); await rename(file+'.tmp',file) })
    this.writeChain=next.catch(()=>{})
    return next
  }
  async native() {
    if(this.closed) throw new Error('Plugin stopped')
    this.lastUsed=Date.now()
    if(!this.engine || this.engine.closed) this.engine=this.engineFactory(this.home)
    await this.engine.open()
    return this.engine
  }
  async call(name,args,signal) {return (await this.native()).request('call',{name,args},{signal})}
  async updatePreferences(input, signal) {
    const work = this.preferencesWrite.then(async () => {
      if (signal?.aborted || this.closed) throw new Error('Request cancelled')
      const previous = await readPreferences(this)
      const changed = input.parallel !== previous.parallel
      const engine = changed ? await this.native() : null
      if (engine) await engine.request('set-download-limit',{limit:input.parallel},{signal})
      try {
        await savePreferences(this,input)
      } catch (error) {
        if (engine) await engine.request('set-download-limit',{limit:previous.parallel}).catch(()=>{})
        throw error
      }
      this.schedule()
      return {ok:true}
    })
    this.preferencesWrite = work.catch(()=>{})
    return work
  }
  async enqueue(kind,args,origin,signal) {
    validateOperation(kind,args)
    if (this.closed) throw new Error('Plugin stopped')
    if (kind === 'download') {
      const defaults = await readPreferences(this)
      args = {format:defaults.format,resolution:defaults.resolution,...args}
    }
    if (signal?.aborted || this.closed) throw new Error('Request cancelled')
    if (this.tasks.filter(x=>active.has(x.state)).length>=24) throw new Error('Queue is full (24 tasks). Wait or cancel a task.')
    const task={id:randomUUID(),kind,args:structuredClone(args),origin,state:'queued',createdAt:Date.now(),updatedAt:Date.now()}
    this.tasks.push(task)
    while(this.tasks.length>200) {const index=this.tasks.findIndex(x=>!active.has(x.state));if(index<0)break;this.tasks.splice(index,1);this.historyTruncated=true}
    try {await this.persist()} catch(e){this.tasks=this.tasks.filter(t=>t!==task);throw e}
    // Background work owns its lifetime; it never closes over an expired Studio RunContext.
    this.schedule()
    return {id:task.id}
  }
  schedule() {
    if (this.closed || this.scheduling) return
    this.scheduling = this.admit().finally(() => { this.scheduling = null })
    void this.scheduling.catch(() => {})
  }
  async admit() {
    const {parallel,assistant} = await readPreferences(this)
    for (const task of this.tasks) {
      if (this.closed) break
      if (task.state !== 'queued' || this.running.has(task.id)) continue
      if (task.origin === 'assistant' && !assistant) {
        task.state = 'cancelled'
        task.error = 'Assistant access was disabled before this task started'
        task.updatedAt = Date.now()
        await this.persist()
        continue
      }
      const running = [...this.running.values()].filter(item => item.task.state === 'running')
      const downloadsOnly = task.kind === 'download' && running.every(item => item.task.kind === 'download')
      if (running.length >= (downloadsOnly ? parallel : 1)) break
      task.state = 'running'
      task.updatedAt = Date.now()
      const worker = {task}
      this.running.set(task.id, worker)
      worker.promise = this.execute(worker).finally(() => {
        this.running.delete(task.id)
        this.schedule()
      })
      void worker.promise.catch(() => {})
    }
  }
  async execute(worker) {
    const {task} = worker
    try {
      await this.persist()
      if (task.state !== 'running') return
      const engine = await this.native()
      if (task.state !== 'running' || this.closed) return
      worker.engine = engine
      const args = {...task.args}
      if (task.kind === 'download') args.wait = true
      if (task.kind === 'library_add_tag') {
        args.tags = [args.tag]
        delete args.tag
      }
      const method = task.kind === 'preset_run' ? 'safe-preset-run' : 'call'
      const parameters = method === 'call' ? {name:task.kind,args} : args
      const request = async (name, payload) => {
        if (task.state === 'cancelled' || this.closed) throw new Error('Task stopped')
        try {
          const result = await engine.request(name, payload, {
            timeout: 6 * 60 * 60 * 1000,
            onId: id => { worker.requestId = id },
          })
          if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error('Native operation did not return an object')
          if (result.status === 'choose') {
            if (Number.isSafeInteger(result.job_id)) await engine.request('job-action',{id:result.job_id,action:'cancel'})
            throw new Error('This URL contains a playlist. Download an individual video URL in this version.')
          }
          return result
        } finally {
          delete worker.requestId
        }
      }
      const custom = task.kind === 'preset_run' ? (await listCustomPresets(this)).items.find(item=>item.name===args.name) : null
      const source = args.url === undefined ? {asset_id:args.asset_id} : {url:args.url}
      const result = custom
        ? await runCustomPreset(this,custom,source,(name,step)=>request('call',{name,args:step}))
        : await request(method,parameters)
      if (task.state === 'cancelled') return
      if (result.error || result.ok === false || result.failed > 0) throw new Error(JSON.stringify(result.error ?? result).slice(0,3000))
      if (Buffer.byteLength(JSON.stringify(result)) > 500000) throw new Error('Result exceeds the 500 KB metadata limit; output files remain in the media directory')
      const files = await artifacts(result,this.home)
      if (task.state === 'cancelled') return
      task.result = {...result,artifacts:files}
      if (task.kind === 'share_video' && !result.transcript_source) task.result.warning = 'No transcript was produced. Platform captions or a separately installed local Whisper model are required.'
      task.state = 'done'
    } catch (error) {
      if (task.state !== 'cancelled') {
        task.state = this.closed ? 'interrupted' : 'failed'
        task.error = errorText(error)
        if (error instanceof PresetExecutionError && error.partial?.artifacts?.length) {
          const files=await artifacts(error.partial,this.home).catch(()=>[])
          task.result = {title:error.partial.title,partial:true,artifacts:files}
        }
      }
    } finally {
      task.updatedAt = Date.now()
      await this.persist()
    }
  }
  find(id) {const task=this.tasks.find(t=>t.id===id);if(!task)throw new Error('Task not found in this user and Profile');return task}
  publicTask(task, progress) {
    return validateModel(contract,'task',structuredClone({origin:'studio',...task,...(progress ? {progress} : {})}))
  }
  async nativeJobs(signal) {
    if (!this.engine || ![...this.running.values()].some(worker => worker.requestId && ['download','preset_run'].includes(worker.task.kind))) return []
    try {
      const result = await this.engine.request('jobs', {}, {signal,timeout:5000})
      return result.summaries ?? []
    } catch (error) {
      if (signal?.aborted) throw error
      return []
    }
  }
  taskProgress(task, jobs) {
    const requestId = this.running.get(task.id)?.requestId
    if (!requestId) return undefined
    const job = jobs.find(item => item.requestId === requestId)
    if (!job) return undefined
    const progress = {title: job.title, phase: job.phase}
    for (const [field, value] of Object.entries({percent:job.pct,bytes:job.bytesDownloaded,total:job.bytesTotal,speed:job.speedBytesPerSecond,eta:job.etaSeconds})) {
      if (Number.isFinite(value) && value >= 0) progress[field] = value
    }
    return progress
  }
  async control(id, action, signal) {
    const task = this.find(id)
    if (action === 'cancel') return this.cancel(id)
    if (action === 'retry') {
      if (!['failed','interrupted','cancelled'].includes(task.state)) return {ok:false}
      return {ok:true,...await this.enqueue(task.kind,task.args,task.origin ?? 'studio',signal)}
    }
    if (task.kind !== 'download' || (action === 'pause' && !['queued','running'].includes(task.state)) || (action === 'resume' && task.state !== 'paused')) return {ok:false}
    const worker = this.running.get(task.id)
    // A task without a native request is still held by our admission queue.
    if (worker?.requestId) {
      const jobs = await this.nativeJobs(signal)
      const native = jobs.find(item => item.requestId === worker.requestId)
      if (!native || !['run','queue','pause'].includes(native.state)) return {ok:false}
      const result = await worker.engine.request('job-action',{id:native.id,action},{signal})
      if (!result.job || (action === 'pause' && result.job.state !== 'pause')) return {ok:false}
      if (!active.has(task.state)) return {ok:false}
    }
    task.state = action === 'pause' ? 'paused' : worker?.requestId ? 'running' : 'queued'
    task.updatedAt = Date.now()
    await this.persist()
    this.schedule()
    return {ok:true}
  }
  async cancel(id) {
    const task=this.find(id)
    if(!active.has(task.state))return {ok:false}
    const worker = this.running.get(task.id)
    if(worker?.requestId) {
      const reply=await worker.engine.cancel(worker.requestId)
      if(!reply.cancelled)return {ok:false}
    }
    task.state='cancelled';task.updatedAt=Date.now()
    await this.persist()
    this.schedule()
    return {ok:true}
  }
  async close() {
    this.closed=true
    await this.preferencesWrite
    await this.engine?.close()
    await this.scheduling?.catch(()=>{})
    await Promise.allSettled([...this.running.values()].map(worker => worker.promise))
    for(const task of this.tasks)if(active.has(task.state)){task.state='interrupted';task.error='Plugin stopped before completion; retry explicitly.';task.updatedAt=Date.now()}
    await this.persist()
  }
}
export class Workbench {
  constructor(dataDir,{engineFactory=home=>new Engine(home)}={}) {
    this.dataDir = dataDir
    this.engineFactory = engineFactory
    this.scopes = new Map()
    this.creating = new Map()
    this.allocation = Promise.resolve()
    this.closed = false
  }
  async scope(identity) {
    if(this.closed)throw new Error('Plugin stopped')
    const key=identityKey(identity)
    const existing = this.scopes.get(key) ?? this.creating.get(key)
    if (existing) return existing
    const entry = this.allocation.then(async () => {
      if (this.closed) throw new Error('Plugin stopped')
      if (this.scopes.size >= 8) {
        const idle = [...this.scopes.entries()]
          .filter(([,scope])=>!scope.requests&&!scope.busy&&!scope.tasks.some(t=>active.has(t.state))&&!scope.engine?.pending?.size)
          .sort((a,b)=>a[1].lastUsed-b[1].lastUsed)[0]
        if(!idle)throw new Error('Eight media workspaces are busy. Wait for a task to finish.')
        this.scopes.delete(idle[0])
        await idle[1].close()
      }
      const scope = await new Scope(path.join(this.dataDir,'workspaces',key),this.engineFactory).init()
      this.scopes.set(key,scope)
      return scope
    }).finally(() => this.creating.delete(key))
    this.creating.set(key,entry)
    this.allocation = entry.catch(()=>{})
    return entry
  }
  async invoke(name,input,identity,signal,origin='studio') {
    if(signal?.aborted)throw new Error('Request cancelled')
    const declaration=contract.rpc[name]
    if(!declaration)throw new Error('Unknown RPC')
    validateModel(contract,declaration.input,input)
    const scope=await this.scope(identity)
    scope.lastUsed=Date.now()
    scope.requests++
    try {
      return await this.invokeScoped(scope,name,input,signal,origin,declaration)
    } finally {
      scope.requests--
    }
  }
  async invokeScoped(scope,name,input,signal,origin,declaration) {
    if (origin === 'assistant' && !(await readPreferences(scope)).assistant) throw new Error('Captae assistant tools are disabled for this workspace')
    if (signal?.aborted) throw new Error('Request cancelled')
    let output
    switch(name) {
      case 'status': {
        let dependencies=[],message='',ready=false
        try { const native=await (await scope.native()).request('status',{}, {signal}); dependencies=(native.dependencies??[]).map(d=>({name:String(d.name),available:!!d.available,version:String(d.version??d.path??'').slice(0,300)})); ready=['ffmpeg','ffprobe','yt-dlp','aria2c'].every(name=>dependencies.some(x=>x.name===name&&x.available)); message=ready?'Local media engine is ready. Whisper speech recognition and AI translation are optional and not configured by this plugin.':'Install the missing external media tools; see README. Files and processes run on the Studio server.' }
        catch(e) {if(signal?.aborted)throw e;message=errorText(e)}
        output={ready,version:`${pluginVersion} / Captae 0.3.0`,platform:`${process.platform}-${process.arch}`,dependencies,dataDir:scope.home,message};break
      }
      case 'library': {
        const limit = input.limit ?? 30
        const offset = input.offset ?? 0
        const result = await (await scope.native()).request('library', {q:input.q ?? '',limit,offset,...(input.type ? {type:input.type} : {})}, {signal})
        output = {items:result.items.slice(0,limit),count:result.count,truncated:result.count > offset + limit}
        break
      }
      case 'categories': {const result=await scope.call('library_categories',{},signal);output={items:Array.isArray(result)?result:result.categories??result.items??[]};break}
      case 'asset': output = await readAsset(scope,input.assetId,signal);break
      case 'asset-file': output = await readAssetFile(scope,input,signal);break
      case 'preferences': output = await readPreferences(scope);break
      case 'save-preferences': output = await scope.updatePreferences(input,signal);break
      case 'presets': {
        const [builtIn, custom] = await Promise.all([readPresets(scope,signal),listCustomPresets(scope)])
        output = {items:[...builtIn.items,...custom.items.map(preset=>({
          name:preset.name,custom:true,available:true,
          steps:preset.steps.map(step=>`${step.kind}${step.args.format ? ` · ${step.args.format.toUpperCase()}` : ''}`),
        }))]}
        break
      }
      case 'save-preset': {
        const reserved = (await readPresets(scope,signal)).items
        if (reserved.some(preset=>preset.name.normalize('NFC')===input.name.trim().normalize('NFC'))) throw new Error('Choose a name different from the built-in presets')
        await saveCustomPreset(scope,input)
        output={ok:true}
        break
      }
      case 'delete-preset': output = await deleteCustomPreset(scope,input.name);break
      case 'probe': {
        const result = await (await scope.native()).request('probe',{url:mediaUrl(input.url)},{signal})
        output = {
          qualities: (result.qualities ?? []).filter(entry => typeof entry.label === 'string').slice(0,50).map(entry => ({
            label:entry.label.slice(0,100),
            ...(Number.isSafeInteger(entry.height) && entry.height > 0 ? {height:entry.height} : {}),
            ...(Number.isSafeInteger(entry.bytes) && entry.bytes >= 0 ? {bytes:entry.bytes} : {}),
          })),
          choose: result.choose === true,
        }
        if (typeof result.title === 'string') output.title = result.title.slice(0,1000)
        if (typeof result.site === 'string') output.site = result.site.slice(0,300)
        if (Number.isFinite(result.duration) && result.duration >= 0) output.duration = result.duration
        if (Number.isSafeInteger(result.size) && result.size >= 0) output.size = result.size
        break
      }
      case 'start': output=await scope.enqueue(input.kind,input.args,origin,signal);break
      case 'details': {
        const jobs = await scope.nativeJobs(signal)
        await scope.writeChain
        const task = scope.find(input.id)
        output = scope.publicTask(task,scope.taskProgress(task,jobs))
        break
      }
      case 'jobs': {
        const jobs = await scope.nativeJobs(signal)
        await scope.writeChain
        // Keep the progress list small. Full outputs are obtained from details.
        output = {items:scope.tasks.slice().reverse().map(t => {
          const brief = scope.publicTask(t,scope.taskProgress(t,jobs))
          if (brief.result) brief.result = Object.fromEntries(Object.entries(brief.result).filter(([key])=>['title','asset_id','type','duration'].includes(key)))
          return brief
        }),truncated:scope.historyTruncated||scope.tasks.length>=200}
        break
      }
      case 'task-action': output = await scope.control(input.id,input.action,signal);break
      case 'cancel': output=await scope.cancel(input.id);break
      case 'artifact': {
        const task=scope.find(input.taskId)
        if((task.state!=='done'&&!task.result?.partial)||!task.result?.artifacts?.some(a=>a.path===input.path))throw new Error('Only an exact completed-task output file may be read')
        const root=await realpath(scope.home),file=await realpath(input.path)
        if(!inside(root,file))throw new Error('Artifact is outside this workspace')
        const handle=await open(file,'r')
        try {
          const info=await handle.stat();const offset=input.offset??0
          if(!info.isFile()||offset>info.size)throw new Error('Invalid artifact or offset')
          const buffer=Buffer.alloc(Math.min(256*1024,info.size-offset));const {bytesRead}=await handle.read(buffer,0,buffer.length,offset)
          output={name:path.basename(file),mime:mime(file),base64:buffer.subarray(0,bytesRead).toString('base64'),eof:offset+bytesRead>=info.size,total:info.size,offset:offset+bytesRead}
        }finally{await handle.close()}
        break
      }
    }
    // Shared native metadata is bounded before crossing Studio’s 2 MB JSON bridge.
    if(Buffer.byteLength(JSON.stringify(output))>1500000)throw new Error('Response is too large; narrow the library search or query task details individually')
    return validateModel(contract,declaration.output,output)
  }
  async close() {
    if (this.closed) return
    this.closed = true
    await this.allocation
    await Promise.allSettled([...this.scopes.values()].map(scope => scope.close()))
  }
}
