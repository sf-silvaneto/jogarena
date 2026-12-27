import {N,raster} from './paint.js'

self.onmessage=({data:layers})=>{
  const pixels=raster(new OffscreenCanvas(N,N),layers)
  self.postMessage(pixels,[pixels.buffer])
}
