import * as T from 'three'
import {square} from './event/square.js'
import {celebration} from './event/finish.js'
import {spectators} from './event/crowd.js'
import {dogs} from './event/dogs.js'
import {COURSES} from './route.js'
import {makeInk} from './event/ink.js'
import {Print,fences,gate,pennants} from './event/signs.js'
import {hut} from './event/hut.js'
import {arch,podium} from './event/plaza.js'

// Course-station bins are shared by both sides of the street. The graphics
// all sample a single atlas, including unprinted steel and structural parts.
export function createEvent(scene,line,stands=[]){
  const c=COURSES[line],ink=makeInk(c)
  const material=new T.MeshLambertMaterial({map:ink.map,vertexColors:true,side:T.DoubleSide})
  const crew=[]
  const set=new Map(),fabric=new Map()
  const bin=store=>s=>{
    const index=Math.floor(s/40)
    if(!store.has(index))store.set(index,new Print(ink.tiles))
    return store.get(index)
  }
  const batch=bin(set),cloth=bin(fabric)
  fences(line,batch,cloth)
  c.sections.slice(1).forEach((g,i)=>gate(batch(g.s),line,g,i))
  const lights=hut(scene,line,batch(0),cloth(0),crew)
  const m=batch(c.finish)
  arch(m,line,c.finish)
  const board=podium(scene,m,cloth(c.finish),line,c.finish-9)
  square(m,cloth(c.finish),line,crew)
  const finish=celebration(scene,line,m)
  const fans=spectators(scene,line,stands,crew,ink)
  const pets=dogs(scene,line,batch)
  const clock={value:0}
  const groups=[]
  for(const [i,b] of set)groups.push({s:i*40+20,mesh:b.mesh(scene,material,'Race barriers '+i)})
  for(const [i,b] of fabric)groups.push({s:i*40+20,mesh:pennants(scene,b,clock,ink.map)})
  return {
    shade:fans.shade,
    update(b,dt,camera,quality){
      clock.value=b.countdown>0?-b.countdown:(b.time||0)+(b.runout||0)
      lights(b)
      fans(b,camera,quality)
      pets(b)
      finish(b,quality)
      board(b,b.s>c.finish-140)
      const reach=quality==='low'?96:quality==='balanced'?127:171
      for(const g of groups)g.mesh.visible=Math.abs(g.s-b.s)<reach
    }
  }
}
