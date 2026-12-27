import {point,width,COURSES} from './route.js'
import {lacquer,MotorBatch} from './vehicles/paint.js'
import {parkingFrame} from './vehicles/frame.js'
import {car} from './vehicles/car.js'
import {coach} from './vehicles/bus.js'
import {contact} from './vehicles/contact.js'
import {parking} from './vehicles/parking.js'
import {parked} from './plaza/crossing.js'
import {compact} from './vehicles/compact.js'

// Cars take their actual dimensions from the collision plan. The two
// centre points include the taper of the street as well as its grade.
export function atKerb(line,o){
  const station=s=>point(line,s,o.side*(width(line,s)-o.depth)*.5)
  return parkingFrame(station(o.s),station(o.end),o.side<0)
}

export function vehicles(scene,line,collect,parcels,mesh,stands){
  const {mat,decals}=lacquer()
  const near=collect(mat,'Parked vehicles',63,182,MotorBatch)
  const shadow=contact(collect,line)
  const course=COURSES[line]
  const colors=[0x983927,0xe1e4dc,0xd2d4d4,0xeee2be,0x1f556b,0xefece6,0x284986,0xb0bbb8,0x9e2d27,0xd5d1c2,0xcedcdb,0x395782]
  const cars=['pickup','sedan','hatch','sedan','hatch','sedan','hatch']
  let i=0,j=0,k=0
  for(const o of course.obstacles){
    if(o.kind!=='car'&&o.kind!=='van')continue
    const van=o.kind==='van'
    const kind=van?'van':cars[j++%cars.length]
    const livery=van?[-1,0,1,-1,1][k++%5]:-1
    car(near(o.s),decals,atKerb(line,o),kind,o.depth,colors[i%colors.length],i%12,livery)
    shadow.add(o)
    i++
  }
  for(const lip of course.jumps)if(lip.kind==='bus')coach(near(lip.s),decals,line,lip,stands)
  if(parcels)for(const [id,space] of parking(line,parcels,mesh).entries())
    compact(near(space.s),decals,space,id)
  if(line)parked(near,decals)
  near.flush()
  shadow.flush()
  return {update(b,dt,camera,quality){
    const n=quality==='low'?1:quality==='balanced'?2:4
    if(mat.map.anisotropy!==n){
      mat.map.anisotropy=n
      mat.map.needsUpdate=true
    }
  }}
}
