import {grove} from './city/planting.js'
import {prints} from './park/print.js'
import {halls} from './park/halls.js'
import {yard} from './park/yard.js'
import {terraces} from './park/terraces.js'

export function park(scene,line,walls,detail,stands,collect,parcels){
  const gallery=parcels.find(p=>p.id===337283090)
  const hall=parcels.find(p=>p.id===1363579309)
  if(!gallery||!hall)return
  const {sheet,print}=prints(collect),grow=grove(collect,walls,834733)
  const ctx={line,walls,detail,stands,sheet,print,grow}
  halls(ctx,gallery,hall)
  yard(ctx,hall)
  terraces(ctx)
  grow.flush()
  print.flush()
}
