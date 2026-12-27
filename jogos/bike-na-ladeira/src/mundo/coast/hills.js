import * as T from 'three'
import {noise,random,mix,smooth} from '../math.js'
import {terrain} from '../data/district.js'
import {elevation} from '../path.js'
import {inland} from './shore.js'
import {atmosphere} from './air.js'
import {skyLight} from '../light.js'
import {apronBed,coveredByApron} from './quay.js'

const {x0,z0,cols,rows,step}=terrain
const x1=x0+step*(cols-1),z1=z0+step*(rows-1)
export const outside=(x,z)=>Math.max(x0-x,z0-z,x-x1,z-z1)

// Extrapolate from the survey, leaving a level strip for the port east of
// the plaza and deeply incised ridges where land rises straight out of sea.
export function relief(x,z){
  const margin=outside(x,z)
  const d=inland(x,z)
  if(d<0)return Math.max(-28,d*.62+3)
  if(margin<=0)return elevation(x,z)
  const plan=smooth(540,1300,x)*smooth(3490,2420,x)
  const climb=Math.max(0,d-mix(82,405,plan))
  const large=noise(x*.0018,z*.0016)
  const fold=Math.abs(noise(x*.0035-z*.001,z*.0021)-.41)
  const crags=noise(x*.0071,z*.0055)
  const hills=209+205*large+177*fold+64*crags+19*noise(x*.015,z*.016)
  const y=7.5+.007*d+3*crags+smooth(0,220,climb)*(1-Math.exp(-climb*.00085))*hills
  return margin>420?y:mix(elevation(x,z),y,smooth(0,420,margin))
}

// The smallest houses are only a few pixels across. Bake a second, finer
// layer of roof facets and shadows for the streets between the 3D houses.
function neighbourhood(){
  const size=1024
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d',{alpha:false})
  const r=random(254)
  const pick=a=>a[Math.floor(r()*a.length)]
  ctx.fillStyle='#666559'
  ctx.fillRect(0,0,size,size)
  for(let n=0;n<2600;n++){
    ctx.fillStyle=pick(['#7a7456','#9e8856','#99815c','#675b46','#495238','#575d39','#414f30'])
    ctx.fillRect(r()*size,r()*size,12+r()*55,12+r()*33)
  }
  for(let blockY=0;blockY<8;blockY++)for(let blockX=0;blockX<8;blockX++){
    const angle=(r()-.5)*.37
    ctx.save()
    ctx.translate(blockX*128+64,blockY*128+64)
    ctx.rotate(angle)
    ctx.fillStyle='#5b564e'
    ctx.fillRect(-59,-59,118,118)
    for(let j=4;j>=0;j--)for(let i=0;i<5;i++){
      const x=-58+23*i+r()*3,y=-58+23*j+r()*3
      const w=13+10*r(),h=12+9*r(),v=3+r()*8
      if(r()<.14){
        for(let n=0;n<6;n++){
          ctx.fillStyle=pick(['#384a2e','#243828','#313e24','#647235'])
          ctx.beginPath()
          ctx.arc(x+r()*20,y+r()*20,3+r()*11,0,Math.PI*2)
          ctx.fill()
        }
        continue
      }
      ctx.fillStyle='#312c2c'
      ctx.fillRect(x-v*.7,y+v*.3,w+v*.8,h+v*.7)
      ctx.fillStyle=pick(['#dbc397','#db8847','#4c5f71','#68aa9e','#ddc586','#aa5d52','#d4bead','#c1b5a8','#558588'])
      ctx.fillRect(x,y,w,h+v)
      ctx.fillStyle=pick(['#c5c5c5','#e2dad1','#ae4532','#933726','#878689','#b29279','#a6a6a6','#d3bfac'])
      ctx.fillRect(x,y,w,h)
      ctx.fillStyle='rgba(32,39,51,.34)'
      ctx.fillRect(x,y,w*.5,h)
      ctx.fillRect(x+1,y+h+2,w*.9,v*.56)
    }
    ctx.restore()
  }
  const t=new T.CanvasTexture(canvas)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.colorSpace=T.SRGBColorSpace
  return t
}

function axis(first,count){
  const range=[]
  for(let j=0;j<count-1;j+=3)range.push(first+j*step)
  const last=first+(count-1)*step
  range.push(last)
  for(let d=23;d<7400;d+=23+d*.062)range.push(last+d)
  for(let d=23;d<7400;d+=23+d*.062)range.unshift(first-d)
  return range
}

export function hills(scene,line=0){
  const xs=axis(x0,cols),zs=axis(z0,rows)
  const pos=[],rgb=[],uv=[],idx=[]
  function vertex(x,z){
    const y=relief(x,z)
    const d=inland(x,z)
    const dry=.18+noise(x*.007,z*.007)*.65
    const patch=noise(x*.006+.47,z*.006+8)
    const cover=smooth(80,170,d)*smooth(3200,1390,d)*smooth(.09,.58,patch)*smooth(30,240,outside(x,z))
    pos.push(x,y,z)
    uv.push(cover,patch)
    const yard=line===1&&z<z0?smooth(206,127,d)*smooth(-336,-165,x)*smooth(250,179,x):0
    rgb.push(.024+.125*dry+.123*yard,.037+.082*dry+.112*yard,.01+.048*dry+.141*yard)
    return pos.length/3-1
  }
  for(const z of zs)for(const x of xs)vertex(x,z)
  function face(a,b,c,d){
    // Sample all ten-metre edge points even though the outer mesh is
    // coarser. This keeps its seam watertight against the district DEM.
    const A=a*3,B=b*3
    if(Math.abs(pos[A]-pos[B])<.01&&(pos[A]===x0||pos[A]===x1)||
       Math.abs(pos[A+2]-pos[B+2])<.01&&(pos[A+2]===z0||pos[A+2]===z1)){
      const civic=line===1&&pos[A+2]===z0&&pos[B+2]===z0&&pos[A]>-100&&pos[A]<165
      const n=Math.round(Math.hypot(pos[A]-pos[B],pos[A+2]-pos[B+2])/step)*(civic?5:1)
      let i=a
      for(let j=1;j<n;j++){
        const q=vertex(mix(pos[A],pos[B],j/n),mix(pos[A+2],pos[B+2],j/n))
        idx.push(i,q,d)
        i=q
      }
      idx.push(i,b,d,b,c,d)
    }else idx.push(a,b,d,b,c,d)
  }
  for(let j=1;j<zs.length;j++)for(let i=1;i<xs.length;i++){
    const x=xs[i-1],z=zs[j-1],u=xs[i],v=zs[j]
    if(x>=x0&&z>=z0&&u<=x1&&v<=z1)continue
    if(line===1&&v<=z0&&coveredByApron(x,z,u,v))continue
    const c=j*xs.length+i,d=c-1,a=d-xs.length,b=a+1
    if(pos[3*a+1]<0&&pos[3*b+1]<0&&pos[3*c+1]<0&&pos[3*d+1]<0)continue
    if(z===z1&&x>=x0&&u<=x1)face(b,a,d,c)
    else if(v===z0&&x>=x0&&u<=x1)face(d,c,b,a)
    else if(x===x1&&z>=z0&&v<=z1)face(a,d,c,b)
    else if(u===x0&&z>=z0&&v<=z1)face(c,b,a,d)
    else idx.push(a,d,b,d,c,b)
  }
  const m=new T.ShaderMaterial({
    vertexColors:true,uniforms:{...skyLight,tile:{value:neighbourhood()}},
    vertexShader:`
      varying vec3 ground,lit,here;
      varying float fraction;
      ${atmosphere}
      void main(){
        here=position;
        ground=color;
        lit=shade(normal);
        fraction=uv.x;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D tile;
      varying vec3 ground,lit,here;
      varying float fraction;
      ${atmosphere}
      void main(){
        if(here.y<0.)discard;
        vec2 coord=here.xz/378.;
        vec3 roofs=texture2D(tile,coord+sin(coord.yx*4.)*.035).rgb;
        float far=smoothstep(420.,1420.,distance(here,cameraPosition));
        // Keep top-down roof facets off hills rising above us.
        float faces=smoothstep(-.08,.10,normalize(cameraPosition-here).y);
        vec3 col=mix(ground,roofs*.63,fraction*(.16+.84*far)*(.09+.91*faces));
        gl_FragColor=vec4(air(lit*col,here),1.);
      }`
  })
  const g=new T.BufferGeometry()
  // Keep the same uncut grade under distant building foundations in
  // both views. Only the visible mesh steps down into the freight yard.
  const vertices=new T.Float32BufferAttribute(pos,3)
  if(line===1)for(let i=0;i<pos.length;i+=3)
    vertices.setY(i/3,apronBed(pos[i],pos[i+2],pos[i+1]))
  g.setAttribute('position',vertices)
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,m)
  mesh.name='Coastal range'
  mesh.renderOrder=206
  scene.add(mesh)

  // Sample the actual triangle under a lot. The analytical ridge and the
  // coarser rendering mesh can differ by a full storey in a steep valley.
  function cell(axis,value){
    let i=0,j=axis.length-1
    while(j-i>1){
      const k=(i+j)>>1
      if(axis[k]<=value)i=k
      else j=k
    }
    return i
  }
  return (x,z)=>{
    const i=cell(xs,x),j=cell(zs,z),k=xs.length
    const a=(j*k+i)*3+1,b=a+3,d=a+k*3,c=d+3
    const u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j])
    return u+v<1?pos[a]*(1-u-v)+pos[b]*u+pos[d]*v
                :pos[c]*(u+v-1)+pos[b]*(1-v)+pos[d]*(1-u)
  }
}
