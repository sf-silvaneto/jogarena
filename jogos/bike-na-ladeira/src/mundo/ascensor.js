import * as T from 'three'
import {ways,buildings} from './data/district.js'
import {clamp,mix} from './math.js'
import {workshop} from './ascensor/construction.js'
import {paint} from './ascensor/paint.js'
import {cabin,cabinFloor,lane} from './ascensor/cabin.js'
import {incline} from './ascensor/incline.js'
import {stations} from './ascensor/stations.js'

export function railway(parcels){
  const path=ways.find(w=>w.id===370806620)
  const [a,b]=path.pts
  const [x,,z]=a,[u,y,v]=b
  const length=Math.hypot(u-x,v-z),sn=(u-x)/length,cs=(z-v)/length
  // The 10 m DEM smooths the abrupt break above Elías. Keep both surveyed
  // ends in plan, and carry the upper station on a stepped retaining wall.
  const grade=.69
  const rail=t=>1.151+grade*(length-t)
  const p=(X,Y,t)=>[x+X*cs+t*sn,y+Y,z+X*sn-t*cs]
  const local=(X,Z)=>[(X-x)*cs+(Z-z)*sn,(X-x)*sn-(Z-z)*cs]
  const ring=parcels.find(q=>q.id===442376025)?.ring||buildings.find(q=>q.id===442376025).pts
  const parcel=ring.map(a=>local(...a))
  const topT=1.67,bottomT=length-1.67
  const top=rail(topT)+cabinFloor,bottom=rail(bottomT)+cabinFloor
  return {p,length,grade,rail,parcel,sn,cs,topT,bottomT,top,bottom}
}

// Equal and opposite counterweights. Ease only the first and last 13%
// of the ride so the cable runs at a constant speed through the middle.
export function progress(time){
  const half=23
  const t=((time+10.12)%(half*2)+half*2)%(half*2)
  const u=clamp((t%half-2.5)/18),r=.13
  const k=(u<r?u*u/(2*r):u>1-r?1-r-(1-u)**2/(2*r):u-r*.5)/(1-r)
  return t<half?k:1-k
}

export function ascensor(scene,line,terrain,parcels){
  const c=railway(parcels)
  const {p,sn,cs,rail,length}=c
  const ray=new T.Raycaster()
  function doorstep(x,t,y){
    if(!terrain)return y
    const [X,Y,Z]=p(x,0,t)
    ray.set(new T.Vector3(X,200,Z),new T.Vector3(0,-1,0))
    const hit=ray.intersectObject(terrain,false)[0]
    return hit?hit.point.y-Y:y
  }
  c.entry=doorstep(4.83,-5.6,5.74)
  c.exit=doorstep(.39,length+11.6,-1.39)
  const {mat,tiles}=paint()
  const fixed=workshop(p,tiles)
  incline(fixed,c)
  stations(fixed,c)
  const stationsMesh=fixed.m.mesh(scene,mat,'Ascensor Reina Victoria')
  const cars=[]
  for(let i=0;i<2;i++){
    const parts=workshop((x,y,t)=>[x*cs+t*sn,y,x*sn-t*cs],tiles)
    cabin(parts,c.grade,i)
    // Instanced meshes are omitted from the static district shadow bake.
    // Only the moving shadow map may contain these two cars.
    const car=new T.InstancedMesh(parts.m.geometry(),mat,1)
    car.name='Reina Victoria '+(i+1)
    car.castShadow=car.receiveShadow=true
    scene.add(car)
    cars.push(car)
  }
  function place(t){
    for(let i=0;i<2;i++){
      const d=mix(c.topT,c.bottomT,i?1-t:t)
      cars[i].position.set(...p(i?-lane:lane,rail(d),d))
    }
  }
  place(progress(0))
  const center=new T.Vector3(...p(0,rail(length*.5),length*.5))
  return (b,dt,camera,quality)=>{
    const distance=camera.position.distanceTo(center)
    stationsMesh.visible=distance<(quality==='low'?151:quality==='balanced'?241:410)
    cars[0].visible=cars[1].visible=distance<(quality==='low'?90:quality==='balanced'?151:216)
    if(cars[0].visible)place(progress(b.time||0))
  }
}
