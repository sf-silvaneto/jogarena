import * as T from 'three'
import {angle,width,point,height,COURSES} from '../route.js'
import {bed} from '../ground.js'
import {edges,edgeAt,sideline,occupied} from '../edges.js'
import {Batch,at,local} from '../mesh.js'
import {mix,random} from '../math.js'

export const red=0xff4c30, sun=0xfddd49, navy=0x0b1c35, cream=0xfff9ea, sea=0x25e1c2
export const steel=0xc8c5bd, alloy=0x8c959a, black=0x222634
export const both=[-1,1]

// A slice from a tile, with the origin in the bottom left.
export function slice(tile,u=0,U=1,v=0,V=1){
  const [x,y,z,w]=tile
  return [mix(x,z,u),mix(y,w,v),mix(x,z,U),mix(y,w,V)]
}
export class Print extends Batch {
  constructor(tiles){
    super()
    this.tiles=tiles
  }
  quad(a,b,c,d,col,tile){
    const [u,v,U,V]=tile?typeof tile==='string'?this.tiles[tile]:tile:this.tiles.blank
    super.quad(a,b,c,d,col,[u,v,U,v,U,V,u,V])
  }
  // Face toward the local +z direction.
  face(f,x,y,z,w,h,tile,col=0xffffff){
    this.quad(f(x-w/2,y-h/2,z),f(x+w/2,y-h/2,z),
      f(x+w/2,y+h/2,z),f(x-w/2,y+h/2,z),col,tile)
  }
}

// Bending only at the free edge avoids gaps at the pole. The same
// displacement is applied in the depth pass to keep the shadow attached.
export function pennants(scene,draw,clock,map){
  if(!draw.count)return
  const mat=new T.MeshLambertMaterial({map,vertexColors:true})
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  mat.onBeforeCompile=depth.onBeforeCompile=shader=>{
    shader.uniforms.festivalClock=clock
    shader.vertexShader='attribute float edge; uniform float festivalClock;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float f = dot(position.xz,vec2(3.,-2.)) + festivalClock*3.1;
        transformed += edge * vec3(.07*sin(f),.054*sin(f*1.57),.116*cos(f));
      `)
  }
  const mesh=draw.mesh(scene,mat,'Race flags')
  mesh.geometry.setAttribute('edge',new T.Float32BufferAttribute(draw.wind,1))
  mesh.customDepthMaterial=depth
  return mesh
}

export function flag(draw,f,x,y,z,w=1.4){
  draw.wind??=[]
  const tile=draw.tiles.flag
  const h=w*2/3
  // The full flag is visible folded as it blows away from its hoist.
  const p=(t,v)=>f(x+t*w,y-h*(1-v)-.1*t,z+Math.sin(6.4*t)*.148*w)
  const n=8
  for(let j=0;j<n;j++){
    const a=j/n,b=(j+1)/n
    draw.quad(p(a,0),p(b,0),p(b,1),p(a,1),0xffffff,slice(tile,a,b))
    draw.wind.push(a,b,b,a)
    draw.quad(p(b,0),p(a,0),p(a,1),p(b,1),0xffffff,slice(tile,b,a))
    draw.wind.push(b,a,a,b)
  }
}

function sail(m,draw,origin,bearing,h,id,side,scale=1){
  const f=local(origin,bearing)
  draw.wind??=[]
  m.rod(f(0,-.05,0),f(0,h,0),.036,black,6,false,.018)
  m.rod(f(0,h*.19,0),f(0,h*.19+.14,0),.041,alloy)
  const p=(u,v)=>f(side*v*scale*(.19+.5*Math.min(1,u*10,(1-u)*9)),h-3*scale+u*3*scale-v*v*scale*.17,
    v*scale*.122*Math.sin(5*u+v))
  const n=10
  for(let j=0;j<n;j++){
    const a=j/n,b=(j+1)/n
    const [x,y,z,w]=slice(draw.tiles[id],a,b)
    // Rotate the lettering a quarter-turn on the vertical panel.
    for(const l of [0,1]){
      const r=1-l
      Batch.prototype.quad.call(draw,p(a,l),p(a,r),p(b,r),p(b,l),0xffffff,[x,w,x,y,z,y,z,w])
      draw.wind.push(l,r,r,l)
    }
  }
}

export function gate(m,line,{s},i){
  const b=width(line,s)*.5,o=at(line,s),a=angle(line,s)
  const p=local(o,a)
  // On Urriola the camera is still passing below the beam as the rider
  // climbs the curved timber wall. Leave room for the high line.
  const wall=COURSES[line].wall
  const overBank=wall&&s>=wall.s&&s<=wall.end
  const half=b+.24, h=overBank?4.05:3.53, bar=Math.min(.9,Math.max(.54,half*.27))
  const startY=h+bar*.5
  // On the Atahualpa flight the timing beam is below a balcony. Mount
  // the header on wall brackets one metre uphill, clear of its ironwork.
  const flight=COURSES[line].stairs.find(f=>s>=f.s&&s<f.end)
  const offset=flight?1.06:0
  const header=(x,y,z)=>p(x,y,z+offset)
  const extent=[]
  for(const side of both){
    // In the narrowest lanes, the gate is clamped to the walls, with
    // enough space to see the card number even around the projecting eave.
    const {kind}=edgeAt(line,s,side)
    const inset=!occupied(kind)&&kind!=='rail'&&kind!=='deck'
    extent.push(inset?b-.065:half+.183)
    if(inset){
      const rise=kind==='bank'?sideline(line,s,side)-o[1]:0
      if(kind==='bank'){
        // Continue the bearing above the low mural with a steel post.
        const x=side*(b+.179)
        m.rod(p(x,rise+1.93,0),header(x,h+bar,0),.072,alloy,8,true)
        m.box(p(x,rise+2.12,0),.226,.139,.283,steel,a)
      }
      const support=kind==='bank'?b+.053:b
      for(const [y,f] of [[.58+rise,p],[h-.11,header],[h+bar-.067,header]]){
        m.box(f(side*(support+.074),y,0),.196,.16,.42,navy,a)
        m.box(f(side*(support-.026),y,0),.027,.055,.247,sea,a)
      }
      const foot=kind==='bank'?b+.16:b-.014
      m.rod(header(side*foot,h-.59,0),header(side*(b-.47),h,0),.035,steel,6)
      continue
    }
    // A three-tube truss has an open profile in the approach direction.
    for(const z of [-.125,.125]){
      m.rod(p(side*(half-.12),-.18,z),p(side*(half-.12),h+bar,z),.024,steel,6)
    }
    m.rod(p(side*(half+.105),-.18,0),p(side*(half+.105),h+bar,0),.023,steel,5)
    for(let j=0;j<10;j++){
      const y=j*h*.1,t=(j+1)*h*.1
      m.rod(p(side*(half-.12),y,j%2?.125:-.125),p(side*(half-.12),t,j%2?-.125:.125),.012,alloy,4)
      m.rod(p(side*(half-.12),y,.125),p(side*(half+.105),t,0),.014,alloy,4)
    }
    m.box(p(side*half,.48,0),.36,1.25,.39,navy,a)
    m.box(p(side*half,.9,0),.371,.13,.405,red,a)
    m.box(p(side*half,.98,0),.372,.034,.407,sun,a)
    m.box(p(side*(half-.186),.58,0),.07,.2,.148,alloy,a)
    m.box(p(side*(half-.208),.58,0),.063,.12,.116,navy,a)
    m.box(p(side*(half-.23),.59,0),.04,.05,.055,sea,a)
    m.face(p,side*half,.489,.198,.306,.306,'crest')
    m.box(p(side*half,h-.13,0),.262,.144,.317,black,a)
    m.box(p(side*half,h-.13,.162),.23,.088,.011,sea,a)
    m.rod(p(side*half,h-.86,0),p(side*(half-.87),h,0),.026,steel)
  }
  m.box(header(0,startY,0),half*2+.39,bar,.33,navy,a)
  m.face(header,(extent[1]-extent[0])*.5,startY,.169,extent[1]+extent[0],bar-.016,'gate'+i)
  m.box(header(0,h-.028,0),half*2+.33,.049,.24,sun,a)
  m.face(local(header(0,0,0),a+Math.PI),0,startY,.17,half*2+.36,bar-.022,'timing')
  // A low optical timing strip at the split, set into the course surface.
  const tread=flight?(flight.end-flight.s)/flight.count:0
  const mark=(station,x)=>{
    const q=at(line,station,x,.014)
    if(flight)q[1]=height(line,flight.s+tread*Math.floor((s-flight.s)/tread))+.011
    return q
  }
  for(let j=0;j<10;j++){
    const x=b*(j/5-1),n=x+b*.2
    m.quad(mark(s-.067,x),mark(s-.067,n),mark(s+.067,n),mark(s+.067,x),j%2?cream:navy)
  }
}

export function border(line,s,side,inset=.04,h=0){
  const p=point(line,s,side*(width(line,s)*.5+inset))
  return [p.x,sideline(line,s,side)+h,p.z]
}

// At Plaza Bismarck the spectators look up from the lawn on either side
// of the deck. Both the enclosures and the people use the ground profile.
export function lawn(line,side){
  const jump=COURSES[line].jumps.find(j=>j.kind==='plaza')
  if(!jump)return
  const deck=edges(line,side).find(e=>e.s<jump.s&&e.end>jump.s&&e.kind==='deck')
  if(deck)return {...deck,kind:'lawn',lip:jump.s}
}
export function lawnSpot(line,s,side,inset=.04,h=0){
  const p=point(line,s,side*(width(line,s)*.5+1.10+inset))
  return [p.x,bed(line,s)+h,p.z]
}

// Adapt the wire and printed panels to tight turns. Across a hairpin a
// straight chord between two posts can cut 25 cm into the racing line.
function barrier(m,line,side,lo,hi,id,where=border){
  const dy=1.107
  const pointAt=t=>where(line,mix(lo,hi,t),side,.049)
  const knots=[{t:0,p:pointAt(0)}]
  function trace(a,b,depth){
    const t=(a.t+b.t)*.5,p=pointAt(t)
    const error=Math.max(...p.map((v,i)=>Math.abs(v-(a.p[i]+b.p[i])*.5)))
    if(depth&&error>.018){
      const mid={t,p}
      trace(a,mid,depth-1)
      trace(mid,b,depth-1)
    }else knots.push(b)
  }
  const cuts=COURSES[line].widths.filter(([s])=>s>lo+.02&&s<hi-.02)
  for(const [s] of [...cuts,[hi]]){
    const t=(s-lo)/(hi-lo)
    trace(knots.at(-1),{t,p:pointAt(t)},3)
  }
  function p(t,h){
    let k=1
    while(t>knots[k].t)k++
    const a=knots[k-1],b=knots[k],u=(t-a.t)/(b.t-a.t)
    return [mix(a.p[0],b.p[0],u),mix(a.p[1],b.p[1],u)+h,mix(a.p[2],b.p[2],u)]
  }
  for(let i=1;i<knots.length;i++){
    const a=knots[i-1].t,b=knots[i].t
    for(const h of [.174,dy])m.rod(p(a,h),p(b,h),.021,steel,5)
    if(!id&&i>1)m.rod(p(a,.173),p(a,dy),.014,alloy,4)
    if(id){
      const l=side===1?b:a,r=side===1?a:b
      const tile=side===1?slice(m.tiles[id],1-b,1-a):slice(m.tiles[id],a,b)
      m.quad(p(l,.125),p(r,.125),p(r,dy-.006),p(l,dy-.006),[0xd5c9b6,0xe4e0d9,0xffffff,0xffffff],tile)
    }else{
      for(let j=1;j<=7;j++)m.rod(p(a,.175+.116*j),p(b,.175+.116*j),.0075,steel,3)
    }
  }
  for(const t of [.009,.991])m.rod(p(t,-.085),p(t,dy+.009),.024,steel,5)
  const s=mix(lo,hi,.009)
  m.rod(where(line,s,side,-.17,.023),where(line,s,side,.4,.023),.028,alloy,4)
  m.rod(where(line,s,side,.32,.024),p(.009,.34),.015,steel,4)
  if(!id)for(let j=1;j<=8;j++)m.rod(p(j/9,.174),p(j/9,dy),.006,steel,3)
}

const designs=['day','rider','gear','fruit','tyre','port','course','event']
export function fences(line,batch,cloth){
  const roll=random(632416+line*74)
  const c=COURSES[line]
  for(const side of both){
    for(const edge of edges(line,side)){
      if(!occupied(edge.kind))continue
      const {s,end,kind}=edge
      const count=Math.max(1,Math.round((end-s)/(kind==='crowd'?2.29:2.83)))
      const shift=Math.floor(roll()*designs.length)
      for(let j=0;j<count;j++){
        const lo=mix(s,end,j/count),hi=mix(s,end,(j+1)/count)
        const m=batch((lo+hi)*.5)
        const block=kind==='square'?2.1:count<6?1.8:2.83
        const id=kind==='crowd'?null:designs[(shift+Math.floor(j/block))%designs.length]
        barrier(m,line,side,lo,hi,id)
        if(kind!=='crowd'&&j%5===2&&hi<s+count*2.92-1&&
          c.sections.every(p=>Math.abs(p.s-hi)>2.3)&&Math.abs(c.finish-hi)>5){
          // Keep the sail on the spectator side of the post.
          const a=angle(line,hi)+side*.472
          sail(m,cloth(hi),border(line,hi,side,.167),a,3.94+roll()*.48,roll()>.49?'sail':'feather',side)
        }
      }
    }
    const apron=lawn(line,side)
    if(!apron)continue
    const {s,end,lip}=apron
    const n=Math.round((end-s)/2.72)
    for(let j=0;j<n;j++){
      const lo=mix(s,end,j/n),hi=mix(s,end,(j+1)/n)
      const id=['day','port','valpo','event','crew','gear'][Math.floor(j*6/n)]
      barrier(batch(lo),line,side,lo,hi,id,lawnSpot)
    }
    // A tall pair of national flags marks the lip, set behind the back row.
    const top=lawnSpot(line,lip-.86,side,3.12)
    const pole=local(top,angle(line,lip))
    batch(lip).rod(top,pole(0,6.84,0),.042,steel,7,false,.026)
    flag(cloth(lip),pole,0,6.771,0,2.13)
    for(const d of [-13.37,-4.74,10.24]){
      const u=lip+d
      sail(batch(u),cloth(u),lawnSpot(line,u,side,2.91),angle(line,u)+side*.426,
        d<0?5.84:4.69,d>0?'feather':'sail',side,1.28)
    }
  }
}

