import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fixture, poll } from './fixtures.mjs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { Workbench } from '../lib/workbench.mjs'
const exec=promisify(execFile)
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const identity={userId:1,profile:'media-e2e'}
async function probe(file) {return JSON.parse((await exec('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file])).stdout)}
const run=process.env.CAPTAE_NATIVE_TEST==='1'?test:test.skip
run('real native media lifecycle: download, library, conversion, trim, concat, captions, sharing, cancel, persistence and isolation', {timeout:240000},async t=>{
  const root=await mkdtemp(path.join(tmpdir(),'captae-media-'))
  const media=await fixture(root)
  let wb=new Workbench(path.join(root,'data'))
  const call=(name,input=null)=>wb.invoke(name,input,identity)
  const completed=async(kind,args)=>{
    const {id}=await call('start',{kind,args});const task=await poll(call,id)
    assert.equal(task.state,'done',JSON.stringify(task));return task
  }
  const waitForTask=async(id,predicate)=>{
    const deadline=Date.now()+20000
    while(Date.now()<deadline) {
      const task=await call('details',{id})
      if(predicate(task)) return task
      if(['failed','done','cancelled','interrupted'].includes(task.state)) assert.fail(JSON.stringify(task))
      await sleep(200)
    }
    assert.fail(`Did not observe the expected state for ${id}`)
  }
  try{
    const status=await call('status');assert.equal(status.ready,true,JSON.stringify(status))
    const downloaded=await completed('download',{url:media.url+'/watch.html'})
    const asset=downloaded.result.asset_id;assert.ok(asset>0)
    assert.ok((await probe(downloaded.result.path)).streams.some(s=>s.codec_type==='video'))
    assert.ok((await call('library',{})).items.some(x=>x.id===asset))
    assert.ok((await call('library',{type:'video'})).items.some(x=>x.id===asset))
    assert.ok(!(await call('library',{type:'audio'})).items.some(x=>x.id===asset))
    const assetDetail=await call('asset',{assetId:asset})
    assert.equal(assetDetail.exists,true)
    assert.ok(assetDetail.bytes>1000)
    const preview=await call('asset-file',{assetId:asset,kind:'preview'})
    assert.equal(preview.mime,'video/mp4')
    assert.equal(preview.eof,true)
    const previewFile=path.join(root,'studio-preview.mp4')
    await writeFile(previewFile,Buffer.from(preview.base64,'base64'))
    const previewProbe=await probe(previewFile)
    assert.ok(previewProbe.streams.some(stream=>stream.codec_name==='h264' && stream.height<=480))
    assert.ok(Number(previewProbe.format.duration)<=15.1)
    const prefs=await call('preferences')
    assert.equal((await call('save-preferences',{...prefs,parallel:1,assistant:false})).ok,true)
    await assert.rejects(wb.invoke('library',{},identity,undefined,'assistant'),/assistant tools are disabled/)
    assert.equal((await call('save-preferences',prefs)).ok,true)
    const recipe={name:'Fixture clip and audio',steps:[{kind:'trim',args:{start:'0',end:'2',precise:true}},{kind:'convert',args:{format:'mp3'}}]}
    assert.equal((await call('save-preset',recipe)).ok,true)
    assert.ok((await call('presets')).items.some(preset=>preset.name===recipe.name && preset.custom && preset.available))
    const recipeTask=await completed('preset_run',{name:recipe.name,asset_id:asset})
    const recipeAsset=await call('asset',{assetId:recipeTask.result.asset_id})
    assert.equal(recipeAsset.fmt,'MP3')
    assert.ok(Math.abs(Number((await probe(recipeAsset.path)).format.duration)-2)<0.3)
    assert.equal((await call('delete-preset',{name:recipe.name})).ok,true)
    assert.equal((await call('asset',{assetId:recipeTask.result.asset_id})).exists,true)
    const converted=await completed('convert',{asset_id:asset,format:'mp3'})
    assert.ok((await probe(converted.result.path)).streams.every(s=>s.codec_type==='audio'))
    const clipped=await completed('trim',{asset_id:asset,start:'1',end:'3',precise:true})
    assert.ok(Math.abs(Number((await probe(clipped.result.path)).format.duration)-2)<0.3)
    const joined=await completed('concat',{inputs:[clipped.result.asset_id,clipped.result.asset_id]})
    assert.ok(Math.abs(Number((await probe(joined.result.path)).format.duration)-4)<0.5)
    const subtitles=await completed('subtitle',{asset_id:asset,source:'platform',language:'en',format:'srt'})
    assert.match(await readFile(subtitles.result.path,'utf8'),/A real local media test/)
    const chunk=await call('artifact',{taskId:subtitles.id,path:subtitles.result.path})
    assert.equal(chunk.eof,true);assert.match(Buffer.from(chunk.base64,'base64').toString(),/Captions survive/)
    await completed('library_set_category',{asset_id:asset,category:'Integration media'})
    assert.ok((await call('categories')).items.some(x=>x.name==='Integration media'))
    const tagged=await completed('library_add_tag',{asset_id:asset,tag:'pipeline-check'})
    assert.ok(tagged.result)
    assert.ok((await call('library',{q:'pipeline-check'})).items.some(x=>x.id===asset))
    const shared=await completed('share_video',{asset_id:asset,max_frames:2,language:'en'})
    assert.equal(shared.result.transcript_source,'platform');assert.ok(shared.result.frames.length>0)
    assert.match(shared.result.markdown,/A real local media test/)
    for(const file of shared.result.artifacts)assert.ok((await readFile(file.path)).length>0)
    const {id:failed}=await call('start',{kind:'download',args:{url:media.url+'/missing.mp4'}})
    assert.equal((await poll(call,failed)).state,'failed')
    const {id:slow}=await call('start',{kind:'download',args:{url:media.url+'/slow.mp4'}})
    await waitForTask(slow,task=>task.progress?.phase==='dl')
    assert.equal((await call('task-action',{id:slow,action:'pause'})).ok,true)
    assert.equal((await call('details',{id:slow})).state,'paused')
    assert.equal((await call('task-action',{id:slow,action:'resume'})).ok,true)
    assert.equal((await call('details',{id:slow})).state,'running')
    assert.equal((await call('cancel',{id:slow})).ok,true)
    assert.equal((await call('details',{id:slow})).state,'cancelled')
    await assert.rejects(call('artifact',{taskId:subtitles.id,path:'/etc/passwd'}),/exact completed-task/)
    const other=await wb.invoke('library',{}, {userId:2,profile:identity.profile});assert.deepEqual(other.items,[])
    await wb.close();wb=new Workbench(path.join(root,'data'))
    assert.ok((await call('library',{})).items.some(x=>x.id===asset))
    assert.equal((await call('details',{id:slow})).state,'cancelled')
    t.diagnostic('Real local HTTP/yt-dlp/aria2c/FFmpeg/SQLite pipeline verified, including SRT bytes, ffprobe streams/durations, cancellation and restart persistence.')
  }finally{await wb.close();await media.close();await rm(root,{recursive:true,force:true})}
})
