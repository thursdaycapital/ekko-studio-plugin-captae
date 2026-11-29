import { registerRpc, validateModel } from './sdk/harness/contracts.mjs'
import { contract, Workbench } from './lib/workbench.mjs'
import { kinds } from './lib/schema.mjs'

/** @param {import('@ekko-studio/plugin-sdk').PluginContext} ctx */
export function apply(ctx) {
  const workbench=new Workbench(ctx.paths.dataDir)
  ctx.lifecycle.add(()=>workbench.close())
  for(const name of Object.keys(contract.rpc)) registerRpc(ctx,contract,name,(input,run)=>{
    if(run.signal.aborted)throw new Error('Request cancelled')
    return workbench.invoke(name,input,run.identity,run.signal)
  })
  for(const [name,definition] of Object.entries(contract.tools)) {
    const mutating=kinds.includes(name)
    ctx.extensions.tools.register({
      name,
      description:mutating?`${definition.description} Returns a task id immediately. Poll task until done or failed; acceptance is not completion. Files remain on the Studio server. No arbitrary local paths or raw executable arguments.`:definition.description,
      inputSchema:contract.models[definition.input],
      readOnly:!mutating && name!=='cancel',
      async execute(input,run) {
        try {
          if(run.signal.aborted)throw new Error('Request cancelled')
          validateModel(contract,definition.input,input)
          const payload=definition.input==='noArgs'?null:input
          const rpc=mutating?'start':({library_query:'library',tasks:'jobs',task:'details'}[name]??name)
          const data=await workbench.invoke(rpc,mutating?{kind:name,args:payload}:payload,run.identity,run.signal,'assistant')
          const content=mutating?`Accepted task ${data.id}. Use task({id:"${data.id}"}) to check completion. This is not a completed media result.`:JSON.stringify(data).slice(0,16000)+(JSON.stringify(data).length>16000?' … Full structured data is in data.':'')
          return validateModel(contract,'toolResult',{ok:true,content,data})
        }catch(e){const error=String(e?.message??e).slice(0,3500);return validateModel(contract,'toolResult',{ok:false,content:error,error})}
      }
    })
  }
}
