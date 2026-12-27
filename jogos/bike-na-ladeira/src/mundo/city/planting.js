import * as T from 'three'
import {Batch,local,tint} from '../mesh.js'
import {clamp,mix,random,noise} from '../math.js'
import {nearest,ground,bed} from '../ground.js'
import {edge} from './sides.js'
import {terrain} from '../data/district.js'
import {COURSES,point} from '../route.js'

const {sin,cos,PI}=Math
const bark=0x8e7961
const leafColors=[0x97a748,0x779140,0x8fa952,0x717d37,0x97a235,0x588344,0x769035,0x94a338]

// Several hundred leaves form one leafy branch. The stem is in the
// middle at v=0. Masked edges let the sun through onto the street.
function branches(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const g=canvas.getContext('2d')
  const rng=random(471)
  function limb(x,y,angle,len,w,level){
    const X=x+sin(angle)*len,Y=y-cos(angle)*len
    g.strokeStyle='#978362';g.lineWidth=w
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
    if(level===0){
      for(let i=0;i<14;i++){
        const u=rng()*1.28-.16
        const v=(i%2?1:-1)*(rng()*8+3.33)
        const a=mix(x,X,u)+v*cos(angle),b=mix(y,Y,u)+v*sin(angle)
        const k=150+Math.floor(rng()*105)
        g.fillStyle='rgb('+k+' '+k+' '+k+')'
        g.beginPath();g.ellipse(a,b,2+rng()*2.7,4+rng()*4.9,angle+v*.072,0,PI*2);g.fill()
      }
      return
    }
    for(let i=0;i<4;i++){
      const t=.395+i*.197
      const offset=(i===3?.051:(i%2?-1:1)*(.21+rng()*.97))
      limb(mix(x,X,t),mix(y,Y,t),angle+offset,len*(.55+rng()*.24),w*.69,level-1)
    }
  }
  limb(128,256,.026,89,4.6,3)
  limb(128,254,-.646,74,3.52,3)
  limb(127,251,.707,77,3.3,3)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const mat=new T.MeshLambertMaterial({map,alphaTest:.37,side:T.DoubleSide,vertexColors:true})
  mat.name='Summer canopy'
  return mat
}

function palm(m,origin,h,rng,box){
  const size=clamp(.68+h*.039,.8,1.15)
  const p=local(origin,rng()*2*PI)
  const sway=rng()*.54+.17
  const core=y=>p(sway*sin(y/h*1.8),y,.17*y/h)
  const r=size*(rng()*.121+.224)
  const u=rng()*PI*2
  const n=Math.ceil(h*4)
  for(let i=-4;i<n+1;i++){
    const y=i*h/n
    const w=r*(1.22-.32*sin(i/n*2.807))
    const col=tint(i<0?0x64574b:0x9c8063,.83+rng()*.19)
    m.rod(core(y),core(y+h/n),w,col,9,false,w*.96)
    if(i%2===1)m.rod(core(y),core(y+.051),w*1.015,0x675443,9)
  }
  if(box){
    const radius=size*.891
    m.rod(p(0,-.17,0),p(0,.28,0),radius,0xb2a598,12,true,radius*1.08)
    m.rod(p(0,.259,0),p(0,.31,0),radius*.89,0x76634b,12,true)
    for(let j=0;j<24;j++){
      const q=local(origin,j*2.4),len=rng()*.39+.25
      m.tri(q(.33,.32,.11),q(.41,.32,-.12),q(.51+len,.27+len*.87,0),j%2?0x7d872a:0x546927)
    }
  }
  // Each arching rachis carries paired rows of pinnae. Older, brown
  // fronds hang low. New ones rise in a tightening spiral at the crown.
  const originTop=core(h)
  for(let j=0;j<31;j++){
    const a=u+j*2.399+rng()*.22
    const t=(j+rng())/31
    const q=local(originTop,a),L=size*(3.07+rng()*.85)
    const reach=Math.min(.97,.29+2.02*t,2.76-2.55*t)
    const rise=-.26+1.95*t+.133*rng()
    const pale=t<.15
    const color=pale?0x977743:t<.33?0x5d7926:t<.73?0x699238:0x879d37
    const hue=tint(color,.76+.35*rng())
    const P=(f,d=0,down=0)=>q(L*f*reach,L*f*(rise-(.77+t*.11)*f)+d*.087+down, d)
    for(let i=0;i<7;i++){
      const a=i/7,b=(i+1)/7
      const r=(1-a*.83)*.052
      m.quad(P(a,-r),P(b,-r*.88),P(b,r*.88),P(a,r),0x887033)
    }
    for(let i=1;i<16;i++)for(const d of [-1,1]){
      const f=i/16
      const w=(.27+.38*sin(f*PI))*(1.22-.63*f)*size*(.83+rng()*.37)
      const root=P(f),next=P(f+.087)
      const mid=P(f+.071,w*.63*d,-w*.22)
      const end=P(f+.147,w*d,-w*(.67+rng()*.36))
      const shade=tint(hue,.77+rng()*.37)
      m.tri(root,next,mid,[hue,hue,shade])
      m.tri(mid,next,end,[shade,hue,tint(shade,.88)])
    }
  }
}

function tree(m,leaf,o,h,rng,small=false){
  const q=local(o,rng()*2*PI),dx=(rng()-.5)*.27*h
  const f=h*(.19+rng()*.29)
  const trunk=h*.031
  const top=q(dx*.38,f,0)
  const start=q(0,-2,0)
  m.rod(start,top,trunk*1.27,bark,6,false,trunk*.82)
  const color=leafColors[rng()*leafColors.length|0]
  const n=small?5:9
  for(let i=0;i<n;i++){
    const t=i/n,u=t*PI*2*(small?1.72:3.41)
    const r=(.33-t*t*.19)*h*(.69+rng()*.42)
    const joint=q(dx*.7+r*.59*cos(u),f+(h-f)*(.22+t*.436),r*.59*sin(u))
    const b=q(dx+r*cos(u),f+(h-f)*(.48+t*.39),r*sin(u))
    const rad=trunk*(.39+rng()*.24)
    m.rod(top,joint,rad,tint(bark,.75),5,false,rad*.62)
    m.rod(joint,b,rad*.66,tint(bark,.57),4,false,rad*.16)
    for(let j=0;j<(small?5:10);j++){
      const a=j*2.405+rng()*.314
      const P=local(b,a)
      const highlight=j===0||j%4===1
      const w=h*(.144+rng()*.077)
      const H=(highlight?.24:.11)*h
      const y=(j===2||j===8?-.22:j===6?-.12:highlight?.14:.063)*h
      const z=(.136+rng()*.08)*h
      const tilt=w*(rng()-.5)*.42
      const dark=tint(color,.47+rng()*.29)
      const lit=tint(color,(highlight?1.11:.86)+rng()*.31)
      leaf.quad(P(-w,-.67*H-tilt,-z*.42),P(w,-.67*H+tilt,-z*.42),P(w,y+tilt,z),P(-w,y-tilt,z),[dark,dark,lit,lit])
    }
  }
}


function distantGroves(scene,free,l,rng){
  // Silhouettes in the gullies and between distant streets. No transparent
  // overdraw over the district, and no shadow draws for individual leaves.
  const crowns=[[],[],[]]
  const {x0,z0,cols,rows,step}=terrain
  let total=0
  for(let i=0;i<21500;i++){
    const x=x0+rng()*(cols-1)*step,z=z0+rng()*(rows-1)*step
    if(!free(x,z)||!free(x+1,z+1)||nearest(l,x,z))continue
    const density=noise(x*.012,z*.009)
    if(density<.35||z<-310&&density<.57)continue
    const h=3+rng()*6
    const turn=rng()*PI,p=local([x,ground(l,x,z),z],turn)
    const color=tint(leafColors[8*rng()|0],.72+rng()*.19)
    for(let j=0;j<3;j++){
      const a=j*2.26,r=(.25+rng()*.16)*h
      const X=j?cos(a)*r*.74:0,Z=j?sin(a)*r*.74:0,Y=(j?.57:.84)*h
      crowns[j].push({xyz:p(X,Y,Z),r,turn,color})
    }
    total++
  }
  // The same tapered crown repeats at three offsets per tree. Store the
  // main canopy first so even Low retains every tree in the silhouette.
  const shape=new Batch()
  const q=t=>[cos(t),.13*sin(t*4.41),sin(t)]
  for(let i=0;i<5;i++){
    const a=q(i*2*PI/5),b=q((i+1)%5*2*PI/5)
    shape.tri([0,.65,0],b,a,[0xffffff,0xe1e1e1,0xe1e1e1])
    shape.tri([0,-1.88,0],a,b,[0x595959,0xe1e1e1,0xe1e1e1])
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  mat.name='Distant groves'
  const trees=new T.InstancedMesh(shape.geometry(),mat,total*3)
  trees.name='Valleys'
  const m=new T.Matrix4(),scale=new T.Vector3(),shade=new T.Color()
  let i=0
  for(const group of crowns)for(const {xyz,r,turn,color} of group){
    m.makeRotationY(-turn).scale(scale.setScalar(r)).setPosition(...xyz)
    trees.setMatrixAt(i,m)
    trees.setColorAt(i++,shade.setHex(tint(color,1.13)))
  }
  scene.add(trees)
  return {total,update(quality){
    trees.count=total*(quality==='low'?1:quality==='balanced'?2:3)
  }}
}

const palms=[
  [11,1,9.03,7], [367,-1,6.62,8.26], [479,-1,5.25,7.37], [792,-1,5.45,9],
  [983,1,4.81,6.1],[1047,-1,5.71,9.6],[1059,-1,6.12,8],
  [1077,-1,6.19,9,1],[1088,1,6.32,8,1],[1099,-1,6.22,7.6,1],[1106,1,6.22,8.21,1],
  [1455,-1,5.62,7.41],[1471,-1,5.83,7.64],
  [1683,-1,7.5,8.43,1],[1706,-1,7,9.31,1],[1721,-1,10.4,7.7,1],
  [1733,-1,6.5,8.6,1],[1739,1,6,9.42,1]
]
const named=[
  [7,1,6.24,5.73],[34,-1,4.19,6.41],[42,1,9.48,5.4],[80,-1,4.3,7.36],
  [93,-1,3.53,7.16],[158,1,6,6],[177,-1,4.48,7.41],[202,1,8.6,7],
  [209,1,8.55,5.47],[251,1,9.1,6.89],[346,-1,7.8,5.04],[359,1,7.84,6.2],
  [410,1,7.03,8],[466,1,4.86,6.12],[610,1,4.38,6.91],[697,1,6.26,7.6],
  [1065,-1,6.5,6.81],[1114,1,4.81,5.29],[1119,-1,6.22,8.31],
  [1145,-1,4.22,7.42],[1287,1,8.88,6.41],[1380,1,3.66,6.84],[1464,-1,9,8.39]
]

// Gap plantings sized to the openings between Templeman and the stairs.
const lookoutPalms=[
  [17,-1,2.56,7.34], [178,-1,3.8,8.18], [276,-1,7.2,7.87],
  [382,1,5.2,7], [526,-1,8.8,6.52],[627,1,4.8,7.44],
  [718,1,6.1,9.7,1], [765,1,6.24,8.9,1]
]
// The last square uses centreline offsets. Those keep the planting
// tied to the paving and outer plaza buildings as the lane flares.
const plazaPalms=[[918,-22.7,9.42],[952,-28.4,7.89],[999,-15.2,9.08],[1012,-19.9,8.62],
  [892,-24,7.4],[892,-44,8.71]]
const lookoutTrees=[
  [18,1,7.31,5.77],[78,-1,4.41,6],[112,1,4.7,6.7],
  [135,1,4.83,5.8],[183,1,6,5.4],[247,-1,5.4,7.82],[311,-1,6.1,6.72],
  [377,-1,5.23,6.89],[385,-1,4.41,5.88],[432,-1,5.6,7.61],
  [470,1,4.12,5.21],[508,1,5.71,6.3],[539,1,7.7,7.84],
  [576,1,4.73,6.17],[604,-1,4.88,6.48],[701,1,6,5.12],[843,-1,4.56,6.32]
]
const canopy=new WeakMap()
export function grove(collect,wood,seed=72863){
  if(!canopy.has(collect))canopy.set(collect,branches())
  const leaf=collect(canopy.get(collect),'Foliage',61,178,Batch)
  const rng=random(seed)
  const grow=(s,x,y,z,h)=>tree(wood(s),leaf(s),[x,y,z],h,rng,h<4.1)
  grow.flush=leaf.flush
  return grow
}

export function planting(scene,l,plan,collect,wood){
  const broad=grove(collect,wood,3457)
  const rng=random(6621)
  const used=[]
  function occupied(x,z,dist){
    return used.some(([u,v])=>(x-u)**2+(z-v)**2<dist*dist)
  }
  for(const [s,d,v,h,box] of l?lookoutPalms:palms){
    const p=edge(l,s,d,v)
    if(box)p[1]=bed(l,s)
    else p[1]=ground(l,p[0],p[2])
    palm(wood(s),p,h,rng,box)
    used.push([p[0],p[2]])
  }
  if(l){
    const rng=random(8834)
    const base=point(l,938),grid=local([base.x,0,base.z],base.angle)
    for(const [s,x,h] of plazaPalms){
      const p=grid(x,bed(l,s),938-s)
      palm(wood(s),p,h,rng,true)
      used.push([p[0],p[2]])
    }
  }
  function grow(s,x,z,h){
    used.push([x,z])
    broad(s,x,ground(l,x,z),z,h)
  }
  for(const [s,d,v,h] of l?lookoutTrees:named){
    const [x,,z]=edge(l,s,d,v)
    if(plan.free(x,z))grow(s,x,z,h)
  }
  for(let s=0;s<COURSES[l].finish-55;s+=.74){
    const d=rng()<.5?-1:1
    const [x,,z]=edge(l,s,d,5.4+rng()*19)
    if(!plan.free(x,z)||!plan.free(x+1,z)||!plan.free(x,z-1)||occupied(x,z,4.23))continue
    const r=nearest(l,x,z)
    if(!r||r.edge<6.24||r.s>(l?880:1661))continue
    if(l&&(r.side===1&&r.s>384&&r.s<420&&r.edge<11.3||
      r.side===-1&&r.s>216&&r.s<240&&r.edge<8.4))continue
    const h=2.65+rng()*6.44
    if(h<5||plan.free(x-1,z+1)&&plan.free(x+1,z+1))grow(s,x,z,h)
  }
  broad.flush()
  const canopy=distantGroves(scene,plan.free,l,rng)
  return {near:used.length,far:canopy.total,update:canopy.update}
}
