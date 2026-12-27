import * as T from 'three'
import {COURSES,angle,bend,width,point,surface} from '../route.js'
import {edges,occupied} from '../edges.js'
import {random,clamp} from '../math.js'
import {navy,cream,black,border,both,lawn,lawnSpot} from './signs.js'
import {model} from './people.js'

// A person's shirt, skin, trousers, features, animation and transform are
// instance data. The three LODs of a pose share the same animation so the
// fans keep their stance and gesture when they pass the camera.
const skin=[0x965c40,0xce875e,0xc88865,0xe8a374,0xe7b688,0xaf714c,0xe5aa7c,0xa06141,0xcd9063]
const shirts=[navy,cream,black,0xe8e4d5,0x2d6665,0xffba43,0xa63549,0xffffff,0x20222a,0x99abbd,
  0x4363a2,0x166c84,0x6694c2,0x504044,0x506047,0xbdc6b1,0xe53b2e,0x87cada,0xe4e9eb,0x875481,0x934e6b]
const pants=[0x333236,0x46413d,0x2d4354,0x827565,0x25272a,0xb99672,0x415054,0x495e7d,0x798198]
const nearCap=5.55,midCap=16,farCap=99
const forward=new T.Vector3()
const colour=new T.Color()

function animated(map,pass,eye){
  const mat=new T.MeshLambertMaterial({map,vertexColors:true})
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  const declarations=`
    attribute vec4 clothes;
    attribute vec4 complexion;
    attribute vec4 denim;
    attribute vec4 motion;
    uniform vec4 riderPass;
    uniform float eyeLevel;
    bool style(float bit){
      return mod(floor(complexion.w / bit),2.)>.5;
    }
    // A quick hand signal timed to the green light.
    mat2 startCue(){
      float a=2.256*smoothstep(.006,.262,riderPass.z);
      return mat2(cos(a),sin(a),-sin(a),cos(a));
    }
    vec3 dye(){
      float key=mod(motion.w,16.);
      if(key<.5)return vec3(1.);
      if(key<1.5)return clothes.rgb;
      if(key<2.5)return denim.rgb;
      vec3 skin=complexion.rgb*1.045+vec3(.016,.013,.011);
      if(key<3.5)return skin;
      if(key<4.5){
        return style(64.)?vec3(.84,.83,.79):(style(128.)?vec3(.78,.058,.018):clothes.rgb*.73);
      }
      if(key<5.5)return vec3(.013,.008,.006)+vec3(.39,.18,.063)*pow(fract(clothes.w),5.);
      if(key<6.5)return style(128.)?vec3(.73,.70,.64):vec3(.024,.026,.028);
      if(key<7.5)return style(4.)?skin:denim.rgb;
      if(key<8.5)return style(16.)?skin:clothes.rgb;
      if(key<9.5)return style(64.)?vec3(.95,.7,.025):(style(128.)?vec3(.04,.56,.48):vec3(.98,.053,.02));
      return style(128.)?vec3(.078,.047,.035):(style(64.)?vec3(.015,.09,.115):vec3(.01,.037,.05));
    }
  `
  const prepare=`
    float region=floor(motion.w/16.);
    vec2 rel=riderPass.xy-instanceMatrix[3].xz;
    float response=1.-smoothstep(5.,40.,length(rel));
    float time=clothes.w+riderPass.z*(5.9+.076*clothes.w);
    float sway=sin(time*.44);
    bool head=(region>0. && region<7.) || region==9.;
    mat2 look=mat2(1.),nod=mat2(1.);
    // Phone and camera users follow with their shoulders, too. The hip
    // stays fixed. In the plaza, eyes follow the rider up over the ramp.
    bool filming=style(4096.);
    mat2 track=mat2(1.);
    if(head||filming){
      vec2 side=normalize(instanceMatrix[0].xz);
      float gaze=dot(side,normalize(rel+vec2(.0001)));
      float turn=clamp(gaze,-.88,.88)*response*.82+.08*sway;
      if(filming){
        float bodyTurn=.73*turn*smoothstep(.81,1.23,position.y);
        track=mat2(cos(bodyTurn),-sin(bodyTurn),sin(bodyTurn),cos(bodyTurn));
        turn-=bodyTurn;
      }
      if(head){
        look=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
        float h=eyeLevel-instanceMatrix[3].y-1.607*instanceMatrix[1].y;
        float lift=clamp(h/max(2.,length(rel)),-.58,.57)*response*.86;
        vec2 cs=normalize(vec2(1.,lift));
        nod=mat2(cs.x,-cs.y,cs.y,cs.x);
      }
    }
  `
  const orient=`
    if(head){
      objectNormal.yz=nod*objectNormal.yz;
      objectNormal.xz=look*objectNormal.xz;
    }
    if(filming)objectNormal.xz=track*objectNormal.xz;
    if(region==12.)objectNormal.yz=startCue()*objectNormal.yz;
  `
  const movement=`
    bool activePart=region==0. || region==1. ||
      (region==2. && style(1.)) || (region==3. && style(2.)) ||
      (region==4. && style(8.)) ||
      (region==5. && style(8.)) || (region==6. && style(32.)) || region>=8.;
    #ifdef USE_MAP
      if(region==9.){
        float id=floor(fract(clothes.w)*2.)*2.+(style(16384.)?1.:0.);
        float row=style(256.)?0.:(style(8.)?3.:1.+mod(floor(clothes.w),2.));
        vMapUv=vec2(2048.+128.*id,2048.-128.*(row+1.))+vec2(2.)+uv*124.;
        vMapUv/=vec2(2560.,2048.);
      }
      if(region==10.){
        float id=mod(floor(clothes.w),8.);
        vMapUv=vec2(2048.+256.*mod(id,2.),1536.-256.*(floor(id*.5)+1.))+vec2(2.)+uv*252.;
        vMapUv/=vec2(2560.,2048.);
      }
      if(region==11.){
        float id=mod(floor(clothes.w),4.);
        vMapUv=vec2(2050.,394.-120.*id)+uv*vec2(508.,116.);
        vMapUv/=vec2(2560.,2048.);
      }
    #endif
    float cheer=.5+.5*sin(time);
    float lift=style(512.)?0.:denim.w;
    float jump=lift*response*cheer*(1.+.59*riderPass.w);
    float body=clamp((position.y-.25)*.8,0.,1.);
    if(!activePart){
      // Collapse unused accessories to zero area at the shoulder.
      transformed=vec3(0.,1.399,.06);
    }else{
      if(head){
        vec3 pivot=style(512.)?vec3(0.,1.391,.316):vec3(0.,1.463,.094);
        // Alternate between long locks and a pair tucked behind the
        // ears. Uncovered crowns also vary in height and parting.
        float h=position.y-pivot.y;
        if(region==4. && style(16384.)){
          float tip=1.-smoothstep(-.09,.166,h);
          transformed+=vec3(-.028*sign(position.x),.104,-.14)*tip;
        }
        if(region==1. && !style(1.) && mod(motion.w,16.)==5.){
          float top=smoothstep(.217,.3,h);
          transformed.x+=top*(style(16384.)?.017:-.012);
          transformed.y+=top*.031*fract(clothes.w*.33);
        }
        transformed.yz=nod*(transformed.yz-pivot.yz)+pivot.yz;
        transformed.xz=look*(transformed.xz-pivot.xz)+pivot.xz;
        transformed.y+=.008*sway;
      }
      if(filming){
        // Fans behind the first row record over their neighbours' heads.
        float high=style(8192.)?.896:.042;
        transformed+=motion.xyz*(high+.078*response*cheer+.041*sway);
        transformed.xz=track*transformed.xz;
      }else transformed+=motion.xyz*(response*cheer+.052*sway);
      if(region==12.){
        vec2 shoulder=vec2(1.391,.061);
        transformed.yz=startCue()*(transformed.yz-shoulder)+shoulder;
      }
      if(region==0. && style(512.)){
        // Keep the grip fixed to the inclined top rail even as the
        // spectator leans or sways. The taller footpath raises the feet.
        float hold=smoothstep(.266,.378,position.z);
        float scale=1./instanceMatrix[1].y;
        float sill=(style(2048.)?1.082:(style(32768.)?1.151:1.18))*scale-1.151;
        transformed.y+=(position.x*denim.w+sill)*hold;
        transformed.z+=.399*(scale-1.)*hold;
        body*=1.-hold;
      }
      if(style(1024.) && motion.y>.001){
        float raise=max(0.,position.y-1.5);
        float phase=2.*clothes.w+time+.85*sign(position.x);
        transformed.x+=raise*.254*sin(phase);
        transformed.z+=raise*.215*cos(time*.75+.65*sign(position.x));
      }
      if(region==8.)transformed.z+=max(0.,position.x-.32)*sin(4.2*time+5.*position.x)*.123;
      transformed.x+=body*(.016+.31*lift*response)*sway;
      transformed.z+=body*.023*sin(.69*time);
      transformed.y+=jump+body*.006*sin(time*.53);
    }
  `
  mat.onBeforeCompile=depth.onBeforeCompile=shader=>{
    shader.uniforms.riderPass=pass
    shader.uniforms.eyeLevel=eye
    shader.vertexShader=declarations+shader.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\n'+prepare)
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+orient)
      .replace('#include <color_vertex>','#include <color_vertex>\nvColor.rgb *= dye();')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+movement)
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #if defined(USE_MAP) && defined(USE_COLOR)
        if(vMapUv.x>.8 && vMapUv.y>.25){
          diffuseColor.rgb=mix(vColor.rgb,diffuseColor.rgb,diffuseColor.a);
          diffuseColor.a=1.;
        }else diffuseColor.rgb*=vColor.rgb;
      #endif
    `)
  }
  return {mat,depth}
}

// The buffer is updated only when a fan changes LOD or enters the view.
// A 16 metre bin avoids walking every instance in the district per frame.
function pool(scene,tiles,looks,pose,q,size){
  const g=model(tiles,pose,q)
  const mesh=new T.InstancedMesh(g,looks.mat,size)
  mesh.visible=false
  mesh.frustumCulled=false
  mesh.receiveShadow=true
  mesh.castShadow=q>0
  mesh.customDepthMaterial=looks.depth
  mesh.name='Fans '+pose+' L'+q
  scene.add(mesh)
  const buffers=[mesh.instanceMatrix]
  for(const id of ['clothes','complexion','denim']){
    const attr=new T.InstancedBufferAttribute(new Float32Array(size*4),4)
    buffers.push(attr)
    g.setAttribute(id,attr)
  }
  for(const a of buffers)a.setUsage(T.DynamicDrawUsage)
  const previous=[]
  let count=0,first=size,last=0
  return {
    add(fan){
      const i=count++
      if(previous[i]===fan)return
      previous[i]=fan
      first=Math.min(first,i)
      last=i+1
      for(let j=0;j<buffers.length;j++){
        const b=buffers[j]
        b.array.set(fan.data[j],i*b.itemSize)
      }
    },
    flush(){
      mesh.visible=count!==0
      mesh.count=count
      if(last>first){
        for(const b of buffers){
          b.clearUpdateRanges()
          b.addUpdateRange(first*b.itemSize,(last-first)*b.itemSize)
          b.needsUpdate=true
        }
        first=size
        last=0
      }
      count=0
    }
  }
}

function pick(list,r){return list[Math.floor(r()*list.length)]}
function swatch(rgb,extra){
  colour.setHex(rgb)
  return [colour.r,colour.g,colour.b,extra]
}
function fanData(spot,r,index){
  const {p,angle:a,pose}=spot
  const crew=pose==='starter'||pose==='camera'
  const marshal=pose==='marshal'||pose==='check',official=crew||marshal
  const rail=pose==='rail',sit=pose==='sit'
  const pony=!official&&r()<.31
  const size=crew?1.023:rail?.977+r()*.05:(.884+r()*.196)*(pony?.965:1)
  const h=size*(spot.row>1&&r()<.048?.825:1)
  const x=(.874+r()*.233)*(pony?.93:1)*h
  const y=p[1]-(sit?h*.858:0)
  // World bearings face down -Z, while the actors face their local +Z.
  const c=-Math.cos(a),s=Math.sin(a)
  const matrix=[c*x,0,-s*x,0, 0,h,0,0, s*h,0,c*h,0, p[0],y,p[2],1]
  let flags=0
  if(official||r()<.477)flags|=1
  if(crew||r()<.57)flags|=2
  if(!official&&r()<.576)flags|=4
  if(pony)flags|=8
  if(!official&&r()<.261)flags|=16
  if(!pony&&r()<.237)flags|=32
  if(!official&&r()<.32)flags|=64
  if(!official&&r()<.289)flags|=128
  if(official)flags|=256
  if(rail)flags|=512
  if(pose==='wave'||pose==='cheer')flags|=1024
  if(spot.high)flags|=2048
  if(pose==='camera'||pose==='phone')flags|=4096
  if(pose==='phone'&&spot.row>0)flags|=8192
  if(index&1)flags|=16384
  if(rail&&spot.field)flags|=32768
  const shirt=marshal?(r()<.55?0xc8fc16:0xff5312):crew?(pose==='starter'?0x1b3356:0xe9edee):pick(shirts,r)
  const jump=rail?(spot.slope||0)*x/h:['wave','cheer','flag','board'].includes(pose)?.073+.103*r():0
  const clothes=swatch(shirt,r()*24)
  const body=swatch(pick(skin,r),flags)
  const trousers=swatch(official?0x222533:pick(pants,r),jump)
  return {...spot,crew,data:[matrix,clothes,body,trousers]}
}

function assign(r,row){
  const u=r()
  if(u<.091&&row>0)return r()<.228?'board':'flag'
  if(u<.287)return 'phone'
  if(u<.476)return 'clap'
  if(u<(row===0?.574:.667))return 'wave'
  if(row===0&&u<.912)return 'rail'
  return 'cheer'
}

function occupiedStage(c,s,side,offset){
  const d=s-c.finish
  if(Math.abs(d)<1.44&&offset<2.61)return true
  if(side<0&&Math.abs(d-1.93)<.81&&offset<1.36)return true
  if(offset<.9&&(Math.abs(d-10.6)<.365||Math.abs(d-18.38)<.365))return true
  if(Math.abs(Math.abs(d)-3.665)<.8&&Math.abs(offset-1.68)<.925)return true
  if(side===1&&d>-14.3&&d<-4&&offset>1.03)return true
  if(side===-1&&Math.abs(d-8.42)<3.64&&offset>1.08)return true
  return false
}

function places(line,stands,crew){
  const c=COURSES[line],spots=crew.slice()
  const rand=random(0x93aa5f+line)
  const groups=both.flatMap(side=>edges(line,side).filter(e=>occupied(e.kind)).map(e=>({...e,side})))
  for(const side of both){
    const apron=lawn(line,side)
    if(apron)groups.push({...apron,side})
  }
  for(const part of groups){
    const {side}=part
    const field=part.kind==='lawn'
    const square=part.kind==='square'
    const rows=square?6:field?4:3
    for(let j=0;j<rows;j++){
      for(let s=part.s+.376+rand()*.27;s<part.end-.319;){
        const station=s
        const offset=.431+j*(square?.636:.61)+(rand()-.5)*.126
        const x=side*(width(line,s)*.5+offset+(field?1.10:0))
        const factor=clamp(1-x*bend(line,s),.48,1.5)
        s+=(.572+rand()*.168)/factor
        if(c.sections.some(g=>Math.abs(g.s-station)<.814&&j===0))continue
        if(c.dogs.some(([d,k])=>k===side&&Math.abs(d-station)<1.09&&j<=1))continue
        if(square&&occupiedStage(c,station,side,offset))continue
        // Leave room for the two leaning line poles and a service drop.
        if(field&&line===0){
          if(!j&&Math.abs(station-(side>0?1081:1105))<.617)continue
          if(side>0&&j>0&&Math.abs(station-1106.92)<.426)continue
        }
        const full=c.crowds.some(([start,stop])=>station>start-5&&station<stop+5)
        const density=square?(station<c.finish+14?.976:.671):field?[.962,.821,.712,.546][j]:
          full?[.949,.654,.273][j]:[.47,.167,.049][j]
        if(rand()>density)continue
        const marshal=j===0&&(station-part.s<1.12||rand()<.026)
        const pose=marshal?'marshal':assign(rand,j)
        const inset=pose==='rail'?.462:offset
        // Street spectators stand on a raised footpath. The spectators
        // on earth, steps or plaza tiles stand just below the road edge.
        const high=!field&&!square&&station>32&&!['dirt','stairs'].includes(surface(line,station))
        const p=field?lawnSpot(line,station,side,inset):border(line,station,side,inset,high?.069:-.029)
        let facing,slope=0
        if(pose==='rail'){
          // The pavement curves independently of the centreline as the
          // road narrows. Face the local barrier and follow its own grade.
          const where=field?lawnSpot:border
          const l=where(line,station-.24,side,.049),r=where(line,station+.24,side,.049)
          const dx=r[0]-l[0],dz=r[2]-l[2]
          facing=Math.atan2(dx,-dz)-side*Math.PI/2
          slope=-side*(r[1]-l[1])/Math.max(.12,Math.hypot(dx,dz))
        }else facing=angle(line,station)-side*(Math.PI/2+.132+rand()*.812)
        spots.push({p,s:station,row:j,angle:facing,pose,slope,high,field})
      }
    }
  }
  for(const {x,y,z,angle,s,pose} of stands)
    spots.push({p:[x,y,z],angle,s,pose:pose==='sit'?'sit':assign(rand,1),row:1})
  return spots
}

// Single vertical cutouts for the distant shadow maps. The detailed
// body and hand motion cast their own shadows in the moving near map.
function silhouettes(list,dir){
  const mag=Math.hypot(dir.x,dir.z)
  const ux=dir.z/mag,uz=-dir.x/mag
  const v=[],index=[]
  for(const fan of list){
    const a=fan.data[0],h=a[5],sit=fan.pose==='sit',rail=fan.pose==='rail'
    const w=Math.hypot(a[0],a[2])
    function pair(width,y,f=0){
      const x=a[12]+a[8]*f,z=a[14]+a[10]*f
      const Y=a[13]+h*y,k=width*w
      v.push(x-ux*k,Y,z-uz*k,x+ux*k,Y,z+uz*k)
    }
    let i=v.length/3
    pair(.122,sit?.4:.025,sit?.39:0)
    pair(.172,.839)
    pair(.254,1.361,rail?.195:0)
    pair(.108,1.524,rail?.261:0)
    pair(.104,1.763,rail?.282:0)
    for(let j=0;j<4;j++,i+=2)index.push(i,i+1,i+2,i+2,i+1,i+3)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setIndex(index)
  return g
}

export function spectators(scene,line,stands,crew,ink){
  const pass={value:new T.Vector4()}
  const eye={value:0}
  const look=animated(ink.map,pass,eye)
  const roll=random(1959574)
  const all=places(line,stands,crew).map((f,i)=>fanData(f,roll,i))
  const totals={},poses={},bins=[],pools=[]
  for(const f of all)totals[f.pose]=(totals[f.pose]||0)+1
  for(const [name,size] of Object.entries(totals)){
    const ids=name==='starter'||name==='camera'?[3]:[0,1,2]
    poses[name]=[]
    for(const q of ids){
      const ring=pool(scene,ink.tiles,look,name,q,size)
      poses[name][q]=ring
      pools.push(ring)
    }
  }
  for(const f of all){
    f.rings=poses[f.pose]
    const i=Math.max(0,Math.floor(f.s/16))
    ;(bins[i]??=[]).push(f)
  }
  function update(b,camera,quality){
    const rider=point(line,b.s,b.x)
    eye.value=(b.y??rider.y)+1.352
    const t=b.countdown>0?-b.countdown:(b.time||0)+(b.runout||0)
    pass.value.set(rider.x,rider.z,t,b.trick?1:clamp((b.airHeight||0)-.6))
    const {x,y,z}=camera.position
    camera.getWorldDirection(forward)
    const scale=quality==='low'?.59:quality==='balanced'?.79:1
    const near=nearCap*scale,mid=midCap*scale,far=farCap*scale
    const start=Math.max(0,Math.floor((b.s-far-54)/16))
    const stop=Math.min(bins.length,Math.ceil((b.s+far+54)/16))
    for(let k=start;k<stop;k++){
      const bin=bins[k]
      if(!bin)continue
      for(const f of bin){
        const dx=f.p[0]-x,dy=f.p[1]+1-y,dz=f.p[2]-z
        const d2=dx*dx+dy*dy+dz*dz
        if(d2>far*far)continue
        // Retain nearby faces behind the lens for their cast shadows.
        const along=dx*forward.x+dy*forward.y+dz*forward.z
        if(d2>36&&along<-2.45)continue
        const close=!f.row||f.pose==='sit'||d2<10
        const medium=mid*mid*(f.field?.546:f.row>=3?.498:1)
        const q=f.crew?3:d2<near*near&&close?2:d2<medium?1:0
        f.rings[q].add(f)
      }
    }
    for(const ring of pools)ring.flush()
  }
  update.shade=dir=>silhouettes(all,dir)
  return update
}
