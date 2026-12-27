import * as T from 'three'
import {random} from './math.js'
import {brushes} from './paint/brushes.js'
import {stucco} from './paint/stucco.js'
import {tide,voyage,strays,eclipse} from './paint/orillas.js'
import {sailor,hummingbird,ascensor,octopus} from './paint/puerto.js'
import {song,seaLion,garden,valpo} from './paint/barrio.js'
import {piece,scrawl} from './paint/aerosol.js'
import {loom,shoal,keys,petals} from './paint/steps.js'

// Twelve illustrations, six spray pieces, two tagged walls, four stair patterns.
// A 2:1 panel works whole on a wall or in narrow slices down a flight of steps.
const tiles=[
  tide,voyage,strays,eclipse, sailor,hummingbird,ascensor,octopus,
  song,seaLion,garden,valpo,
  ...Array.from({length:6},(_,i)=>b=>piece(b,i)),
  b=>scrawl(b,0),b=>scrawl(b,1),
  loom,shoal,keys,petals
]
const w=640,h=320,cols=4,rows=tiles.length/cols

// Crop a little into the bleed to avoid seams at grazing angles.
// Both the normalized crop and the returned quad UVs start at bottom left.
function uv(i,left=0,bottom=0,right=1,top=1){
  const x=i%cols*w,y=(rows-1-Math.floor(i/cols))*h
  const u=(x+8+left*(w-16))/(w*cols),v=(y+6+bottom*(h-12))/(h*rows)
  const U=(x+8+right*(w-16))/(w*cols),V=(y+6+top*(h-12))/(h*rows)
  return [u,v,U,v,U,V,u,V]
}

export function createMurals(){
  const wall=document.createElement('canvas')
  wall.width=cols*w; wall.height=rows*h
  const c=wall.getContext('2d',{alpha:false})
  const weather=stucco(random(771))
  tiles.forEach((draw,i)=>{
    c.save()
    c.translate((i%cols)*w,Math.floor(i/cols)*h)
    c.beginPath(); c.rect(0,0,w,h); c.clip()
    const b=brushes(c,random(11231+137*i))
    draw(b)
    weather(b,i<12?.82:i<20?1.25:1)
    c.restore()
  })
  const map=new T.CanvasTexture(wall)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const material=new T.MeshLambertMaterial({map,vertexColors:true})
  return {material,count:tiles.length,uv}
}
