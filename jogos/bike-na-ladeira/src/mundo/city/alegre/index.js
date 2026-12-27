import {COURSES} from '../../route.js'
import {dress} from './facades.js'
import {villas} from './villas.js'
import {kiln} from './ceramics.js'
import {Batch} from '../../mesh.js'
import {Glass} from '../rooms.js'
import {edges} from '../../edges.js'
import {artists,court} from './printmakers.js'
import {fischer} from './fischer.js'
import {templeman} from './templeman.js'

function endWalls(ctx,rows,kit){
  const open=new Set([-47,82,146,189,-218,-241,253,-278,332,-401,401,439,-443,-474,476,489,554])
  for(const row of rows)for(const {s,side,front,back,top} of row.gables||[]){
    const id=Math.round(s)*side
    if(!open.has(id))continue
    const a=[front[0],front[2]],b=[back[0],back[2]]
    const F=kit.end(ctx,s,side<0?b:a,side<0?a:b,front[1],top)
    const {p,H,w,block,face,art}=F
    if(w<2.5)continue
    if(id===-47||id===-401){
      const bird=id===-47,h=bird?6.277:6.06
      const width=bird?w-.12:Math.min(w-.12,4.23)
      const l=w-width-.057,y=bird?H-h-.41:.11
      block(l-.05,y-.08,width+.1,h+.18,.046,0xfce5ba)
      ctx.tile(s,bird?'pelican':'printer',p(l,y,.071),p(l+width,y,.071),
        p(l+width,y+h,.071),p(l,y+h,.071))
      if(bird){
        art('tag0',.13,-.09,w-.26,y-.23,.117)
        block(.06,y-.149,w-.12,.122,.142,0xf5eacc)
      }else{
        for(const v of [.274,3.28]){
          const x=l*.5
          if(x>.55)kit.sash(F,x,v+.45,1.07,1.72,Math.round(v))
        }
      }
    }else if(id===439){
      block(.087,.272,w-.174,2.619,.119,0x29454c)
      ctx.tile(s,'rose',p(.137,.349,.146),p(w-.137,.349,.146),p(w-.137,2.801,.146),p(.137,2.801,.146))
      kit.sash(F,w*.478,3.99,1.22,1.624,6)
    }else{
      const n=Math.round(H/3.12),h=H/n,cols=w>4.478?2:1
      face('stone',.061,-2.7,w-.122,2.85,.029,0xb3ad9f)
      for(let k=0;k<n;k++){
        block(.05,k*h+.033,w-.1,.107,.106,0xf0ddc4)
        for(let j=0;j<cols;j++){
          const x=w*(j+.5)/cols,y=k*h+.745
          kit.sash(F,x,y,cols===1?1.274:1.107,h-1.301,id+j*2+k)
          if((j+k+id)%2===0)art('flowers',x-.515,y-.094,1.03,.759,.183)
        }
      }
    }
    open.delete(id)
  }
}

// This mapped sixteen-storey block appears twice against the open sea,
// from both stairways. Treat it as one skyline object so its windows do
// not disappear when the close street sections leave the active bins.
function skyline(tower,ctx,collect,material){
  const {ring,eave,floors}=tower
  const glass=collect(material,'Bay offices',1130,1370,Glass,false)
  const m=glass(198),height=3.48
  const face=(a,b,c,d,col,uv=ctx.art.office)=>m.quad(a,b,c,d,col,uv)
  const [u,v]=ctx.art.office
  const white=[u,v,u,v,u,v,u,v]
  for(let k=0;k<ring.length;k++){
    const [x,z]=ring[k],[r,t]=ring[(k+ring.length-1)%ring.length]
    const w=Math.hypot(r-x,t-z)
    if(w<4.8)continue
    const cs=(r-x)/w,sn=(t-z)/w,n=Math.ceil(w/6.15)
    const p=(a,y,d)=>[x+cs*a-sn*d,eave+y,z+sn*a+cs*d]
    for(let j=0;j<+floors;j++){
      const y=-height*(1+j)
      for(let i=0;i<n;i++){
        const l=i*w/n+.172,r=(i+1)*w/n-.172
        const tone=(j+i)%3===0?0xbcc8bf:(j+i)%2===0?0x98b0c2:0xd2c5ab
        face(p(l,y+.51,.173),p(r,y+.51,.173),p(r,y+3.026,.173),p(l,y+3.026,.173),tone)
      }
      if(j%4===0)face(p(0,y+3.04,.396),p(w,y+3.04,.396),p(w,y+3.37,.396),p(0,y+3.37,.396),0x51636a,white)
    }
  }
  glass.flush()
}

export function district(ctx,parcels,collect,windowMaterial,kit){
  const {material,uv}=kiln()
  const glass=collect(material,'Azulejos',108,192,Batch,false)
  ctx.tile=(s,id,a,b,c,d,col=0xffffff,...v)=>glass(s).quad(a,b,c,d,col,uv(id,...v))
  if(ctx.paint)for(const side of [-1,1])for(const e of edges(ctx.line,side)){
    if(e.kind!=='mural'&&e.kind!=='stone')continue
    const q=ctx.paint(e.s)
    if(!q.glaze)continue
    for(const panel of q.glaze)ctx.tile(...panel)
    delete q.glaze
  }
  const rows=new Set(),plots=new Map()
  for(let s=0;s<COURSES[ctx.line].finish;s+=32)rows.add(ctx.walls(s))
  for(const m of rows)for(const f of m.alegre||[])dress(ctx,f)
  endWalls(ctx,rows,kit)
  // Infill ordinals can shift when another street gains a house. Match those
  // plots by their first corner in centimetres, surveyed buildings by source ID.
  const corner=([x,z])=>Math.round(x*100)+'/'+Math.round(z*100)
  function on(id,k,s,y,fn){
    if(Array.isArray(id))id=corner(id)
    if(!plots.has(id))plots.set(id,[])
    plots.get(id).push({k,s,y,fn})
  }
  villas(on)
  artists(on)
  court(ctx,kit)
  fischer(ctx,kit,on)
  templeman(ctx,rows,kit,on)
  for(const plot of parcels){
    const {id,ring,eave}=plot
    if(id===442376069)skyline(plot,ctx,collect,windowMaterial)
    const jobs=plots.get(id<0?corner(ring[0]):id)
    if(!jobs||!eave)continue
    for(const {k,s,y,fn} of jobs){
      if(k>=ring.length)continue
      const a=ring[k],b=ring[(k+ring.length-1)%ring.length]
      const F=kit.end(ctx,s,a,b,y,eave-y)
      F.kit=kit
      F.s=s
      fn(F)
    }
  }
  glass.flush()
}
