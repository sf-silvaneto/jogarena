import * as T from 'three'
import {Batch,local,tint} from '../mesh.js'
import {random} from '../math.js'
import {shore} from './shore.js'
import {relief} from './hills.js'
import {atmosphere} from './air.js'
import {skyLight,lightGLSL} from '../light.js'
import {underTerminal} from './quay.js'

const steel=0x33404b,white=0xf0eada
const freight=[0xb74b28,0x304a57,0xd68b23,0x195593,0x782e27,0xe2dec0,0x236669,0x9f3a25]
const pick=(r,list)=>list[Math.floor(r()*list.length)]

// Painted under the wave field, rather than coplanar with the sea. At two
// kilometres a separate patch of reflection geometry would shimmer.
function waterMarks(emit){
  const canvas=document.createElement('canvas')
  canvas.width=1536
  canvas.height=1024
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.fillStyle='#808080'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.scale(canvas.width/5000,canvas.height/3600)
  ctx.translate(1400,3500)
  function mark(x,z,a,w,h,alpha=.7,shine=false){
    ctx.save()
    ctx.translate(x,z)
    ctx.rotate(a)
    ctx.scale(w*.67,h*.9)
    const shadow=ctx.createRadialGradient(0,0,.1,0,0,1)
    const value=shine?'rgba(255,255,255,':'rgba(2,2,2,'
    shadow.addColorStop(0,value+alpha+')')
    shadow.addColorStop(.62,value+alpha*.6+')')
    shadow.addColorStop(1,'rgba(2,2,2,0)')
    ctx.fillStyle=shadow
    ctx.fillRect(-1,-1,2,2)
    ctx.restore()
  }
  const glints=[]
  function lamp(p,hue,strength=1,size=1,period=0,water=0){
    emit(p,hue,strength,size,period)
    if(water>0)glints.push([p[0],p[2],water])
  }
  function map(fleet){
    // Day shadows and wakes are in red. Store the broken reflections
    // of the mast lamps and working decks as an excess in green and
    // dark hulls in blue, foreshortened towards the central hillside.
    ctx.globalCompositeOperation='lighter'
    for(const [x,z,w] of glints){
      ctx.save()
      ctx.translate(x,z)
      ctx.rotate(Math.atan2(167-z,-113-x))
      ctx.scale(110*w,11*w)
      const g=ctx.createRadialGradient(.69,0,.04,.69,0,1)
      g.addColorStop(0,'rgba(0,255,0,.52)')
      g.addColorStop(.44,'rgba(0,255,0,.21)')
      g.addColorStop(1,'rgba(0,255,0,0)')
      ctx.fillStyle=g
      ctx.fillRect(-.31,-1,2,2)
      ctx.restore()
    }
    for(const [x,z,a,length,type] of fleet){
      if(type==='tug')continue
      const dx=-113-x,dz=167-z
      const dist=Math.hypot(dx,dz)
      const size=length*(type==='cargo'?.64:.49)
      const reach=size*dist/(dist+970)
      ctx.save()
      ctx.translate(x+dx/dist*reach*.52,z+dz/dist*reach*.52)
      ctx.rotate(a)
      ctx.scale(length*.62,reach)
      const g=ctx.createRadialGradient(0,0,.14,0,0,1)
      g.addColorStop(0,'rgba(0,0,255,.38)')
      g.addColorStop(1,'rgba(0,0,255,0)')
      ctx.fillStyle=g
      ctx.fillRect(-1,-1,2,2)
      ctx.restore()
    }
    const texture=new T.CanvasTexture(canvas)
    texture.flipY=false
    return texture
  }
  return {mark,lamp,map}
}

function enamel(){
  return new T.ShaderMaterial({
    vertexColors:true,uniforms:{...skyLight},
    vertexShader:`
      varying vec3 paint;
      ${atmosphere}
      void main(){
        vec3 here=(modelMatrix*vec4(position,1.)).xyz;
        float k=length(here-cameraPosition)*.00032;
        float haze=1.-exp(-k*sqrt(k));
        vec3 lit=color*shade(mat3(modelMatrix)*normal);
        paint=mix(lit*.68,vec3(.047,.088,.132),haze);
        if(dusk>.5)paint=mix(lit*.68,vec3(.096,.049,.082),haze);
        gl_Position=projectionMatrix*viewMatrix*vec4(here,1.);
      }`,
    fragmentShader:`
      varying vec3 paint;
      void main(){gl_FragColor=vec4(paint,1.);}`
  })
}

function seawall(m,mark,line){
  let a,b,c,d,e,f
  for(let x=-870;x<=2590;x+=8){
    const z=shore(x)
    const h=relief(x,z+4)
    const A=[x,relief(x,z+19)-.16,z+19],B=[x,h,z]
    const C=[x,7.14,z-19],D=[x,7.14,z-29],E=[x,7.76,z-30],F=[x,0,z-30]
    if(line===1&&x > -32&&x<300)for(const q of [A,B,C,D,E])underTerminal(q)
    if(a){
      if(line===1&&x > -390&&x<73){
        // The survey and the coarse offshore mesh have different grades.
        // Return the wall into the fill at the west end of the terminal.
        const toe=q=>[q[0],6.24,q[2]]
        const heel=q=>[q[0],5.87,q[2]+39]
        m.quad(toe(a),toe(A),A,a,0x605a55)
        m.quad(heel(a),heel(A),toe(A),toe(a),0x84807a)
      }
      m.quad(a,A,B,b,0x716c61)
      m.quad(b,B,C,c,0x777976)
      m.quad(c,C,D,d,0x939288)
      m.quad(d,D,E,e,0xd1c8b1)
      m.quad(e,E,F,f,0x474a4c)
    }
    a=A;b=B;c=C;d=D;e=E;f=F
    if(x%24===-6||x%24===18)mark(x,z-26,0,65,54,.51)
  }
}

// Coordinates on the terminal are metres along the dock (+X) and inland
// (+Z). The hinged forward boom is folded on unloaded cranes.
function gantry(m,origin,dir,scale,color,lift,lamp){
  const basis=local(origin,dir)
  const p=(x,y,z)=>basis(x*scale,y*scale,z*scale)
  const beam=(a,b,w,c=color)=>m.rod(a,b,w*scale,c,4)
  const box=(x,y,z,w,h,d,c=color)=>m.box(p(x,y,z),w*scale,h*scale,d*scale,c,dir)
  const nose=lift?65:4
  const reach=lift?-37:-85
  for(const side of [-1,1]){
    const x=side*13
    for(const z of [-8,28]){
      box(x,2,z,11,3.9,4.5,steel)
      beam(p(x,3,z),p(x*.48,49,z*.74),2.8)
      beam(p(x,9,z),p(x*.79,24,z>0?-7:24),1.3)
    }
    box(x*.8,22,9,3.9,3.1,39)
    beam(p(x*.5,48,24),p(x*.33,82,1),2.3)
    beam(p(x*.5,47,-6),p(x*.33,82,1),2.45)
    const left=p(x*.32,49,-8)
    const top=p(x*.33,81,1)
    for(const [q,h] of [[reach,nose],[reach*.6,nose*.56],[47,0]])beam(top,p(x*.32,49+h,q),.52,steel)
    beam(left,p(x*.32,49+nose,reach),2.16)
    beam(p(x*.32,49+nose*.84,reach*.84-1),p(x*.32,49+nose*.929,reach*.93-.5),2.42,white)
  }
  box(0,49,21,14,5.3,64)
  box(0,54,33,15,8.8,16,white)
  box(0,52,34,16,1.57,17,steel)
  box(0,82,2,12,3,5)
  box(0,44,-6,5,6,6,white)
  for(const z of [-6,24]){
    box(0,24,z,25,2.3,3)
    box(0,37,z,21,2.2,3)
  }
  box(0,46+nose,reach,10.8,3.2,3,white)
  lamp(p(0,84.2,2),0xff3829,1.89,1.34,2.34)
  lamp(p(0,51+nose,reach),0xff4527,1.47,1.32,2.8)
  lamp(p(0,58.8,31),0xffcc5d,1.22,1.25)
  lamp(p(0,41,-4),0xffe4bc,1.5,1.38)
  if(!lift){
    for(const side of [-1,1])beam(p(side*3,48,-33),p(side*3,25,-33),.37,steel)
    box(0,23,-33,11,3.2,4,0xe4a129)
  }
}

function dock(m,mark,r,x,z,angle,length,depth,cranes,paint,scale,lamp,apron=false){
  const p=local([x,7,z],angle)
  const box=(u,y,v,w,h,d,c)=>m.box(p(u,y,v),w,h,d,c,angle)
  box(0,-3.6,-depth*.5+8,length,7.2,depth+16,0x797973)
  box(0,.15,-depth+3,length+3,.6,6,0xc6c4af)
  box(0,.2,-depth+10,length,.5,1,steel)
  box(0,.2,-depth+46,length,.5,1,steel)
  for(let i=12;i<length;i+=20){
    const u=i-length*.5
    const q=p(u,0,-depth)
    mark(q[0],q[2],angle,80,54,.48)
    if(i%60===12)lamp(p(u,1.33,-depth+2),0xffb650,.82,1.01)
    box(u,-2.5,-depth,4,5.7,2.5,steel)
    box(u,.5,-depth+2,13,.7,2,0xf8b142)
  }
  for(let row=0;row<(depth-49)/18;row++){
    for(let i=15;i<length-11;i+=14.6){
      if((i|0)%52<=5||r()<.24)continue
      const y=3.1*(1+Math.floor(3*r()))
      const u=i-length*.5
      // Preserve clearance at the lower edge of the warehouse.
      const z=Math.min(-depth+57+row*18,apron&&u>10?-1:Infinity)
      box(u,y*.5,z,13.8,y,10.4,pick(r,freight))
      if(r()<.54)box(u,y+1.5,z,13.8,3,10.4,pick(r,freight))
    }
  }
  for(const [u,lift] of cranes)gantry(m,p(u,0,-depth+19),angle,scale,paint,lift,lamp)
  for(const s of [-1,1])lamp(p(s*(length*.5-2),2.07,-depth),s>0?0x57ffcc:0xff4c30,1.65,1.58,2.91)
}

function breakwater(m,mark,lamp){
  const points=[[-1030,-2130],[-717,-2355],[-235,-2370],[40,-2270]]
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i]
    const a=Math.atan2(v-z,u-x),d=Math.hypot(u-x,v-z)
    const p=local([(x+u)*.5,0,(z+v)*.5],a)
    m.box(p(0,3,0),d+15,6,34,0x55575a,a)
    m.box(p(0,8,-14),d+6,5,5,0xafae9f,a)
    mark((x+u)*.5,(z+v)*.5,a,d*1.32,87)
    for(let j=0;j<d;j+=33)m.box(p(j-d*.5,3,-22),14,5,20,0x494746,a+.38)
  }
  m.rod([40,6,-2270],[40,24,-2270],7,white,7,false,5)
  m.rod([40,24,-2270],[40,28,-2270],6.2,0xb22f23,7,true)
  m.box([40,31,-2270],6,6,6,white)
  lamp([40,35,-2270],0xffe998,4.6,2.93,4.76,1.38)
  lamp([40,25,-2263],0xe92b16,1.97,1.33)
  lamp([-235,9,-2364],0xff875b,1.71,1.24)
  lamp([-717,9,-2349],0xffd677,1.52,1.34)
}

function ship(m,mark,r,x,z,a,length,kind,color,lamp){
  // Stations from the transom to the flared bow. Small tugs use the same
  // sections with a deeper beam and a raised wheelhouse amidships.
  const tug=kind==='tug'
  const scale=length/200
  const beam=tug?33:17
  const deck=tug?21:13
  const basis=local([x,.04,z],a)
  const p=(u,y,v)=>basis(u*scale,y*scale,v*scale)
  const box=(u,y,v,w,h,d,c)=>m.box(p(u,y,v),w*scale,h*scale,d*scale,c,a)
  const pole=(from,to,w,c)=>m.rod(p(...from),p(...to),w*scale,c,4)
  if(mark){
    mark(x,z,a,length,scale*beam*4.2,.82)
    const q=p(tug?17:-70,0,beam*2.34)
    mark(q[0],q[2],a,scale*27,scale*28,.18,true)
  }
  const plan=[[-99,beam*.64],[-85,beam],[64,beam],[86,beam*.63],[100,.5]]
  let prev
  for(let i=0;i<plan.length;i++){
    const [u,d]=plan[i]
    const top=deck+(i>=3?i-2:0)*2.6
    const section=[p(u,top,-d),p(u,top,d),p(u*.98,3.2,d*.88),p(u*.98,3.2,-d*.88),
      p(u*.97,0,d*.78),p(u*.97,0,-d*.78)]
    const [A,B,C,D,E,F]=section
    if(prev){
      const [a,b,c,d,e,f]=prev
      m.quad(b,B,A,a,0x7a7265)
      m.quad(c,C,B,b,color)
      m.quad(D,d,a,A,color)
      m.quad(e,E,C,c,0xc03c23)
      m.quad(F,f,d,D,0xb33b23)
    }else{
      m.quad(A,B,C,D,color)
      m.quad(D,C,E,F,0xbe4226)
    }
    prev=section
  }
  const bridge=tug?17:-70
  const h=deck+(tug?26:19)
  box(bridge,deck+(h-deck)*.44,0,23,h-deck,beam*1.35,white)
  for(let j=1;j<=2;j++)box(bridge,deck+j*5.6,0,23.3,1.2,beam*1.4,0x657780)
  box(bridge,h,0,19,6.8,beam*1.93,white)
  box(bridge,h+.4,0,20,2.7,beam*2.02,steel)
  box(bridge-18,h-2,0,8.3,15,11,tug?0xf4a625:0xc33022)
  box(bridge-18,h+5,0,8.9,4,11.5,steel)
  pole([bridge,h+2,0],[bridge,h+17,0],1.1,white)
  pole([bridge,h+10,-11],[bridge,h+10,11],.9,steel)
  pole([88,deck,0],[88,deck+14,0],1.05,white)
  if(lamp){
    lamp(p(bridge,h+17.72,0),0xffdd88,1.37,tug?.95:1.41,0,tug?.33:1.2)
    if(!tug){
      lamp(p(88,deck+14,0),0xffba56,.97,1.07,0,.69)
      for(const s of [-1,1]){
        lamp(p(bridge,h+3.3,s*beam*1.051),s<0?0xf43524:0x4bffc1,.71,.892)
        lamp(p(bridge+8,h+.17,s*beam*1.041),0xffd284,.88,1.126)
      }
    }
  }
  if(kind==='cargo'){
    box(81,deck+2,0,21,4,17,0x3f4443)
    for(let i=0;i<9;i++){
      const h=8+Math.floor(r()*3)*4.5
      for(const side of [-1,1]){
        const y=side*8.2,u=-51+i*14.6
        box(u,deck+h*.5,y,14,h,15.5,pick(r,freight))
        if(length>185)box(u,deck+4,y,14.12,.8,15.88,0x3a4140)
        if(r()>.35)box(u,deck+h+2,y,14,4,15.3,pick(r,freight))
      }
    }
  }else if(kind==='bulk'){
    for(let i=0;i<4;i++){
      const u=-47+i*34
      box(u+10,deck+2,0,24,4,25,tint(color,1.45))
      pole([u,deck,0],[u,deck+21,0],2.6,0xdcb04b)
      pole([u,deck+10,0],[u+28,deck+17,0],1.7,0xdcb04b)
      pole([u,deck+21,0],[u+28,deck+17,0],.63,steel)
    }
  }else if(kind==='tanker'){
    box(8,deck+1.8,0,138,3.6,25,0xa84127)
    box(11,deck+4,0,112,2.9,3,0xefe8ce)
    for(let i=0;i<5;i++)box(-41+i*21,deck+4,0,6,4.2,20,0xd5923a)
  }else{
    box(-54,deck+2,0,64,5,beam*1.22,steel)
    box(21,h-14,0,55,13,beam*1.4,0xe48d25)
    for(const side of [-1,1])box(0,deck+1,side*(beam-1),134,6,5,0x1b2426)
  }
}

function launches(scene,clock,mat,r){
  // The wash follows the previous eighteen seconds of each route.
  // A rigid triangle would swing through the moored ships on a turn.
  const paths=[[1120,-1280,570,185,2.29],[700,-706,231,91,1.22],[1710,-837,267,180,.83]]
  const hull=new Batch()
  ship(hull,null,r,0,0,0,36,'tug',0x253c4d)
  const boat=hull.geometry()
  const moves=paths.map(([x,z,rx,rz,phase])=>{
    const m=new T.Mesh(boat,mat)
    m.name='Pilot launch'
    m.renderOrder=204
    scene.add(m)
    return t=>{
      const a=t*.018+phase
      m.position.set(x+rx*Math.cos(a),0,z+rz*Math.sin(a))
      m.rotation.y=-Math.atan2(rz*Math.cos(a),-rx*Math.sin(a))
    }
  })
  const strip=new T.PlaneGeometry(1,1,24,1)
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',strip.attributes.position)
  g.setAttribute('uv',strip.attributes.uv)
  g.setIndex(strip.index)
  g.setAttribute('path',new T.InstancedBufferAttribute(new Float32Array(paths.flatMap(p=>p.slice(0,4))),4))
  g.setAttribute('phase',new T.InstancedBufferAttribute(new Float32Array(paths.map(p=>p[4])),1))
  g.instanceCount=paths.length
  const foam=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{...skyLight,time:clock},
    vertexShader:`
      attribute vec4 path;
      attribute float phase;
      uniform float time;
      varying vec2 p;
      void main(){
        p=vec2(uv.x,uv.y*2.-1.);
        float a=(time-18.*uv.x)*.018+phase;
        vec2 dir=vec2(cos(a),sin(a));
        vec2 outward=normalize(dir/path.zw);
        vec2 q=path.xy+path.zw*dir+outward*p.y*(6.+uv.x*39.);
        gl_Position=projectionMatrix*viewMatrix*vec4(q.x,.09,q.y,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float time;
      ${lightGLSL}
      void main(){
        float a=abs(p.y);
        float foam=.62+.23*sin(61.*p.x+p.y*8.-time*3.3)+.14*sin(p.y*37.+p.x*43.);
        float edge=a-.83+.024*sin(29.*p.x+time);
        float k=exp(-edge*edge*175.)+exp(-a*a*(4.+43.*p.x));
        vec3 color=dusk>.5?vec3(.713,.418,.369):vec3(.66,.96,1.);
        gl_FragColor=vec4(color,(1.-p.x)*k*foam);
      }`
  })
  const wake=new T.Mesh(g,foam)
  wake.name='Wakes'
  wake.frustumCulled=false
  scene.add(wake)
  return t=>{for(const move of moves)move(t)}
}

export function harbour(scene,clock,emit,line=0){
  const r=random(40014)
  const {mark,lamp,map}=waterMarks(emit)
  const mat=enamel(),m=new Batch()
  seawall(m,mark,line)
  dock(m,mark,r,-380,-1335,.83,460,174,[[-192,1],[-92,0],[53,0],[121,1],[185,0]],0x186589,1.13,lamp)
  dock(m,mark,r,150,-802,.785,310,105,[[-88,0],[-25,1],[62,0]],0xbb4123,.85,lamp,line===1)
  dock(m,mark,r,1430,-215,-.01,492,139,[[-175,1],[-90,0],[90,0],[155,0]],0x246e88,1.11,lamp)
  breakwater(m,mark,lamp)
  const fleet=[
    [-224,-1473,.83,235,'cargo',0x182c43],[243,-898,.785,164,'bulk',0x263c4c],
    [1510,-377,-.01,253,'cargo',0x822823],
    [760,-944,.74,205,'cargo',0x14273d],[1370,-680,-.13,153,'bulk',0x18546b],
    [-75,-1790,1.03,178,'bulk',0x552d24],[368,-1521,.26,177,'tanker',0x263941],
    [958,-1923,-.28,175,'bulk',0x25323b],[1235,-2341,1.39,197,'tanker',0x702723],
    [1850,-1630,.45,238,'bulk',0x162838],[2150,-938,2.94,222,'cargo',0x2e5b64],
    [2640,-1180,.18,139,'tanker',0x96301d],[2340,-2480,.31,275,'cargo',0x243643],
    [2090,-3140,.85,188,'tanker',0x5a301c],[440,-2550,.73,157,'bulk',0x333839],
    [490,-3070,.22,233,'cargo',0x1b415d],[1490,-3880,2.49,190,'cargo',0x273243],
    [930,-550,-.28,44,'tug',0x182c42],[351,-802,1.62,36,'tug',0x942d24],
    [1760,-775,2.4,58,'tug',0x184352],[-135,-1352,.48,51,'tug',0x17232b]
  ]
  for(const args of fleet)ship(m,mark,r,...args,lamp)
  const quay=m.mesh(scene,mat,'Harbour',false,false)
  quay.renderOrder=204
  quay.geometry.computeBoundingBox()
  const boats=launches(scene,clock,mat,r)
  return {texture:map(fleet),update(t,frustum){
    quay.visible=frustum.intersectsBox(quay.geometry.boundingBox)
    boats(t)
  }}
}
