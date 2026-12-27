// The production build embeds a standalone copy of the height and texture
// generators. In development their regular module imports work directly.

export function preflight() {
  if(!globalThis.Worker)return null
  let ready
  const started=new Promise(resolve=>{ready=resolve})
  const done=new Promise(resolve=>{
    let worker,url,timer
    function finish(data){
      clearTimeout(timer)
      worker?.terminate()
      if(url)URL.revokeObjectURL(url)
      ready()
      resolve(data)
    }
    try{

      worker=new Worker(new URL('./atlas-worker.js',import.meta.url),{type:'module'})
      worker.onmessage=event=>event.data==='ready'?ready():finish(event.data)
      worker.onerror=event=>{event.preventDefault();finish(null)}
      worker.onmessageerror=()=>finish(null)
      timer=setTimeout(()=>finish(null),30000)
    }catch {finish(null)}
  })
  return {started,done}
}

