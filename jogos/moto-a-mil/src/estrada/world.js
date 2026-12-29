import {peso} from './arquivos.js'
import * as T from 'three'
import {soltar} from './geometry.js'
import {FINISH,station} from './track.js'
import {terrain} from './terrain.js'
import {landscape} from './landscape.js'
import {village} from './village.js'
import {vegetation} from './vegetation.js'
import {raceDay} from './raceday.js'
import {spectators,chequeredFlag} from './spectators.js'
import {buildSection,sectionLength as size} from './section.js'

// Only one job in flight. A restart or a jump into practice supersedes
// the old route immediately, without building a queue of obsolete meshes.
function lookAhead(survey){
  const ready=new Map()
  let worker,wanted=[],busy=false
  function request(){
    if(busy||!worker)return
    const next=wanted.find(id=>!ready.has(id))
    if(next===undefined)return
    busy=true
    worker.postMessage(next)
  }
  if(typeof Worker!=='undefined'){
    try{
      worker=new Worker(new URL('./scenery.worker.js',import.meta.url),{type:'module'})
      worker.onmessage=({data})=>{
        busy=false
        if(wanted.includes(data.from))ready.set(data.from,data)
        request()
      }
      worker.onerror=()=>{
        worker.terminate()
        worker=null
      }
      worker.postMessage(survey)
    }catch{
      worker?.terminate()
      worker=null
    }
  }
  return {
    get upcoming(){return ready.get(wanted[0])},
    prepare(ids){
      wanted=ids
      for(const [id,data] of ready)if(!wanted.includes(id)){
        for(const part of data.meshes)part.mesh?.geometry.dispose()
        ready.delete(id)
      }
      request()
    },
    async prime(ids){
      this.prepare(ids)
      while(worker&&busy&&wanted===ids)await new Promise(requestAnimationFrame)
    },
    // Na abertura, a pagina monta do fim para o comeco o que o processo auxiliar ainda nao pegou, em vez de so esperar.
    async completar(){
      while(worker&&busy){
        const falta=wanted.filter(id=>!ready.has(id)).slice(1)
        if(falta.length)ready.set(falta.at(-1),buildSection(falta.at(-1),survey))
        await new Promise(f=>setTimeout(f,4))
      }
    },
    take(id){
      const data=ready.get(id)
      ready.delete(id)
      return data??buildSection(id,survey)
    }
  }
}

function assemble(part,materials){
  const {name,attributes,index,box,sphere}=part
  const g=new T.BufferGeometry()
  for(const [key,array,n,normalized] of attributes)g.setAttribute(key,new T.BufferAttribute(array,n,normalized))
  g.setIndex(new T.BufferAttribute(index,1))
  // As paredes ficam: horizon.js le os triangulos delas para saber se um rival esta escondido.
  const parede=g.hasAttribute('wallHeight')
  for(const key in g.attributes)if(!parede||key!=='position')soltar(g.attributes[key])
  if(!parede)soltar(g.index)
  part.attributes=part.index=null
  g.boundingBox=new T.Box3().copy(box)
  g.boundingSphere=new T.Sphere().copy(sphere)
  g.userData.blocks=part.blocks
  if(part.leaves)g.userData.leaves=part.leaves
  if(part.detailCount){
    g.userData.detailCount=part.detailCount
    g.setDrawRange(0,part.detailCount)
  }
  const mesh=new T.Mesh(g,materials[name==='marshal'?'crowd':name])
  mesh.receiveShadow=true
  mesh.castShadow=name!=='road'&&name!=='turf'&&name!=='window'
  if(name==='window')mesh.layers.set(4)
  if(name==='crowd'||name==='marshal')mesh.customDepthMaterial=materials.crowdDepth
  if(name==='flag'){
    mesh.customDepthMaterial=materials.flagDepth
    g.boundingBox.expandByScalar(.61)
    g.boundingSphere.radius+=.61
  }
  return mesh
}

// A zero-length draw binds the real index and vertex buffers without
// shading the mesh. Send the next worker result one mesh at a time,
// before the first visible frame or a lighting pass needs the section.
export function stageSection(renderer,materials){
  const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const camera=new T.OrthographicCamera()
  const proxy=new T.Mesh(undefined,new T.MeshDepthMaterial())
  proxy.frustumCulled=false
  return data=>{
    if(!data)return
    const part=data.meshes.find(p=>!p.mesh)
    if(!part)return
    part.mesh=assemble(part,materials)
    const g=part.mesh.geometry
    proxy.geometry=g
    g.setDrawRange(0,0)
    const last=renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    try{if(!peso.semCena)renderer.render(proxy,camera)}
    finally{
      renderer.setRenderTarget(last)
      g.setDrawRange(0,part.detailCount??Infinity)
    }
  }
}

// Streamed finishes can first appear well into a race. Compile them
// with the opening scene, borrowing the worker's actual vertex layout
// so the packed colour variant matches the later draw.
// `solo` e o asfalto dos trechos sem rival por perto, que so aparece depois da largada: sem estar aqui, a placa parava a abertura por ele.
export function courseShaders(world,materials,solo){
  const missing=new Set(Object.values(materials).filter(m=>m?.isMaterial&&!m.isMeshDepthMaterial))
  let layout,pista
  world.traverse(({material,geometry})=>{
    missing.delete(material)
    if(material===materials.road)pista??=geometry
    if(material?.vertexColors&&material!==materials.road&&!geometry.userData.shared)layout??=geometry
  })
  const group=new T.Group()
  for(const material of missing)group.add(new T.Mesh(layout,material))
  group.add(new T.Mesh(pista,solo))
  return group
}

export async function mountainCourse(world,moving,maps,frontages,renderer){
  const meeting=raceDay()
  const trees=vegetation(maps,renderer)
  world.add(...trees.lotes)
  const hills=await terrain(moving,maps,meeting.time,trees.branches)
  const {solo,...surfaces}=landscape(maps,hills.cover),town=village(maps,frontages),crowd=spectators()
  const materials={...town,...crowd,...meeting,...surfaces,...trees.materials}
  const stream=lookAhead({finishes:Object.keys(town),heights:hills.heights})
  const stage=stageSection(renderer,materials)
  const sections=new Map()
  const solidDepth=new T.MeshDepthMaterial({colorWrite:false})
  world.userData.revision=0
  function build(from){
    const section=new T.Group()
    const {meshes:parts,ridges,marshal,grove}=stream.take(from)
    // A timing point can become the next grid without leaving the stream.
    // Keep temporary officials separate from the permanent Grandstand.
    const post=marshal&&marshal.finish!==FINISH?new T.Group():null
    if(post)moving.add(post)
    for(const part of parts){
      const parent=post&&part.name==='marshal'?post:section
      parent.add(part.mesh??assemble(part,materials))
    }
    const wave=marshal&&chequeredFlag(post??section,marshal)
    trees.build(section,grove)
    // Only depth reaches the lighting pass. Keep the animated cutouts
    // for foliage, flags and spectators when disabling colour writes.
    for(const mesh of section.children){
      if(!mesh.castShadow)continue
      if(mesh.customDepthMaterial)mesh.customDepthMaterial.colorWrite=false
      else if(!mesh.material.alphaTest)mesh.customDepthMaterial=solidDepth
    }
    world.add(section)
    const surface=section.children.find(mesh=>mesh.material===surfaces.road)
    sections.set(from,{section,ridges,wave,surface,post,finish:marshal?.finish})
  }
  let centre=-Infinity
  // No celular ficam menos trechos guardados de uma vez: cada um traz a estrada, as casas e as arvores de 80 m em buffers grandes.
  const atras=peso.leve?-1:-3,adiante=peso.leve?4:13
  function windowAt(s){
    const next=Math.floor(s/size)*size
    const ids=new Set()
    for(let i=atras;i<=adiante;i++)ids.add(station(next+i*size))
    return ids
  }
  function lookDownCourse(){
    stream.prepare([station(centre+(adiante+1)*size),station(centre+(adiante+2)*size)])
  }
  // A grid or practice jump can replace the whole window. Give the worker the
  // new route before starting the clock, reserving synchronous construction
  // for the initial load and browsers without workers.
  function prepare(s){
    const missing=Array.from(windowAt(s)).filter(id=>!sections.has(id))
    if(missing.length)return stream.prime(missing)
    // Switching back before a preview finishes leaves the centre unchanged.
    // Drop the obsolete requests and resume streaming ahead of this grid.
    lookDownCourse()
  }
  function load(s){
    hills.update(s)
    const next=Math.floor(s/size)*size
    if(next===centre)return stage(stream.upcoming)
    centre=next
    const keep=windowAt(s)
    for(const [id,{section,post}] of sections){
      if(keep.has(id))continue
      world.remove(section)
      if(post){
        moving.remove(post)
        for(const obj of post.children)obj.geometry.dispose()
      }
      for(const obj of section.children)if(!obj.geometry.userData.shared)obj.geometry.dispose()
      sections.delete(id)
    }
    for(const id of keep)if(!sections.has(id))build(id)
    lookDownCourse()
    // Discard the old visibility list as a unit with the section.
    world.userData.surfaces=null
    world.userData.ridges=Array.from(sections.values()).flatMap(part=>part.ridges)
    world.userData.revision++
  }
  // Os primeiros trechos saem no processo auxiliar enquanto a primeira moto e montada: `iniciar` junta os dois.
  stream.prepare(Array.from(windowAt(0)))
  async function iniciar(){
    await stream.completar()
    load(0)
    return courseShaders(world,materials,solo)
  }
  function update(race,contacts,warmup){
    const s=race.player.s
    if(warmup)stage(stream.upcoming)
    else load(s)
    surfaces.update(race,contacts)
    for(const [from,{surface,wave,post,finish}] of sections){
      surface.material=surfaces.roadMaterial(from,size,race.rivals)
      if(post)post.visible=finish===race.event?.to
      if(wave&&(!post||post.visible))wave(race)
    }
    trees.update(race)
    meeting.time.value=race.elapsed
    for(const [index,bike] of race.riders.entries())crowd.field.value.setComponent(index,bike.s)
  }
  return {update,prepare,iniciar}
}
