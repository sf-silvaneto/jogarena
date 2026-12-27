import {panes} from './plaza/glass.js'
import {front} from './plaza/front.js'
import {roofs} from './plaza/roofs.js'
import {lamps,tower} from './plaza/square.js'
import {montt} from './plaza/montt.js'

// Each pair of ring indices runs from left to right as seen in the
// square. Keep the clipped survey outlines and eaves from the city pass.
export function plaza(line,batch,stands,collect,parcels,lights){
  const {material,art,Glass}=panes()
  const print=collect(material,'Shop glass',120,228,Glass,false)
  const ctx={batch,print,art,stands}
  const face=(id,s,a,b,style)=>{
    const lot=parcels.find(p=>p.id===id)
    if(lot)front(ctx,lot,s,a,b,style)
  }

  // Uphill street on the left, down to a long ochre corner at the turn.
  montt(ctx)
  const corner={wall:0xe3b87d,trim:0xfff6db,grade:33.72,levels:3,order:2,
    classic:true,shutters:0x396754,calm:true}
  face(442376013,1676,4,3,{...corner,shops:[10,3],awning:1,stripe:true,balustrade:[0,.8]})
  face(442376013,1677,3,2,{...corner,shops:[3]})
  face(442376013,1678,2,1,{...corner,shops:[3,12],closed:3})
  face(442376012,1677,1,0,{wall:0x93bbad,trim:0xfaead3,grade:35.47,stair:31.40,link:4.82,
    shops:[4,8,9,12],levels:5,roof:0x71777d,order:3,dark:true,calm:true,closed:1,shutters:0x637e78})
  face(442376011,1683,0,4,{wall:0xe08672,trim:0xffe5c1,grade:31.40,stair:29.16,
    shops:[1],awning:0,stripe:true,levels:3,roof:0x585668,classic:true})
  const ochre={wall:0xf2bb63,trim:0xfff3d9,classic:true,order:2,fan:true}
  face(442376010,1688,3,2,{...ochre,shops:[7]})
  face(442376010,1692,2,1,{...ochre,shops:[0],awning:0})
  face(442376010,1700,1,0,{...ochre,shops:[5,2,14],awning:0,stripe:true,balustrade:[.58,1]})

  // Flower market and street of small shops behind the timing stage.
  const pale={wall:0xffc2a8,trim:0xffefdd,order:2,classic:true,levels:4,shutters:0x66534f}
  face(442522754,1677,1,0,{...pale,shops:[11,3],awning:0,stripe:true,grade:30.74,stair:29.16,setback:4})
  face(442522754,1677,2,1,{...pale,shops:[8,12],grade:34.96,stair:30.74,levels:3,calm:true})
  const terrace={wall:0xeea985,trim:0xfff6e7,order:2,classic:true,fan:true}
  face(442522748,1683,8,7,{...terrace,shops:[15,12,8],awning:0,stripe:true,calm:true,closed:4})
  face(442522748,1683,9,8,{...terrace,shops:[3],calm:true})
  face(442522748,1709,11,9,{...terrace,shops:[1],awning:0})
  face(442522748,1728,12,11,{...terrace,shops:[15,10,6,9,4],awning:0,stripe:true,closed:3})
  face(442522748,1746,14,12,{...terrace,shops:[8],awning:0})

  // Narrow mint building in line with the fountain and clock over the
  // far side of the runout. Leave the streets through to the port open.
  const mint={wall:0x97ccba,trim:0xfff8e9,order:1,dark:true}
  face(335509643,1749,4,2,{...mint,shops:[3,11],awning:0,stripe:true})
  face(335509643,1749,0,4,{...mint,shops:[6,13],awning:0,balustrade:[0,.65]})
  face(335509643,1749,2,1,{...mint,shops:[9,15],calm:true,balustrade:[.36,1]})
  const row={levels:3,trim:0xfff0db,calm:true}
  face(335509645,1750,0,4,{...row,part:[0,.29],wall:0xea9678,shops:[14,5],classic:true,balustrade:[0,.87],shutters:0x794c46})
  face(335509645,1750,0,4,{...row,part:[.29,.71],wall:0xf2c77b,shops:[0,7,3],order:2,clock:true})
  face(335509645,1750,0,4,{...row,part:[.71,1],wall:0x99bfb9,shops:[10,1],order:1,fan:true})
  face(442522771,1750,3,1,{...row,wall:0xdeb895,shops:[13,12]})

  const high=parcels.find(p=>p.id===333171846)
  if(high)tower(ctx,high,1700)
  roofs(ctx,parcels)
  lamps(line,ctx,lights)
  print.flush()
}
