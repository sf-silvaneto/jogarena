import * as T from 'three'
import {Batch,tint} from '../mesh.js'
import {random,clamp,hash} from '../math.js'
import {area} from './lots.js'
import {ground} from '../ground.js'

// Paint in the dry air, patched and rebuilt one house at a time.
export const siding=[
  0x47bdaf,0xd14834,0x3a89b5,0xe1b855,0xe1a377,0x9b403a,0xefb229,
  0x219896,0x669647,0x21759f,0xa6506b,0xd9613c,0x487f7c,0x698da1,
  0x7d97c3,0x693f83,0xd7ceb3,0xb7684d,0x85b4af,0x5672a8,0xeeead2,
  0xad4139,0xb1a491,0x449a70,0xe58c82,0x5799bc,0xb4ad99,0xccc59d,
  0x4b9381,0xa7c969,0xb7c9c1,0xb95036,0xced1cb,0x4f8589,0xe5d2c3]
export const zinc=[
  0xb3aca4,0xac5038,0xccccc7,0x9a9687,0xcb7c5c,0x7b8791,0xbeb6a7,
  0x913829,0xd3cac4,0x8c8377,0xb0a090,0x867366,0x8f989c,0xa74534,
  0x7c858c,0xb28166,0xa7b2b4,0x9d7765,0xa9725d,0x638891]
const oldTown=[0xc69268,0xcfab7b,0xbbb1a4,0xe4ceac,0xc5ae92,0xaabcaa,0xaea79b,0xc9c4c2]

const side=768
// Distant architecture uses the same atlas for every floor count. The
// alpha channel masks off the glass and trim from the house paint colour.
export function townMaterial(){
  const c=document.createElement('canvas')
  c.width=c.height=side*2
  const g=c.getContext('2d'),rng=random(13840)
  // Three different schedules of lit rooms, packed beside one another
  // in RGB. Mipmaps preserve the little points of light on the far hill.
  const room=document.createElement('canvas')
  room.width=room.height=side
  const night=room.getContext('2d'),gen=random(18885),veil=random(80816)
  night.fillStyle='#000'
  night.fillRect(0,0,side,side)
  night.scale(.5,.5)
  function rect(color,x,y,w,h,opacity=1){
    g.globalAlpha=opacity
    g.fillStyle=color;g.fillRect(x,y,w,h)
  }
  // The port district has plaster string courses, hood mouldings and
  // projecting sills even on blocks too far away for modelled trim.
  // Clearing a little alpha keeps the stone pale over dark paint.
  function limestone(x,y,w,h){
    rect('#372d28',x+3,y+4,w+2,h+2,.42)
    rect('#ebddc2',x,y,w,h)
    rect('#fff5df',x,y,w,2)
    g.globalCompositeOperation='destination-out'
    rect('#000',x,y,w,h,.54)
    g.globalCompositeOperation='source-over'
  }
  function section(k){
    const W=side/7,H=side/5
    g.save();g.translate(k%2*side,(k>>1)*side)
    g.beginPath();g.rect(0,0,side,side);g.clip()
    rect('#f9f8f6',0,0,side,side)
    for(let i=0;i<side;i+=3.75){
      if(k!==2){
        rect('#574638',i,0,1.85,side,.22+rng()*.2)
        rect('#ffffff',i+2,0,1.1,side,.75)
      }
      rect('#856d62',i,rng()*side,2,rng()*74,.17)
    }
    for(let i=0;i<2000;i++)rect('#524332',rng()*side,rng()*side,rng()*3,rng()*8,.1)
    if(k===3){
      // Long sheets, staggered overlaps, nail heads and the marks left
      // as water runs over the cut edge. Mip maps retain the long seams.
      for(let i=0;i<side;i+=48){
        const lap=(rng()*3|0)*49
        const tint=rng()<.49?'#6c3620':'#132636'
        rect(tint,i,0,48,side,.011+rng()*.12)
        rect('#322f27',i,0,1.9,side,.59)
        rect('#fffdf4',i+2,0,1.76,side,.93)
        for(let j=lap-203;j<side;j+=203){
          rect(tint,i,j,48,203,rng()*.061)
          rect('#412322',i,j,48,2.5,.52)
          rect('#f7f0cf',i,j+2.5,48,1.6,.79)
          for(let k=0;k<4;k++){
            const x=i+5+12*k
            if(rng()<.47)rect('#743110',x,j+5,1+rng()*4,5+rng()**2*87,rng()*.39)
            rect('#381907',x,j+5,2.76,3.1,.54)
          }
        }
      }
      for(let k=0;k<245;k++){
        rect(k%2?'#7f4220':'#fff6e9',rng()*side,rng()*side,rng()*11,rng()*115,rng()*.178)
      }
      g.restore();return
    }
    for(let i=0;i<5;i++){
      const y=i*H
      rect('#33251e',0,y,side,i===0?17:6,.4)
      rect('#151924',0,y,side,2,.73)
      if(k===2){
        rect('#fffcef',0,y+H-12,side,11,.87)
        rect('#66332b',0,y+H-6,side,3,.56)
        limestone(0,y+H-11,side,7)
        for(let j=0;j<7;j++){
          const o=j*W
          if(j%3===0){
            limestone(o+1,y+4,8,H-17)
            limestone(o,y+2,15,8)
            limestone(o,y+H-23,12,8)
          }
          limestone(o+17,y+12,W-33,6)
          limestone(o+23,y+16,6,102)
          limestone(o+W-29,y+16,6,102)
          limestone(o+W*.5-5,y+8,10,15)
          limestone(o+19,y+118,W-38,8)
        }
      }
      for(let j=0;j<7;j++){
        g.save();g.translate(j*W,y)
        const w=[61,71,53][k],h=[76,65,96][k],x=(W-w)/2,a=[26,41,20][k]
        const color=rng()<.8?'#fdf5de':'#62716d'
        rect('#3c2921',x+7,a+4,w+6,h+6,.44)
        rect('#292830',x-2,a-2,w+4,h+4)
        g.globalCompositeOperation='copy'
        // A local clip keeps the alpha tag inside this window.
        g.beginPath();g.rect(x,a,w,h);g.clip()
        rect(color,x,a,w,h,.57)
        g.globalCompositeOperation='source-over'
        const rows=k===2?3:2,cols=k===1?3:2
        const strength=()=>gen()<.26?Math.floor(gen()*139+116):0
        const tint=[strength(),strength(),strength()]
        const left=k%2*side+j*W,top=(k>>1)*side+y
        const bulb=night.createRadialGradient(left+x+w*(.24+.49*veil()),top+a+h*.38,5,left+x+w*.5,top+a+h*.48,h*.81)
        const rgb=k=>'rgb('+tint.map(v=>Math.round(k*v)).join(',')+')'
        bulb.addColorStop(0,rgb(1))
        bulb.addColorStop(.54,rgb(.66))
        bulb.addColorStop(1,rgb(.086))
        night.fillStyle=bulb
        const shutter=veil()<.31?1+veil()*h*.7:0
        const drape=veil()<.64?.08+veil()*.3:0
        for(let p=0;p<cols;p++)for(let t=0;t<rows;t++){
          const col=['#172a39','#263c48','#233642','#312d24','#405c72','#56778d','#213149','#352631'][Math.floor(rng()*8)]
          const q=x+5+(w-7)*p/cols,r=a+5+(h-7)*t/rows
          rect(col,q,r,(w-7)/cols-3,(h-7)/rows-3,.98)
          night.globalAlpha=.56+gen()*.44
          night.fillRect(left+q,top+r,(w-7)/cols-3,(h-7)/rows-3)
          if(t===0)rect('#87acb6',q,r,(w-7)/cols-3,7,.35)
        }
        night.fillStyle='#000'
        if(shutter){
          if(k===2){
            rect('#c9b9a8',x+3,a,w-6,shutter,.86)
            for(let v=1;v<shutter;v+=6)rect('#6c5846',x+3,a+v,w-6,2,.57)
          }
          night.globalAlpha=.63
          night.fillRect(left+x,top+a,w,shutter)
          for(let k=1;k<shutter;k+=6)night.fillRect(left+x,top+a+k,w,2)
        }
        if(drape){
          if(k===2){
            rect('#e7c497',x+4,a+4,w*drape,h-8,.48)
            rect('#e7c497',x+w*(1-drape)-4,a+4,w*drape,h-8,.48)
          }
          night.globalAlpha=.6
          night.fillRect(left+x,top+a,w*drape,h)
          night.fillRect(left+x+w*(1-drape),top+a,w*drape,h)
        }
        g.restore()
        if(k!==0)rect('#334252',x+W*j-3,y+a+h+4,w+8,5,.73)
        if(k===1){
          rect('#312f32',W*j,y+H-44,W,4)
          for(let p=0;p<W;p+=9)rect('#342e30',W*j+p,y+H-42,2,38)
        }
      }
    }
    g.restore()
  }
  for(let k=0;k<4;k++)section(k)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=2
  const m=new T.MeshLambertMaterial({vertexColors:true,map})
  m.roomAtlas=new T.CanvasTexture(room)
  m.onBeforeCompile=shader=>{
    shader.uniforms.rooms={value:m.roomAtlas}
    shader.vertexShader='varying float schedule;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      schedule=fract(dot(normal,vec3(35.1,73.8,57.7)));
    `)
    shader.fragmentShader='uniform sampler2D rooms; varying float schedule;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec4 swatch = texture2D(map,vMapUv);
      diffuseColor.rgb=swatch.rgb*mix(vec3(1.),diffuseColor.rgb,smoothstep(.72,.97,swatch.a));`)
      .replace('#include <opaque_fragment>',`
        if(dusk>.5) {
          vec3 power=texture2D(rooms,vMapUv).rgb;
          float strength=schedule<.33?power.r:schedule<.66?power.g:power.b;
          vec2 pane=floor(vMapUv*vec2(14.,10.));
          float bulb=fract(dot(vec2(.217,.733),pane)+schedule*3.17);
          vec3 glow=mix(vec3(1.,.411,.11),vec3(1.,.772,.527),bulb);
          vec3 warm=mix(glow,vec3(.388,.63,.91),smoothstep(.82,.98,bulb));
          outgoingLight+=warm*strength*(.92+.77*schedule);
        }
        #include <opaque_fragment>`)
  }
  return m
}
const uv=(k,w=7,h=5,start=0,row=0)=>{
  const u=.5*(k%2)+.5*start/7,v=1-.5*(k>>1)-row*.1
  const l=u+.001,r=u+.5*w/7-.001,t=v-.001,b=v-.1*h+.001
  return [l,b,r,b,r,t,l,t]
}

// Repeat seven-bay panels on the long warehouse and office elevations.
// A stable offset varies which windows have their blinds down or lights on.
function elevation(m,id,i,panel,levelCount,bays,paint,a,b,c,e){
  const dark=tint(paint,.64)
  if(panel!==2){
    m.quad(b,a,c,e,[dark,dark,paint,paint],uv(panel,Math.min(7,bays),Math.min(5,levelCount)))
    return
  }
  const dx=(b[0]-a[0])/bays,dz=(b[2]-a[2])/bays,dy=(c[1]-a[1])/levelCount
  const p=(x,y)=>[a[0]+dx*x,a[1]+dy*y,a[2]+dz*x]
  for(let j=0;j<bays;j+=7){
    const n=Math.min(7,bays-j),u=Math.floor(hash(id,i+j)*(8-n))
    for(let y=0;y<levelCount;y+=5){
      const h=Math.min(5,levelCount-y),v=Math.floor(hash(id+i,y+23)*(6-h))
      const lower=tint(paint,.64+.36*y/levelCount)
      const upper=tint(paint,.64+.36*(y+h)/levelCount)
      m.quad(p(j+n,y),p(j,y),p(j,y+h),p(j+n,y+h),[lower,lower,upper,upper],uv(panel,n,h,u,v))
    }
  }
}

export function buildings(scene,line,parcels){
  const blocks=new Map(),material=townMaterial()
  let count=0
  for(const lot of parcels){
    if(lot.id===442376025)continue // Detailed funicular ticket hall
    const {r,ground:y,z,x,sq,kind,id}=lot
    const publicHall=id===1363579309,cultural=id===337283090
    const size=328,key=Math.floor(x/size)*100+Math.floor(z/size)
    if(!blocks.has(key))blocks.set(key,new Batch())
    const m=blocks.get(key),rng=random((Math.imul(id,8831)^9303)>>>0)
    const choose=a=>a[a.length*rng()|0]
    const downtown=(y<41||z< -280&&x<110)&&sq>90
    const big=sq>385||kind==='apartments'
    let levels=publicHall?4:cultural?3:lot.levels||(downtown?3+(rng()*3|0):big?2+(rng()*3|0):1+(rng()*2.59|0))
    if(sq<27)levels=1
    const walls=cultural?0xe4e1cf:publicHall?0xc28a51:choose(downtown?oldTown:siding)
    const roof=publicHall?0x656668:cultural?0xc0c8c9:choose(zinc)
    let ring=lot.ring
    if(area(ring)<0)ring.reverse()
    const max=Math.max(...ring.map(p=>ground(line,...p)))
    const base=Math.max(y-.6,Math.min(max-.93,y+.85))
    const eave=base+levels*(downtown?3.48:2.92)+rng()*.53
    const pitch=!downtown&&ring.length===4&&rng()<.79
    const model=rng()<.22?1:0
    lot.eave=eave;lot.color=walls;lot.roof=roof;lot.floors=levels
    const N=ring.length
    let axis=0,long=0
    for(let i=0;i<N;i++){
      const [x,z]=ring[i],[u,v]=ring[(i+1)%N]
      const d=Math.hypot(x-u,z-v)
      if(d>long){axis=i;long=d}
      const paint=tint(walls,(i%3===0?.98:.92)*(.94+.08*rng()))
      const bottom=ground(line,x,z),opposite=ground(line,u,v)
      const low=Math.min(bottom,opposite,base)-.97
      const a=[x,base,z],b=[u,base,v],c=[x,eave,z],e=[u,eave,v]
      const windows=Math.max(1,Math.round(d/(downtown?2.7:2.5)))
      const panel=d<1.53||rng()<.12?3:downtown?2:model
      elevation(m,id,i,panel,levels,windows,paint,a,b,c,e)
      if(low<base-.13){
        const color=tint(0xb3a79a,.53+.32*rng())
        m.quad([u,low,v],[x,low,z],a,b,[0x484041,0x484041,color,color],uv(3,Math.min(7,windows),2))
      }
    }
    if(r)lot.ridge={axis,pitch}
    const top=i=>[ring[i%N][0],eave,ring[i%N][1]]
    if(pitch){
      const a=top(axis),b=top(axis+1),c=top(axis+2),d=top(axis+3)
      const h=clamp(Math.sqrt(sq)*.126,.32,1.85)
      const ridge=(a,b)=>[(a[0]+b[0])*.5,eave+h,(a[2]+b[2])*.5]
      const f=ridge(a,d),g=ridge(b,c)
      m.quad(b,a,f,g,roof,uv(3))
      m.quad(d,c,g,f,tint(roof,.91),uv(3))
      m.tri(d,f,a,walls,uv(3))
      m.tri(b,g,c,walls,uv(3))
    }else{
      const tri=N<=4?(N===4?[[0,2,1],[2,0,3]]:[[0,2,1]]):T.ShapeUtils.triangulateShape(ring.map(([x,z])=>new T.Vector2(x,z)),[])
      const minX=Math.min(...ring.map(p=>p[0])),minZ=Math.min(...ring.map(p=>p[1]))
      const size=Math.max(...ring.map(([x,z])=>Math.max(x-minX,z-minZ)),1)
      for(const [i,j,k] of tri){
        const a=top(i),b=top(j),c=top(k)
        const face=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0])>0?[a,c,b]:[a,b,c]
        m.tri(...face,roof,face.flatMap(([x,y,z])=>[.503+.493*(x-minX)/size,.003+.493*(z-minZ)/size]))
      }
    }
    count++
  }
  const meshes=[]
  for(const m of blocks.values())meshes.push(m.mesh(scene,material,'Port district',true,true))
  return {count,meshes}
}
