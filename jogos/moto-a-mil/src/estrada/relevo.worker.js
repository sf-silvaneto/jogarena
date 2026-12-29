import {relevo} from './relevo.js'

self.onmessage=({data:{id,...molde}})=>{
  const p=relevo(molde)
  self.postMessage({id,p},[p.buffer])
}
