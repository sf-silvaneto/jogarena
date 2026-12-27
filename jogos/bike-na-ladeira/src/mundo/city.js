import {roofline} from './city/rooftops.js'
import {streetLights} from './city/glow.js'
import {port} from './plaza/port.js'
import {patios} from './city/patios.js'
import {shops} from './shops.js'
import {ink} from './streetwear/ink.js'
import {streetNames} from './streetwear/signs.js'
import {streetwear} from './streetwear.js'
import {park} from './park.js'
import {ascensor} from './ascensor.js'
import {planting} from './city/planting.js'
import {plaza} from './plaza.js'
import {decks} from './city/decks.js'
import {casa} from './city/house.js'
import {vehicles} from './vehicles.js'
import {downhillRoofs} from './city/terraces.js'
import {power} from './city/power.js'
import {flowers} from './flowers.js'
import {frontages} from './city/frontage.js'
import {sides} from './city/sides.js'
import {createMurals} from './murals.js'
import {Batch} from './mesh.js'
import {streetMaterial} from './city/swatches.js'
import {bins} from './city/bins.js'
import {road} from './city/road.js'
import {lots} from './city/lots.js'
import {districtGround} from './city/hill.js'
import {buildings} from './city/town.js'

export function createCity(scene,line){
  const plan=lots(line)
  const terrain=districtGround(scene,line,plan.parcels)
  const lift=ascensor(scene,line,terrain,plan.parcels)
  const town=buildings(scene,line,plan.parcels)
  const {collect,update:show}=bins(scene)
  const update=(...args)=>{show(...args);lift(...args);motors.update(...args);lamps.update();trees.update(args[3])}
  const stands=[],lights=[]
  const motors=vehicles(scene,line,collect,plan.parcels,terrain,stands)
  const murals=createMurals()
  const mat=streetMaterial()
  roofline(plan.parcels,collect,mat)
  const batch=collect(mat,'Pavement',62,292)
  const paint=collect(murals.material,'Pintura',69,216,Batch)
  const lines=collect(mat,'Distribution wires',65,260)
  power(line,lines,lights)
  lines.flush()
  const curb=collect(mat,'Retaining walls',58,205)
  const marks=ink(collect,streetNames(line))
  sides(line,curb,paint,murals,stands,marks)
  const walls=collect(mat,'House fronts',56,238)
  const detail=collect(mat,'Sashes',40,118)
  downhillRoofs(line,walls,stands)
  frontages(line,walls,detail,stands,marks)
  patios(line,walls,detail,stands,collect,plan.parcels,paint,murals)
  casa(line,detail,paint,murals,stands,lights)
  if(!line){
    flowers(line,detail,stands)
    shops(line,walls,detail,stands,collect,plan.parcels)
    plaza(line,walls,stands,collect,plan.parcels,lights)
    park(scene,line,walls,detail,stands,collect,plan.parcels)
  }else port(line,walls,stands,collect,plan.parcels,lights)
  const trees=planting(scene,line,plan,collect,walls)
  walls.flush()
  curb.flush()
  decks(line,batch)
  road(line,batch,paint,murals)
  streetwear(line,batch,detail,marks)
  detail.flush()
  batch.flush()
  paint.flush()
  const lamps=streetLights(scene,lights)
  return {lamps,trees,mapped:plan.mapped,total:town.count,stands,update}
}
