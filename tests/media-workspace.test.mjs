import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, readFile, rm, symlink, readdir, truncate, realpath } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { DEFAULT_PREFERENCES, readPreferences, savePreferences, readAsset, readAssetFile, readPresets } from '../lib/media-workspace.mjs'

async function fixture(t) {
  const directory=await mkdtemp(path.join(tmpdir(),'captae-workspace-'))
  const home=path.join(directory,'home');await mkdir(home)
  const assets=new Map(),calls=[]
  const original=path.join(home,'clip.mp4'),thumb=path.join(home,'clip.jpg'),preview=path.join(home,'preview.mp4')
  await writeFile(original,Buffer.alloc(300000,65));await writeFile(thumb,'real thumbnail bytes');await writeFile(preview,'real preview bytes')
  assets.set(1,{id:1,type:'video',title:'A fixture video',path:original,thumb,exists:true,bytes:1})
  const engine={async request(method,params,options={}){
    calls.push({method,params,signal:options.signal})
    if(method==='asset')return structuredClone(assets.get(params.id)??null)
    if(method==='preview')return {path:preview,mime:'video/mp4',duration:15,height:480}
    if(method==='safe-preset-list')return {items:[{name:'Review copy',steps:[{kind:'convert',format:'mp4'}],available:true},{name:'Transcribe',steps:[{kind:'subtitle'}],available:false,reason:'Local Whisper is not installed'}]}
    throw new Error('Unexpected test request')
  }}
  const scope={home,async native(){return engine}}
  t.after(()=>rm(directory,{recursive:true,force:true}))
  return {directory,home,assets,calls,original,thumb,preview,engine,scope}
}

test('preferences read complete independent defaults and atomically serialize concurrent saves',async t=>{
  const f=await fixture(t)
  const defaults=await readPreferences(f.scope)
  assert.deepEqual(defaults,{format:'mp4',resolution:'best',parallel:2,assistant:true})
  defaults.parallel=4
  assert.equal((await readPreferences(f.scope)).parallel,2)
  const first={format:'mp3',resolution:'720',parallel:1,assistant:false}
  const second={format:'mkv',resolution:'1080',parallel:4,assistant:true}
  await Promise.all([savePreferences(f.scope,first),savePreferences(f.scope,second)])
  assert.deepEqual(await readPreferences(f.scope),second)
  assert.deepEqual(JSON.parse(await readFile(path.join(f.home,'preferences.json'),'utf8')),second)
  assert.equal((await readdir(f.home)).some(name=>name.endsWith('.tmp')),false)
})

test('preferences isolate scopes and preserve corrupt storage instead of silently replacing it',async t=>{
  const f=await fixture(t),other=path.join(f.directory,'other');await mkdir(other)
  await savePreferences(f.scope,{...DEFAULT_PREFERENCES,assistant:false})
  assert.equal((await readPreferences({home:other})).assistant,true)
  const file=path.join(f.home,'preferences.json')
  await writeFile(file,'{ broken json')
  await assert.rejects(readPreferences(f.scope),/preferences are invalid/)
  assert.equal(await readFile(file,'utf8'),'{ broken json')
  await assert.rejects(savePreferences(f.scope,{...DEFAULT_PREFERENCES,parallel:5}),/parallel: outside range/)
  await assert.rejects(savePreferences(f.scope,{...DEFAULT_PREFERENCES,token:'not-a-preference'}),/unknown property token/)
})

test('asset metadata is native, scoped and corrected by actual file state',async t=>{
  const f=await fixture(t)
  const result=await readAsset(f.scope,1)
  assert.equal(result.title,'A fixture video')
  assert.equal(result.bytes,300000)
  assert.equal(result.exists,true)
  assert.equal(result.thumb,await realpath(f.thumb))
  await rm(f.original);await rm(f.thumb)
  const missing=await readAsset(f.scope,1)
  assert.equal(missing.exists,false)
  assert.equal(missing.thumb,null)
  await assert.rejects(readAsset(f.scope,999),/not found/)
  await assert.rejects(readAsset(f.scope,-1),/positive library asset/)
})

test('asset path and thumbnail symlinks cannot escape the workspace',async t=>{
  const f=await fixture(t),outside=path.join(f.directory,'unrelated.mp4')
  await writeFile(outside,'unrelated file')
  await rm(f.original);await symlink(outside,f.original)
  await assert.rejects(readAsset(f.scope,1),/outside this workspace/)
  await rm(f.original);await writeFile(f.original,'restored original')
  await rm(f.thumb);await symlink(outside,f.thumb)
  await assert.rejects(readAssetFile(f.scope,{assetId:1,kind:'thumbnail'}),/outside this workspace/)
  f.assets.get(1).path=outside;f.assets.get(1).thumb=null
  await assert.rejects(readAsset(f.scope,1),/outside this workspace/)
})

test('original export reads bounded sequential chunks and thumbnail returns authentic bytes',async t=>{
  const f=await fixture(t)
  const first=await readAssetFile(f.scope,{assetId:1,kind:'original'})
  assert.equal(first.name,'clip.mp4');assert.equal(first.mime,'video/mp4')
  assert.equal(first.offset,256*1024);assert.equal(first.eof,false)
  const last=await readAssetFile(f.scope,{assetId:1,kind:'original',offset:first.offset})
  assert.equal(last.offset,300000);assert.equal(last.eof,true)
  assert.deepEqual(Buffer.concat([Buffer.from(first.base64,'base64'),Buffer.from(last.base64,'base64')]),await readFile(f.original))
  const thumbnail=await readAssetFile(f.scope,{assetId:1,kind:'thumbnail'})
  assert.equal(thumbnail.mime,'image/jpeg');assert.equal(Buffer.from(thumbnail.base64,'base64').toString(),'real thumbnail bytes')
  for(const offset of [-1,300001,Infinity,0.5])await assert.rejects(readAssetFile(f.scope,{assetId:1,kind:'original',offset}),/offset/)
})

test('preview calls the fixed native video preview and does not accept arbitrary output paths',async t=>{
  const f=await fixture(t)
  const output=await readAssetFile(f.scope,{assetId:1,kind:'preview'})
  assert.equal(output.mime,'video/mp4');assert.equal(Buffer.from(output.base64,'base64').toString(),'real preview bytes')
  assert.ok(f.calls.some(call=>call.method==='preview'&&call.params.asset_id===1&&Object.keys(call.params).length===1))
  f.assets.get(1).type='audio'
  await assert.rejects(readAssetFile(f.scope,{assetId:1,kind:'preview'}),/video asset is required/)
  f.assets.get(1).type='video'
  const outside=path.join(f.directory,'outside-preview.mp4');await writeFile(outside,'private')
  const request=f.engine.request.bind(f.engine)
  f.engine.request=(method,params,options)=>method==='preview'?Promise.resolve({path:outside}):request(method,params,options)
  await assert.rejects(readAssetFile(f.scope,{assetId:1,kind:'preview'}),/outside this workspace/)
})

test('missing files and browser size limits fail explicitly without allocating whole media',async t=>{
  const f=await fixture(t)
  await truncate(f.original,512*1024*1024+1)
  await assert.rejects(readAssetFile(f.scope,{assetId:1,kind:'original'}),/512 MiB browser export limit/)
  await rm(f.original)
  await assert.rejects(readAssetFile(f.scope,{assetId:1,kind:'original'}),/original media file is missing/)
  await assert.rejects(readAssetFile(f.scope,{assetId:1,kind:'preview'}),/original video is missing/)
})

test('native calls receive abort signals and aborted reads never return bytes',async t=>{
  const f=await fixture(t),controller=new AbortController()
  await readAsset(f.scope,1,controller.signal)
  assert.equal(f.calls[0].signal,controller.signal)
  controller.abort()
  await assert.rejects(readAssetFile(f.scope,{assetId:1,kind:'original'},controller.signal),{name:'AbortError'})
  const during=new AbortController(),request=f.engine.request.bind(f.engine)
  f.engine.request=async(method,params,options)=>{const value=await request(method,params,options);during.abort();return value}
  await assert.rejects(readAsset(f.scope,1,during.signal),{name:'AbortError'})
})

test('safe presets preserve real steps and prerequisite diagnosis but reject malformed catalogs',async t=>{
  const f=await fixture(t)
  const presets=await readPresets(f.scope)
  assert.equal(presets.items[0].name,'Review copy')
  assert.deepEqual(presets.items[0].steps,[{kind:'convert',format:'mp4'}])
  assert.equal(presets.items[1].available,false)
  assert.match(presets.items[1].reason,/Whisper/)
  f.engine.request=async()=>({items:[{name:'arbitrary',steps:'run a shell command',available:true}]})
  await assert.rejects(readPresets(f.scope),/invalid preset/)
})
