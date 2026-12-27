import {panes} from './plaza/glass.js'
import {row} from './shops/row.js'
import {descanso} from './shops/descanso.js'
import {terraces} from './shops/terraces.js'

// The numbers after each station identify a surveyed parcel and the
// street-facing edge of its ring, oriented left to right from outside.
export function shops(line,walls,detail,stands,collect,parcels){
  const {material,art,Glass}=panes()
  const print=collect(material,'Retail glass',112,207,Glass,false)
  const ctx={line,walls,detail,stands,print,art}
  descanso(ctx,parcels)
  terraces(ctx,parcels)
  function dress(s,id,first,shops,color,style={}){
    const lot=parcels.find(p=>p.id===id)
    if(lot)row(ctx,lot,s,first,{shops,color,...style})
  }
  const stripe='stripe',ivory='ivory',solid='solid'
  // Cerro Cárcel side. Warehouses near the bridge, then small bars and
  // shopfronts behind the spectators on the far side of each lane.
  dress(1495,442376017,4,[16],0x99423c,{street:1,plain:true})
  dress(1504,442376017,3,[21,28],0x3a609a,{trim:0xd6edb1,closed:1,tag:2,ironwork:3})
  dress(1519,442376018,5,[6,10,20],0xc5554d,{ironwork:2,order:2,shutters:0x874337,closed:2,tag:1,awning:[null,null,solid]})
  dress(1540,442376019,4,[2,4,9,12],0xe9c087,{order:2,ironwork:3,closed:4,awning:[null,ivory,null,solid]})
  dress(1557,442376020,6,[0,22],0xe29276,{trim:0xffe7c2,ironwork:2,awning:[stripe]})
  dress(1576,442376026,3,[8,3,14],0xe87669,{order:2,plain:true,ironwork:2,awning:[stripe,solid,ivory],street:1})
  dress(1594,442376027,5,[18,21,20],0xffcb9b,{ironwork:2,shutters:0x4a634c,order:2,closed:1,tag:0,awning:[null,null,solid]})
  dress(1609,442376028,5,[7,30],0xaa8763,{brick:true,ironwork:3,awning:[null,ivory],street:1})
  dress(1630,442376029,1,[3,14],0xc2e2ce,{shutters:0x4f7568,order:1,awning:[solid,stripe],street:-1})
  dress(1640,442376016,8,[27,29],0xeea877,{order:2,ironwork:2,awning:[ivory,solid]})
  dress(1646,442376016,6,[16],0xeea877,{ironwork:1})

  // East side, starting with the pale timber corner in El Descanso.
  dress(1491,442522761,4,[31,8],0xffcd9c,{plain:true,tin:true,trim:0xffe6c6,street:-1})
  dress(1499,442522761,5,[5,19],0xbadad4,{ironwork:3,closed:2,tag:3})
  dress(1512,442522760,3,[22],0x99d4dc,{plain:true,tin:true,closed:1,tag:0})
  dress(1525,442522759,4,[17,24,18],0xf0dbb1,{plain:true,shutters:0x688575,awning:[null,stripe],ironwork:2})
  dress(1546,442522758,3,[26,19,13,16],0xd69196,{order:3,ironwork:2,awning:[solid,ivory],closed:5,tag:3})
  dress(1563,442522757,4,[23,25],0xf4bf5b,{order:1,ironwork:1,awning:[ivory,solid]})
  dress(1575,442522756,3,[30,11],0xe19890,{plain:true,ironwork:2,awning:[solid,stripe]})
  dress(1590,442522749,4,[29,17,27],0x8fbcb7,{shutters:0x55514f,order:2,awning:[ivory,null,solid]})
  dress(1604,442522750,1,[24,15],0xf4cd81,{ironwork:3,awning:[stripe],brick:true})
  dress(1616,442522751,1,[9,2],0xf4e3bc,{order:2,ironwork:3,closed:1,tag:1})
  dress(1631,442522752,1,[4,22,0],0xf29784,{shutters:0x4a655c,ironwork:2,awning:[null,ivory,solid]})
  dress(1645,442522753,1,[5,14],0xffb6b8,{order:1,ironwork:2,awning:[stripe]})
  print.flush()
}
