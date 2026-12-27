import * as T from 'three'
import {random,noise,smooth} from '../math.js'
import {inland} from './shore.js'
import {outside} from './hills.js'
import {atmosphere} from './air.js'
import {skyLight} from '../light.js'

const enamel=[
  0xc74127,0x52ad9c,0xe6be91,0xc7c2aa,0xecddbd,0x8c6262,0xb66e3d,
  0xca9935,0xb4ad9e,0xc6b7a7,0x547da6,0x2e8794,0x9eaa6c,0x9e8792
]
const cladding=[0xbfac99,0xc9c7bc,0xd9c7ae,0xe1d5bb,0xe3e1d5,0xa8a09a,0xb7946b,0x907867]
const roof=[0xb24928,0x8c6e61,0xb0abab,0xdfcec2,0x8d8b89,0x974533,0xad9e95,0x727a7e,0xa89178]
const lowCount=n=>Math.floor(n*.54)
function material(){
  // Mipmapped bays keep the small windows sharp at a distance without
  // flickering moiré on the high-rise strips along the foreshore.
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const ctx=canvas.getContext('2d',{alpha:false})
  const r=random(102)
  const interior=document.createElement('canvas')
  interior.width=interior.height=512
  const room=interior.getContext('2d',{alpha:false})
  const lights=random(9522)
  const bulbs=['#ffe6b6','#ffce74','#ff9843','#ffb761','#efc789','#ffda9c','#98add2']
  room.fillStyle='#000'
  room.fillRect(0,0,512,512)
  room.scale(.5,.5)
  ctx.fillStyle='#f2f1e8'
  ctx.fillRect(0,0,256,256)
  for(let j=0;j<256;j+=32)for(let i=0;i<256;i+=32){
    ctx.fillStyle='#7d7062'
    ctx.fillRect(i,j+31,32,1)
    const wide=r()<.38,w=wide?27:17,x=i+16-w*.5
    ctx.fillStyle='#a29789'
    ctx.fillRect(x-1,j+7,w+3,20)
    ctx.fillStyle='#605e5f'
    ctx.fillRect(x,j+6,w,20)
    ctx.fillStyle=r()<.27?'#7c929f':'#283444'
    ctx.fillRect(x+1,j+8,w-2,17)
    ctx.fillStyle='#e2d7cc'
    ctx.fillRect(i+15,j+7,1,19)
    // Repeat the window shape, but vary which rooms have their lights on
    // across a much larger sheet. The mip chain preserves their coverage.
    for(let a=0;a<4;a++)for(let b=0;b<4;b++){
      if(lights()>.24)continue
      const left=x+1+a*256,y=j+8+b*256
      room.fillStyle=bulbs[Math.floor(lights()*bulbs.length)]
      room.fillRect(left,y,w-2,17)
      room.fillStyle='#181622'
      room.fillRect(i+15+a*256,y,1,17)
    }
    if(r()<.25){
      ctx.fillStyle='#878688'
      ctx.fillRect(x-2,j+22,w+4,6)
      ctx.fillStyle='#e6dbcd'
      ctx.fillRect(x-2,j+24,w+4,2)
    }
  }
  const tex=new T.CanvasTexture(canvas)
  const rooms=new T.CanvasTexture(interior)
  rooms.colorSpace=T.SRGBColorSpace
  rooms.wrapS=rooms.wrapT=T.RepeatWrapping
  tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  return new T.ShaderMaterial({
    uniforms:{...skyLight,rows:{value:tex},rooms:{value:rooms}},
    vertexShader:`
      attribute vec4 lot,span;
      attribute vec3 wall,tin;
      varying vec3 paint,here,grid;
      varying vec3 variation;
      ${atmosphere}
      void main(){
        float sn=sin(lot.w),cs=cos(lot.w);
        mat2 rot=mat2(cs,sn,-sn,cs);
        vec3 p=position*span.xyz;
        bool top=normal.y>.5;
        grid=vec3(dot(p.xz,abs(normal.zx)),p.y-span.y*.5,normal.y);
        p.y+=position.x*span.w;
        here.y=max(1.,lot.y+p.y-.5*span.y);
        here.xz=lot.xz+rot*p.xz;
        vec3 n=normal;
        if(top)n=normalize(n-vec3(span.w/span.x,0.,0.));
        n.xz=rot*n.xz;
        float block=.77+.48*fract(sin(lot.x*117.+lot.z*17.)*381.75);
        paint=shade(n)*(top?tin*.74:wall*(.57+.22*position.y))*block;
        variation=fract(lot.xzz*vec3(.121,.097,.893)+dot(normal.xz,vec2(.86,.411)));
        gl_Position=projectionMatrix*viewMatrix*vec4(here,1.);
      }`,
    fragmentShader:`
      uniform sampler2D rows,rooms;
      varying vec3 paint,here,grid;
      varying vec3 variation;
      ${atmosphere}
      void main(){
        vec3 texel=texture2D(rows,grid.xy/vec2(26.,25.)).rgb;
        vec3 lit=mix(paint*texel,paint,grid.z);
        if(dusk>.5&&grid.z<.5){
          vec2 uv=(grid.xy/vec2(26.,25.)+floor(4.*variation.xy))*.25;
          vec3 glow=texture2D(rooms,uv).rgb;
          float shade=smoothstep(-12.,1.,grid.y-7.*variation.z);
          lit*=mix(.36,1.,shade);
          lit+=glow*(.18+.89*smoothstep(.064,.27,glow.r));
        }
        gl_FragColor=vec4(air(lit,here),1.);
      }`
  })
}

function sector(scene,mat,lots){
  const cube=new T.BoxGeometry()
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',cube.attributes.position)
  g.setAttribute('normal',cube.attributes.normal)
  const ids=Array.from(cube.index.array)
  ids.splice(18,6) // omit foundation
  g.setIndex(ids)
  const location=[],shape=[],walls=[],roofs=[]
  const bounds=new T.Box3(),v=new T.Vector3(),c=new T.Color()
  for(const {x,y,z,a,w,h,d,tilt,wall,tin} of lots){
    location.push(x,y,z,a)
    shape.push(w,h,d,tilt)
    c.setHex(wall).toArray(walls,walls.length)
    c.setHex(tin).toArray(roofs,roofs.length)
    bounds.expandByPoint(v.set(x,y,z))
    bounds.expandByPoint(v.set(x,y-h,z))
  }
  for(const [key,data,n] of [['lot',location,4],['span',shape,4],['wall',walls,3],['tin',roofs,3]])
    g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),n))
  g.instanceCount=lots.length
  g.boundingBox=bounds.expandByScalar(55)
  g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
  const mesh=new T.Mesh(g,mat)
  mesh.name='Outer barrios'
  mesh.renderOrder=205
  scene.add(mesh)
  return mesh
}

// Rows over low-rise terraces give way to wider commercial blocks by the
// water. Only the mapped district uses surveyed lots. These sectors
// continue the view beyond its edge without repeating a recognisable block.
export function barrios(scene,ground,emit){
  const r=random(34015)
  const pick=list=>list[Math.floor(r()*list.length)]
  const mat=material(),meshes=[]
  function district(x0,z0,x1,z1,spacing,cap){
    const lots=[]
    const len=spacing*5
    for(let zc=z0;zc<z1;zc+=len)for(let xc=x0;xc<x1;xc+=len){
      const a=(noise(xc*.0015,zc*.0018)-.5)*.98+(r()-.5)*.3
      const cos=Math.cos(a),sin=Math.sin(a)
      const order=r(),intensity=noise(xc*.004,zc*.004)
      const plaza=r()<.076
      for(let i=0;i<5;i++)for(let j=0;j<5;j++){
        const u=(i-2+r()*.19)*spacing*.93,v=(j-2+r()*.21)*spacing*.96
        const x=xc+len*.5+u*cos-v*sin,z=zc+len*.5+u*sin+v*cos
        if(x>x1||z>z1||x<x0||z<z0||outside(x,z)<spacing*.48)continue
        const coast=inland(x,z)
        if(coast<33+spacing*.5||coast>2400)continue
        const base=ground(x,z)
        const high=coast<580&&x>830
        const tower=high&&coast>143&&r()<(plaza?.42:.024)
        const chance=high?.93:.31+.62*intensity
        if(!tower&&r()>chance)continue
        const w=(.51+.28*r())*spacing,d=(.54+.29*r())*spacing
        const storeys=tower?8+r()*16:high?1.5+r()*5:1+r()*(spacing>35?4:2.5)
        const h=Math.ceil(storeys)*3.1
        const tilt=tower?0:w*(r()-.5)*.32
        const rank=tower?0:(order*.71+r()*.29)*(1+smooth(80,1500,outside(x,z))*.28)
        const wall=pick(high?cladding:enamel),tin=pick(roof)
        lots.push({x,z,w,d,a,h:h+spacing+6,y:base+h,tilt,
          wall:tower?0xede3ce:wall,tin:tower?0xbab4a9:tin,rank})
      }
    }
    lots.sort((a,b)=>a.rank-b.rank)
    const selected=lots.slice(0,cap)
    meshes.push(sector(scene,mat,selected))
    windows(selected,emit)
  }
  district(834,-570,2220,1420,26,2340)
  district(2220,-2000,4300,1300,42,1480)
  district(3180,-5200,5480,-2000,58,740)
  district(-1920,-2410,500,-774,24,1170)
  district(-2200,-774,-1026,1330,28,810)
  district(-1026,766,834,1170,14,1490)
  district(-1026,1170,834,1820,26,670)
  return (quality,frustum)=>{
    for(const mesh of meshes){
      const g=mesh.geometry
      const total=g.getAttribute('lot').count
      g.instanceCount=quality==='low'?lowCount(total):total
      mesh.visible=frustum.intersectsBox(g.boundingBox)
    }
  }
}

function windows(lots,emit){
  if(!lots.length)return
  const r=random(Math.floor(lots[0].x*731))
  const low=lowCount(lots.length)
  for(let i=0;i<lots.length;i++){
    if(r()>.174)continue
    const {x,y,z,w,d,a,tilt}=lots[i]
    const cs=Math.cos(a),sn=Math.sin(a)
    const toX=-x-95,toZ=135-z
    const u=toX*cs+toZ*sn,v=toZ*cs-toX*sn
    const lateral=Math.abs(u)>Math.abs(v)
    const X=lateral?Math.sign(u)*(.5*w+.32):(r()-.5)*w*.86
    const Z=lateral?(r()-.5)*d*.86:Math.sign(v)*(.5*d+.32)
    const p=[x+X*cs-Z*sn,y+tilt*X/w-1.55-3.1*(r()<.47?1:0),z+X*sn+Z*cs]
    const hue=r()<.12?0xc2d4ff:r()<.72?0xffb457:0xffe9ac
    emit(p,hue,.51+r()*.93,.72+r()*.397,0,i>=low)
  }
}
