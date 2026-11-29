import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, writeFile, rm, symlink, chmod } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { Workbench, identityKey, validateOperation } from '../lib/workbench.mjs'
import { Engine } from '../lib/engine.mjs'

const alice = {userId:1,profile:'default'}
const bob = {userId:2,profile:'default'}
const project = {userId:1,profile:'project'}
const tick = () => new Promise(resolve => setTimeout(resolve,5))
async function eventually(fn) {
  for(let i=0;i<200;i++) {if(await fn())return;await tick()}
  assert.fail('condition did not become true within 1 second')
}
function deferred() {
  let resolve,reject
  const promise=new Promise((a,b)=>{resolve=a;reject=b})
  promise.catch(()=>{})
  return {promise,resolve,reject}
}
class FakeEngine {
  constructor(home) {this.home=home;this.calls=[];this.closed=false;this.next=1;this.pending=new Map();this.cancelled=true;this.dependencies=[{name:'ffmpeg',available:true,version:'test'},{name:'ffprobe',available:true,version:'test'},{name:'yt-dlp',available:true,version:'test'},{name:'aria2c',available:true,version:'test'}]}
  async open() {}
  async request(method,params={},options={}) {
    if(method==='status')return {dependencies:this.dependencies}
    if(method==='jobs')return {jobs:[],summaries:[]}
    if(method==='library')return {count:1,items:[{id:1,title:this.home}]}
    if(method==='set-download-limit')return {ok:true}
    if(method==='call'&&params.name==='library_query')return {items:[{id:1,title:this.home}]}
    if(method==='call'&&params.name==='library_categories')return []
    const id=String(this.next++),done=deferred()
    options.onId?.(id)
    this.calls.push({id,method,params,done})
    this.pending.set(id,done)
    return done.promise.finally(()=>this.pending.delete(id))
  }
  async cancel(id) {
    if(this.cancelled)this.pending.get(id)?.reject(new Error('Operation cancelled'))
    return {id,cancelled:this.cancelled}
  }
  async close() {this.closed=true;for(const done of this.pending.values())done.reject(new Error('Engine closed'))}
}
async function fixture(t) {
  const data=await mkdtemp(path.join(tmpdir(),'captae-plugin-unit-'))
  const engines=[]
  const workbench=new Workbench(data,{engineFactory:home=>{const engine=new FakeEngine(home);engines.push(engine);return engine}})
  t.after(async()=>{await workbench.close();await rm(data,{recursive:true,force:true})})
  return {data,workbench,engines,invoke:(name,input,identity=alice)=>workbench.invoke(name,input,identity)}
}
async function start(f,args={url:'https://example.com/clip.mp4'}) {
  const {id}=await f.invoke('start',{kind:'download',args})
  await eventually(()=>f.engines.some(e=>e.calls.length))
  return id
}
async function finish(f,id,result={asset_id:1}) {
  const engine=f.engines.find(e=>e.pending.size)
  engine.calls.find(c=>engine.pending.has(c.id)).done.resolve(result)
  await eventually(async()=>['done','failed'].includes((await f.invoke('details',{id})).state))
  return f.invoke('details',{id})
}

test('trusted identity hashing is stable and partitions both user and Profile',()=>{
  assert.equal(identityKey(alice),identityKey({...alice}))
  assert.notEqual(identityKey(alice),identityKey(bob))
  assert.notEqual(identityKey(alice),identityKey(project))
  for(const bad of [null,{}, {userId:'1',profile:'default'}, {userId:0,profile:'default'}, {userId:1,profile:''}])assert.throws(()=>identityKey(bad),/trusted Studio/)
})

test('operation validation rejects executable, output-path, file URL and language injection',()=>{
  for(const args of [{asset_id:1,format:'mp4',path:'/etc/passwd'}, {asset_id:1,format:'mp4',output:'/tmp/a.mp4'}, {asset_id:1,format:'mp4',ffmpeg_args:['-y']}])assert.throws(()=>validateOperation('convert',args),/unknown property/)
  for(const url of ['file:///etc/passwd','ftp://example.com/a','https://user:password@example.com/a'])assert.throws(()=>validateOperation('download',{url}))
  assert.throws(()=>validateOperation('subtitle',{asset_id:1,language:'中文'}),/ASCII language/)
  assert.throws(()=>validateOperation('trim',{asset_id:1,start:'10',end:'1'}),/end must be after/)
  assert.throws(()=>validateOperation('trim',{asset_id:1,start:'00:99:00',end:'10000'}),/Use seconds/)
  assert.throws(()=>validateOperation('concat',{inputs:[1]}),/at least two/)
  assert.deepEqual(validateOperation('trim',{asset_id:1,start:'00:00:01.5',end:'2.5'}),{asset_id:1,start:'00:00:01.5',end:'2.5'})
})

test('native library and tasks are isolated across user and Profile',async t=>{
  const f=await fixture(t)
  const a=await f.invoke('library',{}),b=await f.invoke('library',{},bob),p=await f.invoke('library',{},project)
  assert.notEqual(a.items[0].title,b.items[0].title)
  assert.notEqual(a.items[0].title,p.items[0].title)
  const id=await start(f)
  await assert.rejects(f.invoke('details',{id},bob),/not found/)
  await assert.rejects(f.invoke('cancel',{id},project),/not found/)
  assert.equal((await f.invoke('jobs',null,bob)).items.length,0)
  await finish(f,id)
})

test('accepted tasks remain running until native completion, and native errors persist as failed',async t=>{
  const f=await fixture(t),id=await start(f)
  assert.equal((await f.invoke('details',{id})).state,'running')
  f.engines[0].calls[0].done.reject(new Error('DOWNLOAD_FAILED: fixture server returned 404'))
  await eventually(async()=>(await f.invoke('details',{id})).state==='failed')
  const failed=await f.invoke('details',{id})
  assert.match(failed.error,/404/)
  assert.equal(failed.result,undefined)
})

test('queued cancellation prevents native execution; running cancellation is confirmed',async t=>{
  const f=await fixture(t),first=await start(f)
  const second=(await f.invoke('start',{kind:'convert',args:{asset_id:1,format:'mp3'}})).id
  assert.equal((await f.invoke('details',{id:second})).state,'queued')
  assert.deepEqual(await f.invoke('cancel',{id:second}),{ok:true})
  assert.deepEqual(await f.invoke('cancel',{id:first}),{ok:true})
  await eventually(()=>f.engines[0].pending.size===0)
  assert.equal((await f.invoke('details',{id:first})).state,'cancelled')
  assert.equal((await f.invoke('details',{id:second})).state,'cancelled')
  assert.equal(f.engines[0].calls.length,1)
})

test('a refused native cancellation must not be reported as cancelled',async t=>{
  const f=await fixture(t),id=await start(f)
  f.engines[0].cancelled=false
  const result=await f.invoke('cancel',{id})
  assert.equal(result.ok,false)
  assert.equal((await f.invoke('details',{id})).state,'running')
  await finish(f,id)
})

test('persistent ledger never contains transport request ids while another task is accepted',async t=>{
  const f=await fixture(t),id=await start(f)
  await f.invoke('start',{kind:'convert',args:{asset_id:1,format:'mp3'}})
  const ledger=JSON.parse(await readFile(path.join(f.data,'workspaces',identityKey(alice),'tasks.json'),'utf8'))
  assert.equal(Object.hasOwn(ledger.tasks.find(task=>task.id===id),'requestId'),false)
  await f.invoke('cancel',{id})
})

test('completed task results survive restart; unfinished records become interrupted without replay',async t=>{
  const f=await fixture(t),id=await start(f)
  await finish(f,id,{asset_id:7,title:'persisted'})
  await f.workbench.close()
  const calls=[]
  const restored=new Workbench(f.data,{engineFactory:home=>{calls.push(home);return new FakeEngine(home)}})
  t.after(()=>restored.close())
  assert.equal((await restored.invoke('details',{id},alice)).result.title,'persisted')
  assert.equal(calls.length,0)
  await restored.close()
  const file=path.join(f.data,'workspaces',identityKey(alice),'tasks.json')
  const ledger=JSON.parse(await readFile(file,'utf8'))
  ledger.tasks[0].state='running';delete ledger.tasks[0].result
  await writeFile(file,JSON.stringify(ledger))
  const interrupted=new Workbench(f.data,{engineFactory:()=>{throw new Error('must not replay')}})
  t.after(()=>interrupted.close())
  assert.equal((await interrupted.invoke('details',{id},alice)).state,'interrupted')
})

test('artifact reads are chunked and reject unlisted files, other identities and escaped symlinks',async t=>{
  const f=await fixture(t),id=await start(f)
  const home=f.engines[0].home,file=path.join(home,'example.srt')
  const bytes=Buffer.alloc(300000,65)
  await writeFile(file,bytes)
  const done=await finish(f,id,{path:file,asset_id:1})
  assert.equal(done.result.artifacts[0].size,bytes.length)
  const chunk=await f.invoke('artifact',{taskId:id,path:file})
  assert.equal(Buffer.from(chunk.base64,'base64').length,256*1024)
  assert.equal(chunk.eof,false)
  const final=await f.invoke('artifact',{taskId:id,path:file,offset:chunk.offset})
  assert.equal(final.eof,true)
  assert.equal(final.offset,bytes.length)
  await assert.rejects(f.invoke('artifact',{taskId:id,path:path.join(home,'tasks.json')}),/exact completed-task/)
  await assert.rejects(f.invoke('artifact',{taskId:id,path:file},bob),/not found/)
  await assert.rejects(f.invoke('artifact',{taskId:id,path:file,offset:bytes.length+1}),/offset/)
  await rm(file)
  const outside=path.join(f.data,'outside.txt')
  await writeFile(outside,'private unrelated file')
  await symlink(outside,file)
  await assert.rejects(f.invoke('artifact',{taskId:id,path:file}),/outside this workspace/)
})

test('missing dependency metadata cannot report media engine ready',async t=>{
  const f=await fixture(t)
  const scope=await f.workbench.scope(alice)
  const engine=await scope.native()
  engine.dependencies=[]
  const status=await f.invoke('status',null)
  assert.equal(status.ready,false)
})

test('closing workbench rejects new requests, closes native engines and interrupts running tasks',async t=>{
  const f=await fixture(t),id=await start(f)
  await f.workbench.close()
  assert.equal(f.engines[0].closed,true)
  const ledger=JSON.parse(await readFile(path.join(f.data,'workspaces',identityKey(alice),'tasks.json'),'utf8'))
  assert.equal(ledger.tasks.find(t=>t.id===id).state,'interrupted')
  await assert.rejects(f.invoke('jobs',null),/Plugin stopped/)
})

test('completion racing with a refused cancellation preserves a terminal task result',async t=>{
  const f=await fixture(t),id=await start(f)
  const gate=deferred(),engine=f.engines[0]
  engine.cancel=()=>gate.promise
  const cancellation=f.invoke('cancel',{id})
  // Ensure the cancellation handler entered its native await before completing media work.
  await tick()
  engine.calls[0].done.resolve({asset_id:9,title:'finished before cancellation'})
  await eventually(()=>engine.pending.size===0)
  await tick()
  gate.resolve({cancelled:false})
  assert.deepEqual(await cancellation,{ok:false})
  const task=await f.invoke('details',{id})
  assert.equal(task.state,'done')
  assert.equal(task.result.title,'finished before cancellation')
})

test('large retained task metadata cannot prevent a later successful task from persisting',async t=>{
  const f=await fixture(t)
  const scope=await f.workbench.scope(alice)
  const now=Date.now()
  scope.tasks=Array.from({length:16},(_,i)=>({id:`historical-${i}`,kind:'download',state:'done',args:{url:`https://example.com/${i}.mp4`},result:{description:'x'.repeat(490000)},createdAt:now+i,updatedAt:now+i}))
  await scope.persist()
  const id=await start(f)
  await finish(f,id,{asset_id:100,description:'y'.repeat(490000)})
  await tick()
  const file=path.join(f.data,'workspaces',identityKey(alice),'tasks.json')
  const ledger=JSON.parse(await readFile(file,'utf8'))
  assert.equal(ledger.tasks.find(task=>task.id===id).state,'done')
  assert.ok(Buffer.byteLength(JSON.stringify(ledger))<=8000000)
})

test('inactive workspace handles do not impose a lifetime limit of eight Profiles',async t=>{
  const f=await fixture(t)
  for(let i=0;i<9;i++) {
    const result=await f.invoke('status',null,{userId:1,profile:`profile-${i}`})
    assert.equal(result.ready,true)
  }
})

test('closing a transport during asynchronous launch cannot leave a child process running',async t=>{
  const data=await mkdtemp(path.join(tmpdir(),'captae-transport-lifecycle-'))
  const executable=path.join(data,'fixture-engine.mjs')
  await writeFile(executable,'#!/usr/bin/env node\nprocess.stdin.resume()\n')
  await chmod(executable,0o755)
  const engine=new Engine(data,{executable})
  t.after(async()=>{
    if(engine.child?.exitCode===null){engine.child.stdin.end();engine.child.kill('SIGKILL')}
    await rm(data,{recursive:true,force:true})
  })
  const starting=engine.open()
  await engine.close()
  await assert.rejects(starting,/closed|stopped|unavailable/i)
  await tick()
  assert.ok(!engine.child || engine.child.exitCode!==null || engine.child.signalCode!==null,'transport close returned before its new child was shut down')
})

test('unsupported playlist selection is reported as a failure and its native waiting job is cancelled',async t=>{
  const f=await fixture(t)
  const scope=await f.workbench.scope(alice)
  const native=await scope.native()
  const actions=[]
  const original=native.request.bind(native)
  native.request=async(method,params,options)=>{
    if(method==='job-action'){actions.push(params);return {id:params.id,action:params.action,job:null}}
    return original(method,params,options)
  }
  const id=await start(f)
  const result=await finish(f,id,{job_id:42,status:'choose',entries:[{id:'a'},{id:'b'}]})
  assert.equal(result.state,'failed');assert.match(result.error,/individual video/)
  assert.deepEqual(actions,[{id:42,action:'cancel'}])
})

test('concurrent requests share the same ninth workspace and one managed engine', async t => {
  const f = await fixture(t)
  for (let index = 1; index <= 8; index++) await f.workbench.scope({userId:1,profile:`idle-${index}`})
  const ninth = {userId:1,profile:'ninth'}
  const scopes = await Promise.all([f.workbench.scope(ninth),f.workbench.scope(ninth)])
  assert.equal(scopes[0],scopes[1])
  await Promise.all(scopes.map(scope=>scope.native()))
  assert.equal(f.engines.length,1)
  await f.workbench.close()
  assert.equal(f.engines[0].closed,true)
})

test('a request aborted before durable acceptance does not start a download', async t => {
  const f = await fixture(t)
  await f.workbench.scope(alice)
  const signal = new AbortController()
  const starting = f.workbench.invoke('start',{kind:'download',args:{url:'https://example.com/clip.mp4'}},alice,signal.signal)
  signal.abort()
  await assert.rejects(starting,/Request cancelled/)
  assert.equal((await f.invoke('jobs',null)).items.length,0)
  assert.equal(f.engines.length,0)
})

test('disabling assistant access stops accepted assistant tasks that have not started', async t => {
  const f = await fixture(t)
  const prefs = await f.invoke('preferences',null)
  await f.invoke('save-preferences',{...prefs,parallel:1})
  const running = await start(f)
  const queued = await f.workbench.invoke('start',{kind:'download',args:{url:'https://example.com/next.mp4'}},alice,undefined,'assistant')
  assert.equal((await f.invoke('details',{id:queued.id})).state,'queued')
  await f.invoke('save-preferences',{...prefs,parallel:1,assistant:false})
  await eventually(async()=> (await f.invoke('details',{id:queued.id})).state==='cancelled')
  await finish(f,running)
  assert.equal(f.engines[0].calls.length,1)
})

test('concurrent downloads cannot exceed the workspace queue capacity', async t => {
  const f = await fixture(t)
  const results = await Promise.allSettled(Array.from({length:30},(_,index)=>f.invoke('start',{
    kind:'download',args:{url:`https://example.com/clip-${index}.mp4`},
  })))
  assert.equal(results.filter(result=>result.status==='fulfilled').length,24)
  assert.ok(results.filter(result=>result.status==='rejected').every(result=>/Queue is full/.test(result.reason.message)))
  assert.equal((await f.invoke('jobs',null)).items.length,24)
})
