import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { createServer } from 'node:http'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
const exec=promisify(execFile)
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
export async function fixture(root) {
  const video=path.join(root,'clip.mp4')
  await exec('ffmpeg',['-v','error','-y','-f','lavfi','-i','testsrc2=size=160x90:rate=15','-f','lavfi','-i','sine=frequency=440:sample_rate=44100','-t','6','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',video])
  const bytes=await readFile(video)
  const server=createServer((req,res)=>{
    if(req.url==='/watch.html') {res.setHeader('Content-Type','text/html');res.end('<html><head><title>Captae real integration fixture</title></head><body><video controls src="/clip.mp4"><track kind="subtitles" src="/captions.vtt" srclang="en" label="English"></video></body></html>');return}
    if(req.url==='/captions.vtt'){res.setHeader('Content-Type','text/vtt');res.end('WEBVTT\n\n00:00:00.000 --> 00:00:02.500\nA real local media test.\n\n00:00:02.500 --> 00:00:06.000\nCaptions survive the full plugin pipeline.\n');return}
    if(req.url==='/clip.mp4'||req.url==='/slow.mp4') {
      const total=req.url==='/slow.mp4'?20*1024*1024:bytes.length
      const range=/bytes=(\d+)-(\d*)/.exec(req.headers.range??'')
      let start=range?Number(range[1]):0,end=range&&range[2]?Math.min(Number(range[2]),total-1):total-1
      res.statusCode=range?206:200;res.setHeader('Content-Type','video/mp4');res.setHeader('Accept-Ranges','bytes');res.setHeader('Content-Length',end-start+1)
      if(range)res.setHeader('Content-Range',`bytes ${start}-${end}/${total}`)
      if(req.method==='HEAD'){res.end();return}
      if(req.url==='/clip.mp4'){res.end(bytes.subarray(start,end+1));return}
      const timer=setInterval(()=>{if(start>end){clearInterval(timer);res.end();return}const chunk=bytes.subarray(0,Math.min(1024,end-start+1));res.write(chunk);start+=chunk.length},100)
      res.on('close',()=>clearInterval(timer));return
    }
    res.statusCode=404;res.end('missing fixture')
  })
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  return {url:`http://127.0.0.1:${server.address().port}`,close:()=>new Promise(r=>{server.closeAllConnections();server.close(r)})}
}
export async function poll(call,id,{timeout=120000}={}) {
  const deadline=Date.now()+timeout
  while(Date.now()<deadline){const task=await call('details',{id});if(!['queued','running'].includes(task.state))return task;await sleep(150)}
  throw new Error(`Task ${id} timed out`)
}
