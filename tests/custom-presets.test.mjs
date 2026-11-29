import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { listCustomPresets, saveCustomPreset, deleteCustomPreset, runCustomPreset, PresetExecutionError } from '../lib/custom-presets.mjs'

const conversion={name:'Review copy',steps:[{kind:'convert',args:{format:'mp4'}}]}
async function fixture(t){
  const directory=await mkdtemp(path.join(tmpdir(),'captae-custom-presets-'))
  const home=path.join(directory,'home');await mkdir(home)
  t.after(()=>rm(directory,{recursive:true,force:true}))
  return {directory,home,scope:{home}}
}

test('custom recipes persist, update in place and isolate workspace identities',async t=>{
  const f=await fixture(t)
  assert.deepEqual(await listCustomPresets(f.scope),{items:[]})
  const saved=await saveCustomPreset(f.scope,conversion)
  assert.equal(saved.name,'Review copy');assert.equal(saved.steps[0].args.format,'mp4')
  assert.ok(saved.createdAt>0);assert.ok(saved.updatedAt>=saved.createdAt)
  const edited=await saveCustomPreset(f.scope,{...conversion,steps:[{kind:'convert',args:{format:'mp3'}}]})
  assert.equal(edited.createdAt,saved.createdAt)
  assert.equal((await listCustomPresets({home:f.home})).items.length,1)
  assert.equal((await listCustomPresets(f.scope)).items[0].steps[0].args.format,'mp3')
  const other=path.join(f.directory,'other');await mkdir(other)
  assert.deepEqual(await listCustomPresets({home:other}),{items:[]})
  assert.equal((await readdir(f.home)).some(file=>file.endsWith('.tmp')),false)
})

test('concurrent writes enforce the twenty-recipe limit without losing accepted recipes',async t=>{
  const f=await fixture(t)
  const results=await Promise.allSettled(Array.from({length:21},(_,i)=>saveCustomPreset(f.scope,{...conversion,name:`Preset ${i}`})))
  assert.equal(results.filter(r=>r.status==='fulfilled').length,20)
  assert.equal(results.filter(r=>r.status==='rejected').length,1)
  assert.match(results.find(r=>r.status==='rejected').reason.message,/at most 20/)
  const stored=await listCustomPresets(f.scope)
  assert.equal(stored.items.length,20)
  assert.equal(new Set(stored.items.map(item=>item.name)).size,20)
  assert.ok(JSON.parse(await readFile(path.join(f.home,'custom-presets.json'),'utf8')).items.length===20)
})

test('deleting a recipe removes only its record and leaves media files intact',async t=>{
  const f=await fixture(t),media=path.join(f.home,'keep.mp4')
  await writeFile(media,'actual retained media')
  await saveCustomPreset(f.scope,conversion)
  assert.deepEqual(await deleteCustomPreset(f.scope,'Review copy'),{ok:true})
  assert.deepEqual(await deleteCustomPreset(f.scope,'Review copy'),{ok:false})
  assert.deepEqual(await listCustomPresets(f.scope),{items:[]})
  assert.equal(await readFile(media,'utf8'),'actual retained media')
})

test('recipes reject unknown operations, paths, commands and invalid step arguments',async t=>{
  const f=await fixture(t)
  const invalid=[
    {...conversion,path:'/etc/passwd'},
    {...conversion,steps:[]},
    {...conversion,steps:Array(6).fill(conversion.steps[0])},
    {...conversion,steps:[{kind:'shell',args:{command:'echo unsafe'}}]},
    {...conversion,steps:[{kind:'convert',args:{format:'mp4',output:'/tmp/out.mp4'}}]},
    {...conversion,steps:[{kind:'convert',args:{format:'mp4',ffmpeg_args:['-y']}}]},
    {...conversion,steps:[{kind:'convert',args:{format:'mp4',asset_id:99}}]},
    {...conversion,steps:[{kind:'trim',args:{start:'8',end:'2'}}]},
    {...conversion,steps:[{kind:'trim',args:{start:'0',end:'2',mute:'true'}}]},
    {...conversion,steps:[{kind:'subtitle',args:{language:'中文'}}]},
    {...conversion,steps:[{kind:'subtitle',args:{source:'shell',format:'srt'}}]},
    {...conversion,steps:[{kind:'share_video',args:{max_frames:13}}]}
  ]
  for(const draft of invalid)await assert.rejects(saveCustomPreset(f.scope,draft))
  assert.deepEqual(await listCustomPresets(f.scope),{items:[]})
})

test('corrupt and symlinked stores fail without replacing existing bytes',async t=>{
  const f=await fixture(t),file=path.join(f.home,'custom-presets.json')
  await writeFile(file,'{ broken')
  await assert.rejects(saveCustomPreset(f.scope,conversion),/existing store has not been changed/)
  assert.equal(await readFile(file,'utf8'),'{ broken')
  await rm(file)
  const outside=path.join(f.directory,'outside.json');await writeFile(outside,'{"private":true}')
  await symlink(outside,file)
  await assert.rejects(listCustomPresets(f.scope))
  assert.equal(await readFile(outside,'utf8'),'{"private":true}')
})

test('a URL run really downloads first and chains media ids while collecting subtitle outputs',async t=>{
  const f=await fixture(t),calls=[]
  const names=['download.mp4','trimmed.mp4','captions.srt','converted.mp3']
  for(const filename of names)await writeFile(path.join(f.home,filename),filename)
  const recipe={name:'Reusable clip',steps:[
    {kind:'trim',args:{start:'1',end:'3',precise:true}},
    {kind:'subtitle',args:{source:'platform',format:'srt',language:'en'}},
    {kind:'convert',args:{format:'mp3'}}
  ]}
  const run=async(kind,args)=>{
    calls.push({kind,args})
    if(kind==='download')return {asset_id:1,path:path.join(f.home,names[0])}
    if(kind==='trim')return {asset_id:2,path:path.join(f.home,names[1])}
    if(kind==='subtitle')return {asset_id:99,path:path.join(f.home,names[2])}
    if(kind==='convert')return {asset_id:3,path:path.join(f.home,names[3])}
    throw new Error('unexpected operation')
  }
  const result=await runCustomPreset(f.scope,recipe,{url:'https://example.com/clip.mp4'},run)
  assert.deepEqual(calls.map(call=>call.kind),['download','trim','subtitle','convert'])
  assert.deepEqual(calls[0].args,{url:'https://example.com/clip.mp4',wait:true})
  assert.equal(calls[1].args.asset_id,1)
  assert.equal(calls[2].args.asset_id,2)
  assert.equal(calls[3].args.asset_id,2,'subtitle ids must not replace the current media target')
  assert.equal(result.asset_id,3);assert.equal(result.title,'Reusable clip')
  assert.equal(result.artifacts.length,4)
  assert.ok(result.artifacts.some(file=>file.name==='captions.srt'&&file.mime==='application/x-subrip'))
  assert.deepEqual(result.steps.map(step=>step.index),[0,1,2,3])
})

test('asset-input runs never download and invalid URL or mixed targets never invoke the runner',async t=>{
  const f=await fixture(t),calls=[]
  const run=async(kind,args)=>{calls.push({kind,args});return {asset_id:11}}
  const result=await runCustomPreset(f.scope,conversion,{asset_id:10},run)
  assert.equal(calls.length,1);assert.equal(calls[0].kind,'convert');assert.equal(calls[0].args.asset_id,10);assert.equal(result.asset_id,11)
  for(const input of [{},{asset_id:1,url:'https://example.com/a'}, {asset_id:-1}, {url:'file:///etc/passwd'}, {url:'https://user:pass@example.com/a'}, {asset_id:1,path:'/tmp/a'}])await assert.rejects(runCustomPreset(f.scope,conversion,input,run))
  assert.equal(calls.length,1)
})

test('step failure reports its index and keeps successful outputs and the latest actual media id',async t=>{
  const f=await fixture(t),file=path.join(f.home,'completed.mp4')
  await writeFile(file,'kept actual output')
  const recipe={name:'Partly completed',steps:[{kind:'convert',args:{format:'mp4'}},{kind:'subtitle',args:{source:'platform',language:'en'}}]}
  let calls=0
  await assert.rejects(runCustomPreset(f.scope,recipe,{asset_id:1},async(kind)=>{
    calls++
    if(kind==='convert')return {asset_id:2,path:file}
    throw new Error('No platform captions are available')
  }),error=>{
    assert.ok(error instanceof PresetExecutionError)
    assert.equal(error.step,2);assert.equal(error.kind,'subtitle');assert.equal(error.code,'PRESET_STEP_FAILED')
    assert.match(error.message,/step 2/);assert.match(error.message,/Completed outputs have been kept/)
    assert.equal(error.partial.asset_id,2);assert.equal(error.partial.steps.length,1);assert.equal(error.partial.artifacts[0].name,'completed.mp4')
    return true
  })
  assert.equal(calls,2)
  assert.equal(await readFile(file,'utf8'),'kept actual output')
})

test('semantic native failures and out-of-workspace output symlinks cannot appear as successful recipes',async t=>{
  const f=await fixture(t)
  await assert.rejects(runCustomPreset(f.scope,conversion,{asset_id:1},async()=>({ok:false,error:{message:'failed'}})),/step 1/)
  const outside=path.join(f.directory,'unrelated.mp4'),link=path.join(f.home,'escaped.mp4')
  await writeFile(outside,'unrelated');await symlink(outside,link)
  await assert.rejects(runCustomPreset(f.scope,conversion,{asset_id:1},async()=>({asset_id:2,path:link})),error=>{
    assert.match(error.message,/outside this media workspace/)
    assert.deepEqual(error.partial.artifacts,[])
    return true
  })
})
