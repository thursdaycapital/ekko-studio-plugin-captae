import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { apply } from '../server.mjs'
import { contract as authored } from '../lib/schema.mjs'
import { assertContracts, validateModel } from '../sdk/harness/contracts.mjs'

test('published contract matches its authoring source and rejects undeclared input', async()=>{
  const actual=assertContracts(JSON.parse(await readFile(new URL('../contracts/plugin.json',import.meta.url),'utf8')))
  assert.deepEqual(actual,authored)
  assert.throws(()=>validateModel(actual,'download',{url:'https://example.com/a.mp4',output_dir:'/tmp/arbitrary'}),/unknown property/)
  assert.throws(()=>validateModel(actual,'libraryInput',{q:'x',limit:'thirty'}),/integer/)
})
test('official host entry registers tools/RPC, fails invalid tool input explicitly, and owns cleanup',async()=>{
  const root=await mkdtemp(path.join(tmpdir(),'captae-host-contract-'))
  const rpc=new Map(),tools=new Map(),cleanup=[]
  apply({paths:{dataDir:root},lifecycle:{add:fn=>cleanup.push(fn)},extensions:{rpc:{register:(n,fn)=>rpc.set(n,fn)},tools:{register:t=>tools.set(t.name,t)}}})
  const run={identity:{userId:1,profile:'default'},signal:new AbortController().signal}
  try {
    assert.ok(rpc.has('status'));assert.ok(tools.has('download'));assert.ok(tools.has('cancel'))
    const invalid=await tools.get('download').execute({url:'file:///etc/passwd'},run)
    assert.equal(invalid.ok,false);assert.match(invalid.error,/HTTP/)
    const args=await tools.get('status').execute({userId:2},run)
    assert.equal(args.ok,false);assert.match(args.error,/unknown property/)
    assert.equal(tools.get('library_query').readOnly,true);assert.equal(tools.get('trim').readOnly,false)
    await assert.rejects(rpc.get('library')({limit:300},run),/range/)
    assert.equal(cleanup.length,1)
  }finally{await Promise.all(cleanup.map(fn=>fn()));await rm(root,{recursive:true,force:true})}
})
