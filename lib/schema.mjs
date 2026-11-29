// Public schemas are materialized in contracts/plugin.json; this is the single authoring source.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
export const obj = (description, properties = {}, required = []) => ({ type:'object', description, properties, required, additionalProperties:false })
const str = (description, maxLength = 4096) => ({type:'string', description, maxLength})
const num = (description, minimum = 0, maximum = Number.MAX_SAFE_INTEGER) => ({type:'integer', description, minimum, maximum})
const bool = description => ({type:'boolean',description})
const en = (description, values) => ({...str(description),enum:values})
const raw = description => ({...obj(description),additionalProperties:true})
const arr = (description, items, maxItems = 100) => ({type:'array',description,items,maxItems})
const asset = num('Asset id from this caller’s Captae library.',1)
const target = {asset_id:asset}
const formats = ['mp4','mkv','webm','mp3','m4a','wav']
const resolutions = ['best','2160','1440','1080','720','480','360']
const url = str('HTTP(S) URL without embedded credentials.',8192)
const amount = description => ({type:'number',description,minimum:0})
const recipeName = str('Recipe name.',80)
const recipeStep = obj('Recipe step.',{kind:en('Operation.',['convert','trim','subtitle','share_video']),args:raw('Operation arguments, excluding library identity and paths. Checked against the selected recipe operation before saving.')},['kind','args'])
const recipeSteps = arr('Validated media operations in order.',recipeStep,5)
const presetRecord = obj('A saved media recipe.',{name:recipeName,steps:recipeSteps,createdAt:num('Created at Unix milliseconds.'),updatedAt:num('Updated at Unix milliseconds.')},['name','steps','createdAt','updatedAt'])
export const kinds = ['download','convert','trim','concat','subtitle','share_video','library_add_tag','library_set_category','preset_run']
export const schemas = {
 empty:{type:'null',description:'No input.'},
 noArgs:obj('Tool call without parameters.'),
 download:obj('Download HTTP(S) media into this caller’s local library.',{url,format:en('Output container or audio format.',formats),resolution:str('Maximum video height as a decimal integer, or best.',8),audio_only:bool('Extract audio instead of video.')},['url']),
 convert:obj('Convert a library asset to another media format.',{...target,format:en('Target media format.',['mp4','mkv','webm','mov','mp3','m4a','wav','flac','ogg','gif'])},['asset_id','format']),
 trim:obj('Create a new clip without overwriting the source.',{...target,start:str('Start time in seconds or HH:MM:SS.mmm.',24),end:str('End time, strictly after start.',24),mute:bool('Remove the audio track.'),precise:bool('Re-encode for accurate boundaries.')},['asset_id','start','end']),
 concat:obj('Concatenate selected library assets in the given order.',{inputs:arr('Two to twenty asset ids.',asset,20)},['inputs']),
 subtitle:obj('Extract platform subtitles; automatic mode may require separately installed local Whisper.',{...target,source:en('Subtitle source.',['platform','auto']),language:str('ASCII BCP-47 language code, e.g. en, zh-Hans.',35),format:en('Subtitle export format.',['srt','vtt','txt'])},['asset_id']),
 share_video:obj('Prepare transcript and keyframe bundle for an assistant. Missing transcript is explicitly reported.',{...target,max_frames:num('Maximum frames.',1,12),language:str('ASCII BCP-47 language code.',35)},['asset_id']),
 library_add_tag:obj('Add a tag to an asset.',{...target,tag:str('User tag.',100)},['asset_id','tag']),
 library_set_category:obj('Assign a library asset to a category by name, creating the category if needed.',{...target,category:str('Category name; empty string clears the category.',100)},['asset_id','category']),
 preset_run:obj('Run a scoped media recipe on exactly one library asset or HTTP(S) URL.',{name:str('An available name returned by presets.',100),...target,url},['name']),
 libraryInput:obj('Search this caller’s persistent media library.',{q:str('Text search, title, tag or subtitle text.',300),limit:num('Maximum rows.',1,100),offset:num('Zero-based starting row.',0,1000000),type:en('Optional media type filter.',['video','audio','image'])}),
 assetInput:obj('An asset in the caller’s library.',{assetId:asset},['assetId']),
 assetResult:raw('Metadata for an actual library asset.'),
 assetFileInput:obj('Read a chunk of a scoped thumbnail or media file.',{assetId:asset,kind:en('Preview representation.',['thumbnail','preview','original']),offset:num('Byte position, default zero.')},['assetId','kind']),
 preferences:obj('Download defaults and assistant access for this workspace.',{format:en('Default download format.',formats),resolution:en('Default maximum resolution.',resolutions),parallel:num('Maximum concurrent download tasks.',1,4),assistant:bool('Allow Studio assistants to use Captae tools.')},['format','resolution','parallel','assistant']),
 presetName:obj('A named media recipe.',{name:recipeName},['name']),
 savePreset:obj('Save a recipe with at most five validated media commands.',{name:recipeName,steps:recipeSteps},['name','steps']),
 presetStore:obj('Durable scoped recipe store.',{version:{...num('Store schema version.',1,1),enum:[1]},items:arr('Saved recipes.',presetRecord,20)},['version','items']),
 presets:obj('Recipes available within this media workspace.',{items:arr('Available or disabled recipes.',obj('A named recipe.',{name:str('Recipe name.',100),steps:arr('User-facing recipe steps.',str('Step label.',300),30),available:bool('Current installation can safely execute this recipe.'),reason:str('Why execution is unavailable.',1000),custom:bool('Created by the current workspace owner.')},['name','steps','available']),100)},['items']),
 probeInput:obj('Inspect a media link without downloading it into the library.',{url},['url']),
 probeResult:obj('Metadata and available qualities returned by the engine.',{title:str('Media title.',1000),site:str('Source site.',300),duration:amount('Duration in seconds.'),size:num('Estimated file size in bytes.'),qualities:arr('Available quality options.',obj('An actual quality reported by the source.',{label:str('Displayed quality.',100),height:num('Pixel height.',1),bytes:num('Estimated bytes.')},['label']),50),choose:bool('The source contains multiple selectable entries.')},['qualities','choose']),
 id:obj('A task belonging to this caller.',{id:str('Opaque task id.',64)},['id']),
 start:obj('Start a validated operation. args is additionally checked against the model named by kind.',{kind:en('Operation kind.',kinds),args:raw('Operation-specific arguments, validated against the named operation schema.')},['kind','args']),
 accepted:obj('Task was durably accepted, not necessarily completed.',{id:str('Task id.',64)},['id']),
 task:obj('Durable task record; restart interrupts unfinished work without silently replaying it.',{id:str('Opaque task id.',64),kind:en('Operation kind.',kinds),state:en('Current execution state.',['queued','running','paused','done','failed','cancelled','interrupted']),origin:en('Studio page or assistant. Existing records default to studio.',['studio','assistant']),createdAt:num('Creation Unix milliseconds.'),updatedAt:num('Last update Unix milliseconds.'),args:raw('Validated original operation arguments.'),result:raw('Original Captae result, retained only after successful completion.'),error:str('User-visible failure or interruption reason.',4000),progress:raw('Native title, phase, percentage, bytes, speed and estimated seconds, only when available.')},['id','kind','state','createdAt','updatedAt','args']),
 taskAction:obj('Control a task belonging to this caller.',{id:str('Opaque task id.',64),action:en('Control operation.',['pause','resume','retry','cancel'])},['id','action']),
 actionResult:obj('Task control result.',{ok:bool('The action was accepted.'),id:str('New task id for retry.',64)},['ok']),
 taskList:obj('Most recent tasks, newest first.',{items:arr('Task records.',raw('Task record, individually validated as task.'),200),truncated:bool('Older records were omitted.')},['items','truncated']),
 libraryResult:obj('Query result from the native library.',{items:arr('Native asset metadata from Captae, scoped to this identity.',raw('Asset metadata, including id/title/path/format/tags.'),100),count:num('Number of matching assets.'),truncated:bool('More matching rows follow this page.')},['items','truncated']),
 status:obj('Local engine readiness and external dependency diagnosis.',{ready:bool('Engine and required tools are available.'),version:str('Plugin and upstream version.',100),platform:str('Studio server platform.',100),dependencies:arr('External tool diagnosis.',obj('A tool version check.',{name:str('Tool name.',100),available:bool('The executable was found and started.'),version:str('Version or diagnostic.',300)},['name','available','version']),10),dataDir:str('This identity’s server-side media directory.'),message:str('Readiness or dependency guidance.',4000)},['ready','version','platform','dependencies','dataDir','message']),
 ok:obj('Operation acknowledgement.',{ok:bool('Action succeeded.')},['ok']),
 artifactInput:obj('Read a bounded chunk of a completed task’s output file.',{taskId:str('Completed task id.',64),path:str('An exact path appearing in this task’s result.'),offset:num('Byte offset; defaults to zero.')},['taskId','path']),
 artifact:obj('A maximum 256 KiB file chunk; no network URL or arbitrary file reads.',{name:str('File basename.'),mime:str('Media type.',100),base64:str('Base64 encoded bytes.',350000),eof:bool('No bytes remain.'),total:num('Total byte size.'),offset:num('Next byte offset.')},['name','mime','base64','eof','total','offset']),
 nativeList:obj('Read-only native metadata.',{items:arr('Categories.',raw('Native category metadata.'),500)},['items']),
 ledger:obj('Versioned durable task ledger.',{version:{...num('Storage schema version.',1,1),enum:[1]},tasks:arr('Retained task records; each is validated as task.',raw('Task record.'),200),truncated:bool('Older completed records were pruned to keep history bounded.')},['version','tasks']),
 toolResult:obj('Studio tool result. Acceptance and completion are different states.',{ok:bool('Tool call succeeded.'),content:str('Concise text result.',1600000),data:raw('Structured result validated by the operation output model.'),error:str('Failure reason.',4000)},['ok','content'])
}
const rpc = {status:['empty','status'],library:['libraryInput','libraryResult'],jobs:['empty','taskList'],details:['id','task'],start:['start','accepted'],cancel:['id','ok'],artifact:['artifactInput','artifact'],categories:['empty','nativeList'],asset:['assetInput','assetResult'],'asset-file':['assetFileInput','artifact'],preferences:['empty','preferences'],'save-preferences':['preferences','ok'],presets:['empty','presets'],'save-preset':['savePreset','ok'],'delete-preset':['presetName','ok'],probe:['probeInput','probeResult'],'task-action':['taskAction','actionResult']}
const contract = {schemaVersion:1,description:'Identity-scoped Captae media plugin. Native result metadata uses open JSON objects; all requests, task envelopes and file transport have explicit bounds.',models:schemas,rpc:Object.fromEntries(Object.entries(rpc).map(([name,[input,output]])=>[name,{description:`${name}: ${schemas[input].description}`,input,output}])),tools:{},storage:{ledger:{description:'Atomic JSON ledger under a SHA-256 namespace of trusted userId and Profile. Unfinished tasks become interrupted after restart.',model:'ledger',version:1,scope:'ctx.paths.dataDir / sha256(JSON.stringify([run.identity.userId, run.identity.profile]))'}},commands:{},actions:{},events:{},checkpoints:{}}
for (const name of kinds) contract.tools[name] = {description:schemas[name].description,input:name,output:'toolResult'}
contract.storage.preferences = {description:'Persisted user download defaults and assistant access.',model:'preferences',version:1,scope:contract.storage.ledger.scope}
contract.storage.customPresets = {description:'Persisted custom-presets.json recipe catalog.',model:'presetStore',version:1,scope:contract.storage.ledger.scope}
for (const [name,input] of [['library_query','libraryInput'],['categories','noArgs'],['status','noArgs'],['tasks','noArgs'],['task','id'],['cancel','id'],['presets','noArgs'],['probe','probeInput']]) contract.tools[name] = {description:`${name} for this caller’s Captae workspace.`,input,output:'toolResult'}
export {contract}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(new URL('../contracts/plugin.json',import.meta.url),JSON.stringify(contract,null,2)+'\n')
