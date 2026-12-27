import {fair,booths} from './market.js'
import {cochrane} from './crossing.js'
import {memorial} from './memorial.js'
import {lamps} from './square.js'
import {local,at} from '../mesh.js'
import {angle,point,width} from '../route.js'
import {bed} from '../ground.js'
import {panes} from './glass.js'
import {front} from './front.js'

// The eastern arc enters the square from Prat. Give the mapped blocks
// windows, shopfronts, stone cornices and occupied wrought-iron balconies.
// The eaves and wall outlines come from the same lots as the distant LOD.
function merchants(ctx,parcels){
  const lots=new Map(parcels.map(p=>[p.id,p]))
  function row(id,s,i,j,grade,wall,shops,options={}){
    const lot=lots.get(id)
    if(!lot)return
    const levels=Math.min(+lot.floors,Math.max(2,Math.round((lot.eave-grade)/3.53)))
    const trim=0xffefcf
    front(ctx,lot,s,i,j,{grade,wall,trim,shops,order:2,levels,queue:!!options.balustrade,classic:true,...options})
  }
  // Lots on the southeast side of the jump.
  row(442363569,712,1,0,35.92,0x9db1a1,[14,3,9],{awning:2,stripe:true,fan:true,balustrade:[0,.64]})
  row(442363571,736,4,3,33.84,0xdca87e,[2,1,15],{awning:0,stripe:true,shutters:0x105968,balustrade:[0,.91]})
  row(442363570,760,4,3,26.67,0xf3c677,[12,5,10],{awning:1,order:1,clock:true})
  // Two rising tiers at the foot of the trestle, stepping down to the
  // corner of Almirante Señoret.
  row(442376079,711,1,0,35.32,0x92baaf,[4,7],{fan:true,shutters:0x37676a})
  row(442376078,729,1,0,33.74,0xe9cf98,[3,0,6],{order:3,balustrade:[0,1],dark:true})
  row(442376077,765,1,0,26.35,0xe4856c,[5,8,4,13],{part:[0,.63],awning:1,stripe:true,fan:true})
  row(442376077,778,1,0,26.35,0xf3c995,[9,6],{part:[.63,1],calm:true})

  // The diagonal corner across the end of the square.
  const navy=0x92a9c2
  row(332359470,876,3,2,24.15,navy,[3,0,7,10],{balustrade:[0,1],clock:true,roof:0x374655,order:1})
  row(332359470,880,5,4,24.41,navy,[1,6,14],{balustrade:[.12,1],fan:true,roof:0x374655})
  row(332359471,899,2,1,22.29,0xe89175,[6,15,7],{balustrade:[0,.75],shutters:0x354c52})
  row(332359472,925,0,7,18.04,0xecc68c,[1],{n:1,calm:true})
  row(332359472,921,7,6,20.38,0xecc68c,[4],{part:[0,.33],calm:true,order:1,stair:18.96})
  row(332359472,921,7,6,21.56,0xecc68c,[15,22],{part:[.33,.67],calm:true,order:1})
  row(332359472,921,7,6,22.76,0xecc68c,[2],{part:[.67,1],calm:true,order:1})
  row(332359472,933,1,0,18.04,0xecc68c,[0,3],{order:1,shutters:0x604442})
  row(332359472,948,3,1,18.04,0xecc68c,[10,7],{order:1,awning:0,stripe:true,shutters:0x604442})
  row(358227033,987,0,3,17.69,0xc49970,[12,5,9,1],{order:2,awning:3,stripe:true,fan:true,clock:true})
  row(358227033,970,3,2,17.69,0xc49970,[14,2,8,5],{calm:true})
  row(333171861,987,3,2,18.53,0x9fae9f,[10,2,9],{calm:true,fan:true,roof:0x733e33})

  // Across the open paving, the shops on the uphill side of the square
  // change level twice as the street falls away towards the docks.
  const quiet={calm:true,queue:false,balustrade:[.15,.96]}
  row(332359470,876,2,1,24.15,navy,[10],{calm:true})
  row(332359470,877,1,0,24.15,navy,[13,0,7],{...quiet,order:1,roof:0x374655})
  const ochre=0xd19365
  row(358225795,882,4,3,20.92,ochre,[21],{calm:true,order:1})
  row(358225795,883,3,2,20.92,ochre,[21,8],{part:[0,.33],stair:19.6,calm:true,awning:0})
  row(358225795,886,3,2,19.77,ochre,[3],{...quiet,part:[.33,.66],fan:true,awning:0,stripe:true})
  row(358225795,889,3,2,18.18,ochre,[17,19],{...quiet,part:[.66,1],shutters:0x25615c})
  row(442135173,916,2,1,17.94,0xd8b88f,[14,16,29,18],{...quiet,order:1,awning:3,fan:true})
}

// Station 938 is on the long straight edging the square. Continue that
// axis across the paving. The earlier part of the race strip curves.
function platform(line,m){
  const a=angle(line,938)
  const grid=local(at(line,938),a)
  const slab=(s,x,y=0)=>{
    const v=grid(x,0,938-s)
    v[1]=bed(line,s)+y
    return v
  }
  function walk(s,x){
    const v=slab(s,x)
    v[1]-=(s>=942&&x>-22)?.155:.035
    return v
  }
  const u=[-55,-51.68,-50.5,-45,-44.1,-35,-34,-23,-22,-11,-10,-8]
  for(let s=880;s<1031;s++){
    for(let j=1;j<u.length;j++){
      const x=u[j-1],z=u[j]
      const border=j===2||j===4||j===6||j===8||j===10
      const color=border?0x8d8280:s>910&&s<920||s>953&&s<965?0xb9ad9e:0xe6daca
      m.face('tile',walk(s,x),walk(s,z),walk(s+1,z),walk(s+1,x),color,x,s,z,s+1)
    }
    // Slope to meet the event sidewalk and the protected apron.
    const seam=s=>{
      const off=s>=896?4.865:width(line,s)*.5+3.38
      const p=point(line,s,-off)
      return [p.x,bed(line,s)-.048,p.z]
    }
    const x=u.at(-1)
    if(s<942){
      m.face('tile',walk(s,x),seam(s),seam(s+1),walk(s+1,x),0xe6daca,x,s,-4,s+1)
    }
    m.face('block',slab(s,-55,-4),slab(s+1,-55,-4),walk(s+1,-55),walk(s,-55),0x908883,s,0,s+1,4)
  }
  promenade(m,slab)
  return slab
}

// A broad pedestrian flight above the fair. The slope of this part of
// the apron is constant between stations 897 and 912. Keep the outside
// strips of pavement ramped and line up the steps with the tile inlay.
function promenade(m,slab){
  const start=897,end=912,n=18
  const iron=0x253739,brass=0xb3975c
  const pale=0xf2e6d3,grey=0xbeb1a0
  const w=[-44.1,-35,-34,-23]
  for(let i=0;i<n;i++){
    const a=start+(end-start)*i/n,b=a+(end-start)/n
    const rise=bed(1,a)-bed(1,b)
    for(let j=0;j<w.length-1;j++){
      const x=w[j],y=w[j+1],stone=j===1?0x938075:pale
      const u=slab(b,x,rise-.013),v=slab(b,y,rise-.013)
      m.face('tile',slab(a,x,-.013),slab(a,y,-.013),v,u,stone,x,a,y,b)
      m.quad(u,v,slab(b,y,-.041),slab(b,x,-.041),grey)
    }
    for(const x of [w[0],w.at(-1)]){
      m.tri(slab(a,x,-.013),slab(b,x,rise-.013),slab(b,x,-.041),grey)
    }
  }
  for(const x of [-44.1,-34.5,-23]){
    const lo=slab(start,x,1.03),hi=slab(end,x,1.03)
    m.rod(lo,hi,.065,iron,6)
    m.rod(slab(start,x,.57),slab(end,x,.57),.031,iron,4)
    for(let j=0;j<=9;j++){
      const s=start+(end-start)*j/9
      m.rod(slab(s,x,-.07),slab(s,x,1.05),.064,iron,5)
      m.rod(slab(s,x,.89),slab(s,x,.966),.092,brass,6,true)
    }
    if(x===-34.5)continue
    for(const s of [start,end]){
      const p=h=>slab(s,x,h)
      m.rod(p(-.21),p(.22),.59,grey,8,true)
      m.rod(p(.22),p(1.04),.49,pale,8,true)
      m.rod(p(1.04),p(1.21),.564,grey,8,true)
      m.rod(p(1.21),p(1.34),.354,iron,8,true,.21)
      m.rod(p(1.34),p(1.57),.21,brass,8,false,.334)
      m.rod(p(1.57),p(1.85),.334,brass,8,true,.115)
    }
  }
}
export function port(line,batch,stands,collect,parcels,lights){
  const {material,art,Glass}=panes()
  const print=collect(material,'Prat balconies',66,230,Glass,false)
  const ctx={batch,print,art,stands}
  merchants(ctx,parcels)
  booths(line,ctx)
  cochrane(batch(915),stands)
  const m=batch(945)
  const slab=platform(line,m)
  memorial(m,slab(937,-26,-.02),angle(line,938))
  lamps(line,ctx,lights)
  fair(ctx,slab,angle(line,938))
  print.flush()
}
