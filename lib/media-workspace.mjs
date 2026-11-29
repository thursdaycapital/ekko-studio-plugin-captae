import { open, mkdir, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { constants } from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { assertValue } from '../sdk/harness/contracts.mjs'
import { schemas } from './schema.mjs'

export const DEFAULT_PREFERENCES = Object.freeze({format:'mp4',resolution:'best',parallel:2,assistant:true})
const preferenceWrites = new WeakMap()
const CHUNK_BYTES = 256 * 1024
const FILE_LIMITS = Object.freeze({original:512*1024*1024,thumbnail:20*1024*1024,preview:64*1024*1024})
const MIME_TYPES = Object.freeze({
  '.mp4':'video/mp4','.m4v':'video/mp4','.mov':'video/quicktime','.mkv':'video/x-matroska','.webm':'video/webm',
  '.mp3':'audio/mpeg','.m4a':'audio/mp4','.wav':'audio/wav','.flac':'audio/flac','.ogg':'audio/ogg','.opus':'audio/ogg',
  '.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.gif':'image/gif',
  '.srt':'application/x-subrip','.vtt':'text/vtt','.txt':'text/plain','.md':'text/markdown','.json':'application/json'
})
function abort(signal) {if(signal?.aborted)throw new DOMException('Request cancelled','AbortError')}
function contained(root,file) {
  const relative=path.relative(root,file)
  return relative!=='' && relative!=='..' && !relative.startsWith('..'+path.sep) && !path.isAbsolute(relative)
}
function validSize(size) {return Number.isSafeInteger(size)&&size>=0}
function copyPreferences(record) {
  assertValue(schemas.preferences,record,'Saved media preferences')
  return {format:record.format,resolution:record.resolution,parallel:record.parallel,assistant:record.assistant}
}
async function native(scope,method,params,signal) {
  abort(signal)
  const engine=await scope.native()
  abort(signal)
  const result=await engine.request(method,params,{signal})
  abort(signal)
  return result
}
async function scopedPath(scope,candidate,{missing=false}={}) {
  if(typeof candidate!=='string'||!candidate||!path.isAbsolute(candidate))throw new Error('The media engine returned an invalid file path')
  const home=path.resolve(scope.home),root=await realpath(home)
  if(!contained(home,path.resolve(candidate))&&!contained(root,path.resolve(candidate)))throw new Error('The requested media file is outside this workspace')
  let file
  try {file=await realpath(candidate)} catch(error) {
    if(missing&&['ENOENT','ENOTDIR'].includes(error.code))return null
    if(['ENOENT','ENOTDIR'].includes(error.code))throw new Error('This media file is no longer on the Studio server; download it again')
    throw error
  }
  if(!contained(root,file))throw new Error('The requested media file is outside this workspace')
  return file
}
async function scopedFile(scope,candidate,options={}) {
  const file=await scopedPath(scope,candidate,options)
  if(!file)return null
  let handle
  try {
    handle=await open(file,constants.O_RDONLY|(constants.O_NOFOLLOW??0))
    const info=await handle.stat()
    if(!info.isFile()||!validSize(info.size))throw new Error('The requested media output is not a regular file with a supported size')
    return {path:file,info,handle}
  }catch(error){await handle?.close();throw error}
}

export async function readPreferences(scope) {
  await preferenceWrites.get(scope)
  const file=path.join(scope.home,'preferences.json')
  const selected=await scopedFile(scope,file,{missing:true})
  if(!selected)return {...DEFAULT_PREFERENCES}
  try {
    if(selected.info.size>8192)throw new Error('Saved media preferences are too large')
    const text=await selected.handle.readFile('utf8')
    try {return copyPreferences(JSON.parse(text))}
    catch {throw new Error('Saved media preferences are invalid. Restore preferences.json before saving again; existing files have not been changed.')}
  }finally {await selected.handle.close()}
}
export async function savePreferences(scope,record) {
  const preferences=copyPreferences(record)
  const previous=preferenceWrites.get(scope)??Promise.resolve()
  const write=previous.catch(()=>{}).then(async()=>{
    await mkdir(scope.home,{recursive:true,mode:0o700})
    const home=await realpath(scope.home)
    const temporary=path.join(home,`.preferences-${randomUUID()}.tmp`)
    try {
      await writeFile(temporary,JSON.stringify(preferences)+'\n',{mode:0o600,flag:'wx'})
      await rename(temporary,path.join(home,'preferences.json'))
    }finally {await rm(temporary,{force:true})}
    return {...preferences}
  })
  preferenceWrites.set(scope,write)
  // Keep rejected writes observable to this call without causing an unhandled rejection in the per-scope queue.
  void write.catch(()=>{})
  return write
}

export async function readAsset(scope,id,signal) {
  if(!Number.isSafeInteger(id)||id<1)throw new Error('A positive library asset id is required')
  const asset=await native(scope,'asset',{id},signal)
  if(!asset||typeof asset!=='object'||Array.isArray(asset)||asset.id!==id)throw new Error('This asset was not found in the current media library')
  const original=await scopedFile(scope,asset.path,{missing:true})
  let thumbnail=null
  try {
    if(asset.thumb)thumbnail=await scopedFile(scope,asset.thumb,{missing:true})
    abort(signal)
    return {...asset,path:original?.path??asset.path,exists:!!original,bytes:original?.info.size??asset.bytes,thumb:thumbnail?.path??null}
  }finally {await original?.handle.close();await thumbnail?.handle.close()}
}

export async function readAssetFile(scope,{assetId,kind,offset=0},signal) {
  if(!Object.hasOwn(FILE_LIMITS,kind))throw new Error('Choose an original file, thumbnail or preview')
  if(!Number.isSafeInteger(offset)||offset<0)throw new Error('The file offset must be a nonnegative safe integer')
  const asset=await readAsset(scope,assetId,signal)
  let candidate=asset.path
  if(kind==='thumbnail'){
    candidate=asset.thumb??(asset.type==='image'?asset.path:null)
    if(!candidate)throw new Error('No thumbnail is available for this asset')
  }else if(kind==='preview'){
    if(asset.type!=='video')throw new Error('A video asset is required for the 15-second preview')
    if(!asset.exists)throw new Error('The original video is missing from the Studio server; download it again')
    const preview=await native(scope,'preview',{asset_id:assetId},signal)
    if(!preview||typeof preview.path!=='string')throw new Error('The media engine did not produce a preview file')
    candidate=preview.path
  }else if(!asset.exists)throw new Error('The original media file is missing from the Studio server; download it again')
  abort(signal)
  const selected=await scopedFile(scope,candidate)
  try {
    const total=selected.info.size
    if(total>FILE_LIMITS[kind])throw new Error(kind==='original'?'This file exceeds the 512 MiB browser export limit. Use the original file on the Studio server.':`The ${kind} exceeds its browser size limit. Use the original file on the Studio server.`)
    if(offset>total)throw new Error('The requested byte offset exceeds this media file')
    const mime=kind==='preview'?'video/mp4':(MIME_TYPES[path.extname(selected.path).toLowerCase()]??'application/octet-stream')
    if(kind==='thumbnail'&&!['image/jpeg','image/png','image/webp','image/gif'].includes(mime))throw new Error('This thumbnail format cannot be displayed safely; use the original file instead')
    const buffer=Buffer.alloc(Math.min(CHUNK_BYTES,total-offset))
    abort(signal)
    const {bytesRead}=await selected.handle.read(buffer,0,buffer.length,offset)
    if(bytesRead===0&&offset<total)throw new Error('The media file changed during export. Refresh it and start again.')
    abort(signal)
    const next=offset+bytesRead
    return {name:path.basename(selected.path),mime,base64:buffer.subarray(0,bytesRead).toString('base64'),eof:next>=total,total,offset:next}
  }finally {await selected.handle.close()}
}

export async function readPresets(scope,signal) {
  const result=await native(scope,'safe-preset-list',{},signal)
  if(!result||!Array.isArray(result.items)||result.items.length>100)throw new Error('The media engine returned an invalid preset catalog')
  const items=result.items.map(item=>{
    if(!item||typeof item.name!=='string'||!item.name||item.name.length>200||!Array.isArray(item.steps)||typeof item.available!=='boolean')throw new Error('The media engine returned an invalid preset')
    return {name:item.name,steps:structuredClone(item.steps),available:item.available,...(typeof item.reason==='string'?{reason:item.reason.slice(0,2000)}:{})}
  })
  if(Buffer.byteLength(JSON.stringify(items))>500000)throw new Error('The preset catalog is too large to display')
  return {items}
}

