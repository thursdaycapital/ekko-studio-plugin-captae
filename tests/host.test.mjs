// Opt-in integration test: installs/updates only this plugin on the explicitly selected Studio host.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { fixture, poll } from './fixtures.mjs'
const run=process.env.CAPTAE_HOST_URL?test:test.skip
const release=JSON.parse(await readFile(new URL('../plugin.json',import.meta.url),'utf8')).version
run('real Studio install and authenticated RPC/tool media pipeline', {timeout:240000},async t=>{
  const base=new URL(process.env.CAPTAE_HOST_URL)
  assert.ok(['127.0.0.1','localhost','[::1]'].includes(base.hostname),'This fixture installer is restricted to an explicitly selected local host')
  const login=await fetch(new URL('/api/auth/login',base),{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:process.env.CAPTAE_TEST_USER??'admin',password:process.env.CAPTAE_TEST_PASSWORD??'123456'})})
  const auth=await login.json();assert.equal(login.status,200)
  const headers={Authorization:`Bearer ${auth.token}`,'content-type':'application/json','X-Hermes-Profile':process.env.CAPTAE_TEST_PROFILE??'default'}
  const request=async(route,method='GET',body)=>{
    const response=await fetch(new URL(route,base),{method,headers,...(body?{body:JSON.stringify(body)}:{})})
    const json=await response.json();assert.equal(response.ok,true,JSON.stringify(json));return json
  }
  const before=await request('/api/studio/plugins')
  const source=process.env.CAPTAE_PACKAGE??fileURLToPath(new URL('../',import.meta.url))
  const existing=before.plugins.find(p=>(p.id??p.manifest?.id)==='captae')
  await request('/api/studio/plugins/install','POST',{source,revision:before.revision,trusted:true,expectedVersion:release,...(existing?{pluginId:'captae'}:{})})
  const installed=await request('/api/studio/plugins')
  await request('/api/studio/plugins/captae','PATCH',{revision:installed.revision,enabled:true})
  const invoke=async(kind,name,input)=>{
    const json=await request('/api/studio/plugins/captae/invoke','POST',{kind,name,input});return json.result
  }
  const call=(name,input=null)=>invoke('rpc',name,input)
  const temp=await mkdtemp(path.join(tmpdir(),'captae-studio-fixture-'))
  const media=await fixture(temp)
  try {
    const status=await call('status');assert.equal(status.ready,true,JSON.stringify(status))
    const tool=await invoke('tool','download',{url:media.url+'/watch.html',format:'mp4',resolution:'720'})
    assert.equal(tool.ok,true,JSON.stringify(tool));assert.ok(tool.data.id);assert.match(tool.content,/not a completed/)
    const task=await poll(call,tool.data.id);assert.equal(task.state,'done',JSON.stringify(task))
    assert.equal(task.origin,'assistant')
    const asset=task.result.asset_id
    assert.ok((await call('library',{type:'video'})).items.some(x=>x.id===asset))
    assert.equal((await call('asset',{assetId:asset})).exists,true)
    const preview=await call('asset-file',{assetId:asset,kind:'preview'})
    assert.equal(preview.mime,'video/mp4');assert.ok(preview.total>1000)
    const {id:conversion}=await call('start',{kind:'convert',args:{asset_id:asset,format:'mp3'}})
    const converted=await poll(call,conversion);assert.equal(converted.state,'done',JSON.stringify(converted))
    assert.ok((await readFile(converted.result.path)).length>1000)
    const {id:subtitle}=await call('start',{kind:'subtitle',args:{asset_id:asset,source:'platform',language:'en',format:'srt'}})
    const captions=await poll(call,subtitle);assert.equal(captions.state,'done',JSON.stringify(captions))
    const output=await call('artifact',{taskId:subtitle,path:captions.result.path})
    assert.match(Buffer.from(output.base64,'base64').toString(),/A real local media test/)
    const bad=await invoke('tool','trim',{asset_id:asset,start:'10',end:'2'})
    assert.equal(bad.ok,false);assert.match(bad.error,/end must/)
    const action=await invoke('tool','library_add_tag',{asset_id:asset,tag:'Studio-verified'})
    assert.equal((await poll(call,action.data.id)).state,'done')
    assert.ok((await call('library',{q:'Studio-verified'})).items.some(x=>x.id===asset))
    // Reload the actual host plugin and verify persisted data through its authenticated API.
    const snapshot=await request('/api/studio/plugins')
    await request('/api/studio/plugins/captae','PATCH',{revision:snapshot.revision,action:'reload'})
    assert.ok((await call('library',{})).items.some(x=>x.id===asset))
    assert.equal((await call('details',{id:subtitle})).state,'done')
    const after=await request('/api/studio/plugins')
    for(const original of before.plugins){const id=original.id??original.manifest?.id;if(id==='captae')continue;const current=after.plugins.find(p=>(p.id??p.manifest?.id)===id);assert.equal(current?.enabled,original.enabled);assert.equal(current?.version??current?.manifest?.version,original.version??original.manifest?.version)}
    t.diagnostic(`Host ${base.origin}: installed package, tools/RPC, actual MP4/MP3/SRT, failure handling, tag search and reload persistence passed. Other plugins preserved.`)
  } finally {await media.close();await rm(temp,{recursive:true,force:true})}
})
