import { open, mkdir, realpath, rename, rm, writeFile, stat } from 'node:fs/promises'
import { constants } from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { assertValue } from '../sdk/harness/contracts.mjs'
import { schemas } from './schema.mjs'

const STORE_VERSION=1
const MAX_PRESETS=20
const MAX_STEPS=5
const MAX_STORE_BYTES=256*1024
const MAX_RESULT_BYTES=450000
const writes=new Map()
const formats=new Set(['mp4','mkv','webm','mov','mp3','m4a','wav','flac','ogg','gif'])
const subtitles=new Set(['srt','vtt','txt'])
const mimeTypes={'.mp4':'video/mp4','.mov':'video/quicktime','.mkv':'video/x-matroska','.webm':'video/webm','.mp3':'audio/mpeg','.m4a':'audio/mp4','.wav':'audio/wav','.flac':'audio/flac','.ogg':'audio/ogg','.gif':'image/gif','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.srt':'application/x-subrip','.vtt':'text/vtt','.txt':'text/plain','.md':'text/markdown','.json':'application/json'}
const own=(value,key)=>Object.hasOwn(value,key)
const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)&&[Object.prototype,null].includes(Object.getPrototypeOf(value))
const positive=value=>Number.isSafeInteger(value)&&value>0
function shape(value,allowed,label) {
  if(!record(value)||Object.keys(value).some(key=>!allowed.includes(key)))throw new Error(`${label} contains unsupported fields. File paths, commands and raw tool arguments are not allowed.`)
}
function name(value) {
  if(typeof value!=='string'||!value.trim()||value.trim().length>80||/[\u0000-\u001f\u007f]/.test(value))throw new Error('Use a preset name of 1 to 80 characters without control characters')
  return value.trim().normalize('NFC')
}
function time(value) {
  if(typeof value!=='string'||value.length>24||(!/^\d+(?:\.\d+)?$/.test(value)&&!/^\d{1,6}:[0-5]\d:[0-5]\d(?:\.\d+)?$/.test(value)))throw new Error('Clip times must be seconds or HH:MM:SS.mmm')
  return value.split(':').reduce((total,part)=>total*60+Number(part),0)
}
function language(value) {if(typeof value!=='string'||value.length>35||!/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(value))throw new Error('Use an ASCII language code such as en or zh-Hans')}
function boolean(args,key) {if(own(args,key)&&typeof args[key]!=='boolean')throw new Error(`${key} must be a boolean`)}
function step(value) {
  shape(value,['kind','args'],'Preset step')
  const {kind,args}=value
  switch(kind) {
    case 'convert':
      shape(args,['format'],'Conversion')
      if(!formats.has(args.format))throw new Error('Choose a supported conversion format')
      break
    case 'trim':
      shape(args,['start','end','precise','mute'],'Clip')
      if(time(args.end)<=time(args.start))throw new Error('Clip end must be after its start')
      boolean(args,'precise');boolean(args,'mute')
      break
    case 'subtitle':
      shape(args,['source','format','language'],'Subtitles')
      if(own(args,'source')&&!['platform','auto'].includes(args.source))throw new Error('Subtitle source must be platform or auto')
      if(own(args,'format')&&!subtitles.has(args.format))throw new Error('Subtitle format must be srt, vtt or txt')
      if(own(args,'language'))language(args.language)
      break
    case 'share_video':
      shape(args,['max_frames','language'],'Transcript and keyframes')
      if(own(args,'max_frames')&&(!Number.isInteger(args.max_frames)||args.max_frames<1||args.max_frames>12))throw new Error('Choose between 1 and 12 keyframes')
      if(own(args,'language'))language(args.language)
      break
    default:throw new Error('Custom presets support only conversion, clipping, subtitles and transcript/keyframe steps')
  }
  return {kind,args:structuredClone(args)}
}
function recipe(value,{stored=false}={}) {
  shape(value,stored?['name','steps','createdAt','updatedAt']:['name','steps'],'Custom preset')
  if(!Array.isArray(value.steps)||value.steps.length<1||value.steps.length>MAX_STEPS)throw new Error(`A custom preset needs 1 to ${MAX_STEPS} steps`)
  const result={name:name(value.name),steps:value.steps.map(step)}
  if(stored)for(const field of ['createdAt','updatedAt']) {
    if(!Number.isSafeInteger(value[field])||value[field]<0)throw new Error('The saved custom preset timestamp is invalid')
    result[field]=value[field]
  }
  return result
}
function contained(root,file) {
  const relative=path.relative(root,file)
  return relative!==''&&relative!=='..'&&!relative.startsWith('..'+path.sep)&&!path.isAbsolute(relative)
}
function storePath(scope) {
  if(typeof scope?.home!=='string'||!path.isAbsolute(scope.home))throw new Error('A scoped media workspace is required')
  return path.join(scope.home,'custom-presets.json')
}
async function load(scope) {
  const file=storePath(scope)
  let handle
  try {handle=await open(file,constants.O_RDONLY|(constants.O_NOFOLLOW??0))}catch(error){if(error.code==='ENOENT')return [];throw error}
  try {
    const info=await handle.stat()
    if(!info.isFile()||!Number.isSafeInteger(info.size)||info.size>MAX_STORE_BYTES)throw new Error('The custom preset store is not a supported regular file')
    const content=assertValue(schemas.presetStore,JSON.parse(await handle.readFile('utf8')),'Custom preset store')
    const items=content.items.map(item=>recipe(item,{stored:true}))
    if(new Set(items.map(item=>item.name)).size!==items.length)throw new Error('The custom preset store contains duplicate names')
    return items
  }catch(error){throw new Error(`Cannot read custom presets: ${String(error.message).slice(0,1000)}. The existing store has not been changed.`)}
  finally {await handle.close()}
}
function transaction(scope,change) {
  const key=path.resolve(storePath(scope))
  const previous=writes.get(key)??Promise.resolve()
  const write=previous.catch(()=>{}).then(async()=>{
    const items=await load(scope)
    const {result,changed}=await change(items)
    if(changed){
      const content=JSON.stringify(assertValue(schemas.presetStore,{version:STORE_VERSION,items},'Custom preset store'))+'\n'
      if(Buffer.byteLength(content)>MAX_STORE_BYTES)throw new Error('The custom preset store exceeds its size limit')
      await mkdir(scope.home,{recursive:true,mode:0o700})
      const home=await realpath(scope.home),temporary=path.join(home,`.custom-presets-${randomUUID()}.tmp`)
      try {await writeFile(temporary,content,{flag:'wx',mode:0o600});await rename(temporary,path.join(home,'custom-presets.json'))}
      finally {await rm(temporary,{force:true})}
    }
    return result
  })
  writes.set(key,write)
  void write.finally(()=>{if(writes.get(key)===write)writes.delete(key)}).catch(()=>{})
  return write
}
export async function listCustomPresets(scope) {
  const pending=writes.get(path.resolve(storePath(scope)))
  if(pending)await pending.catch(()=>{})
  return {items:await load(scope)}
}
export async function saveCustomPreset(scope,input) {
  const draft=recipe(input)
  return transaction(scope,items=>{
    const existing=items.findIndex(item=>item.name===draft.name)
    if(existing<0&&items.length>=MAX_PRESETS)throw new Error(`Keep at most ${MAX_PRESETS} custom presets; delete one before creating another`)
    const now=Date.now(),saved={...draft,createdAt:existing<0?now:items[existing].createdAt,updatedAt:now}
    if(existing<0)items.push(saved);else items[existing]=saved
    return {result:structuredClone(saved),changed:true}
  })
}
export async function deleteCustomPreset(scope,presetName) {
  const normalized=name(presetName)
  return transaction(scope,items=>{
    const index=items.findIndex(item=>item.name===normalized)
    if(index<0)return {result:{ok:false},changed:false}
    items.splice(index,1)
    return {result:{ok:true},changed:true}
  })
}
function inputTarget(input) {
  shape(input,['asset_id','url'],'Preset input')
  if(own(input,'asset_id')===own(input,'url'))throw new Error('Choose exactly one library asset id or HTTP(S) media URL')
  if(own(input,'asset_id')){if(!positive(input.asset_id))throw new Error('A positive library asset id is required');return {asset_id:input.asset_id}}
  if(typeof input.url!=='string'||input.url.length>8192)throw new Error('A media URL is required')
  let url
  try {url=new URL(input.url)}catch{throw new Error('A valid HTTP(S) media URL is required')}
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw new Error('Use an HTTP(S) media URL without embedded credentials')
  return {url:input.url}
}
async function outputFiles(scope,result,known) {
  const root=await realpath(scope.home),candidates=new Set()
  const visit=value=>{
    if(typeof value==='string'&&path.isAbsolute(value))candidates.add(value)
    else if(Array.isArray(value))value.forEach(visit)
    else if(record(value))Object.values(value).forEach(visit)
  }
  visit(result)
  for(const candidate of candidates){
    let file
    try {file=await realpath(candidate)}catch(error){if(['ENOENT','ENOTDIR'].includes(error.code))continue;throw error}
    if(!contained(root,file))throw new Error('A preset output resolved outside this media workspace')
    const info=await stat(file)
    if(info.isFile()&&Number.isSafeInteger(info.size)&&info.size>=0&&!known.has(file)){
      if(known.size>=100)throw new Error('The preset produced more than 100 output files')
      known.set(file,{path:file,name:path.basename(file),mime:mimeTypes[path.extname(file).toLowerCase()]??'application/octet-stream',size:info.size})
    }
  }
}
function nativeResult(result) {
  if(!record(result))throw new Error('The media operation did not return a result object')
  if(result.error||result.ok===false||Number(result.failed)>0||result.status==='choose')throw new Error(result.status==='choose'?'Playlist selection is not supported by custom presets; use an individual media URL.':JSON.stringify(result.error??result).slice(0,2500))
  if(Buffer.byteLength(JSON.stringify(result))>MAX_RESULT_BYTES)throw new Error('The operation returned too much metadata; output files remain on the Studio server')
  return structuredClone(result)
}
export class PresetExecutionError extends Error {
  constructor(message,partial,{index,kind,cause}={}) {
    super(message,{cause})
    this.name='PresetExecutionError'
    this.code='PRESET_STEP_FAILED'
    this.step=index
    this.kind=kind
    this.partial=partial
  }
}
export async function runCustomPreset(scope,preset,input,run) {
  if(typeof run!=='function')throw new Error('A scoped media operation runner is required')
  // Runtime accepts a validated draft for Try, or a persisted record. No paths or executable arguments are accepted.
  const draft=recipe(preset,{stored:own(preset??{},'createdAt')||own(preset??{},'updatedAt')})
  const target=inputTarget(input),results=[],files=new Map()
  let assetId=target.asset_id
  const partial=()=>({title:draft.name,...(assetId?{asset_id:assetId}:{}),steps:structuredClone(results),artifacts:[...files.values()]})
  async function execute(index,kind,args){
    try {
      const result=nativeResult(await run(kind,structuredClone(args)))
      await outputFiles(scope,result,files)
      if(['download','convert','trim'].includes(kind)){
        if(!positive(result.asset_id))throw new Error('The media operation did not return a usable library asset id')
        assetId=result.asset_id
      }
      results.push({index,kind,result})
      if(Buffer.byteLength(JSON.stringify(partial()))>MAX_RESULT_BYTES)throw new Error('The completed-step metadata exceeds the preset result limit; output files remain on the Studio server')
    }catch(cause){
      const label=index===0?'Input download':`Preset step ${index} (${kind})`
      throw new PresetExecutionError(`${label} failed: ${String(cause?.message??cause).slice(0,2500)}. Completed outputs have been kept.`,partial(),{index,kind,cause})
    }
  }
  if(target.url)await execute(0,'download',{url:target.url,wait:true})
  for(let i=0;i<draft.steps.length;i++){
    const current=draft.steps[i]
    await execute(i+1,current.kind,{...current.args,asset_id:assetId})
  }
  return partial()
}
