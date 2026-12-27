import * as T from 'three'
import {createSun,bakeSun} from './sun.js'
import {createLens,pose} from './camera.js'
import {createBike} from './bike.js'
import {createGhost} from './bike/ghost.js'
import {paceFrame} from './pace.js'
import {displayTitle} from './showcase.js'
import {createMountain} from './mountain.js'
import {createEvent} from './event.js'
import {createDust} from './dust.js'
import {createGuide} from './guide.js'

// Da Jogarena: a montagem espera um quadro entre as partes, para a barra de carregamento andar; a nitidez e o aviso de falha ficam em jogo.ts.
export async function stage(m,canvas,andou=async()=>{}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
  renderer.info.autoReset=false
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const lens=createLens(renderer)
  const camera=new T.PerspectiveCamera(90,1,.105,14000)
  const scene=new T.Scene()
  const sun=createSun(scene)
  await andou(.1)
  const mountain=await createMountain(scene,k=>andou(.1+.45*k))
  await andou(.55)
  const venue=createEvent(scene)
  await andou(.75)
  const bike=createBike(mountain.patches)
  await andou(.85)
  const shadows=bakeSun(renderer,scene,m.settings.quality,bike.root)
  scene.add(bike.root)
  const dust=createDust(scene,bike,shadows?.dust)
  const guide=createGuide(scene)
  let frame,ghost,nitidez=1
  // Os orcamentos de imagem sao do original. No computador, `alta` traz as sombras finas e o dobro de amostras.
  function resize(n=nitidez){
    nitidez=n
    const {quality}=m.settings
    sun.detail(quality)
    shadows?.detail(quality)
    const low=quality==='low',medium=quality==='balanced'
    const w=innerWidth,h=innerHeight
    const pixels=2300000
    const cap=Math.min(devicePixelRatio,m.coarse?2:1.5)
    const scale=Math.min(Math.sqrt(pixels/(w*h)),cap)*nitidez
    renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
    const budget=Math.min(1.28,Math.sqrt(pixels/(canvas.width*canvas.height)))
    const supersample=quality==='high'&&nitidez===1?T.MathUtils.clamp(budget,.9,1.5):1
    lens.resize(canvas.width*supersample,canvas.height*supersample,low?0:medium?2:4)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
  }
  function draw(b,dt) {
    if(camera.view?.enabled)camera.clearViewOffset()
    const worn=m.screen==='replay'?m.film.kit:m.settings.kit
    bike.kit(worn)
    let warp=0
    if(m.screen==='title'){
      const demo=displayTitle(camera,bike,m)
      b=demo.b
      warp=demo.warp
    }else warp=pose(camera,bike,b,m.cam,m.settings.distortion,m.settings.shake)
    sun.follow(bike.root)
    dust.update(b,dt,m.settings.quality)
    if(m.pace&&!ghost){
      ghost=createGhost(mountain.patches)
      scene.add(ghost.root)
    }
    if(ghost){
      const pace=paceFrame(m.pace,b)
      if(pace)ghost.show(pace.pose,pace.opacity)
      else ghost.hide()
    }
    guide(b,m.hud&&m.settings.guide&&m.screen==='ride'&&m.cam!=='track'&&m.cam!=='drone')
    mountain.update(camera,m.settings.quality)
    venue.update(b,dt)
    renderer.info.reset()
    lens.render(scene,camera,b,warp)
    frame=b
  }
  function memory(){
    return {...renderer.info.memory,programs:renderer.info.programs.length,
      resolution:[canvas.width,canvas.height],baked:shadows?.resolution||0,moving:sun.light.shadow.mapSize.x}
  }
  return {renderer,canvas,camera,resize,draw,reset:dust.reset,memory,get frame(){return frame}}
}
