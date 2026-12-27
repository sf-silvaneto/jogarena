import * as T from 'three'
import {Batch} from '../mesh.js'
import {random} from '../math.js'

const size=1536
const white=[.99,.01,.99,.01,.99,.01,.99,.01]
export class MotorBatch extends Batch{
  constructor(){super();this.coats=[]}
  quad(a,b,c,d,color,uv=white,coat=0){
    super.quad(a,b,c,d,color,uv)
    this.coats.push(coat,coat,coat)
    if(d)this.coats.push(coat)
  }
  geometry(){
    const g=super.geometry()
    g.setAttribute('coat',new T.Uint8BufferAttribute(this.coats,1))
    return g
  }
}

// Black steel, lacquer, laminated glass and brightwork share one bin.
// Reflection strength is per face, independent of the decal atlas.
function material(map){
  const mat=new T.MeshPhongMaterial({map,side:T.DoubleSide,vertexColors:true,specular:0x797d89,shininess:62})
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float coat; varying float layer;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nlayer=coat;')
    shader.fragmentShader='varying float layer;\n'+shader.fragmentShader
      .replace('#include <specularmap_fragment>',`
        float specularStrength=layer>2.5?.63:layer>1.5?.55:layer>.5?.21:.026;`)
      .replace('#include <envmap_fragment>',`
        if(layer>.5){
          vec3 eye=normalize(vViewPosition);
          float rim=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
          vec3 dir=reflect(-eye,normal)*mat3(viewMatrix);
          float horizon=smoothstep(-.13,.21,dir.y);
          vec3 sky=mix(vec3(.071,.061,.064),vec3(.126,.263,.391),horizon);
          float strength=layer>2.5?.16+rim*.42:layer>1.5?.24+rim*.68:.021+rim*.18;
          outgoingLight=mix(outgoingLight,sky,strength);
        }`)
  }
  return mat
}

export function lacquer(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d',{alpha:false})
  const rand=random(15937)
  const rect=(c,...p)=>{ctx.fillStyle=c;ctx.fillRect(...p)}
  rect('#fff',0,0,size,size)
  function disc(c,x,y,r){
    ctx.fillStyle=c
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }
  function label(txt,x,y,h,col,max){
    ctx.font='900 '+h+'px Arial'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.fillStyle=col
    ctx.fillText(txt,x,y,max)
  }
  function wash(colors,w,h,x=0,y=0){
    const g=ctx.createLinearGradient(x,y,w,h)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  const decals={}
  function tile(key,x,y,w,h,draw){
    ctx.save()
    ctx.translate(x,y)
    ctx.beginPath()
    ctx.rect(0,0,w,h)
    ctx.clip()
    draw(w,h)
    ctx.restore()
    const a=(x+1)/size,b=(x+w-1)/size,c=1-(y+1)/size,d=1-(y+h-1)/size
    decals[key]=[a,d,b,d,b,c,a,c]
  }
  for(let n=0;n<3;n++)tile('rim'+n,n*268+8,8,256,256,()=>{
    rect('#1f2021',0,0,256,256)
    ctx.translate(128,128)
    const gradient=wash(['#fffdf9','#8a8780','#696e75','#ced1d3'],87,109,-66,-109)
    disc(gradient,0,0,126)
    disc('#3c4142',0,0,113)
    disc(gradient,0,0,106)
    const count=[10,6,8][n]
    for(let i=0;i<count;i++){
      ctx.rotate(Math.PI*2/count)
      ctx.fillStyle='#232528'
      ctx.beginPath()
      ctx.roundRect(n===0?-11:-20,49,n===0?22:40,46,n===0?11:16)
      ctx.fill()
      disc('#101117',0,36,8)
      disc('#bab9b2',0,36,5)
    }
    disc('#525459',0,0,31)
    disc(gradient,0,0,28)
    disc('#5f6061',0,0,12)
  })
  tile('glass',816,8,512,256,(w,h)=>{
    rect(wash(['#90aabc','#395368','#142531','#253642'],0,h),0,0,w,h)
    for(let x=-40;x<w;x+=40){
      const y=38+rand()*93
      rect('#0f1c2944',x,y,41,h)
      rect('#9ab0bc28',x+8,y+9,12,22)
    }
    for(const x of [128,384]){
      ctx.fillStyle='#0b171ca3'
      ctx.beginPath()
      ctx.roundRect(x-48,104,96,75,16)
      ctx.roundRect(x-84,187,168,150,25)
      ctx.fill()
    }
    ctx.rotate(-.41)
    for(const x of [48,203,322,377])rect('#cbd6cd17',x,0,9+rand()*57,620)
  })
  tile('headlamp',8,278,268,96,(w,h)=>{
    rect(wash(['#6b7581','#eceeea','#a9a7a7'],0,h),0,0,w,h)
    for(const x of [52,141]){
      disc('#777978',x,49,41)
      disc('#e3e1d8',x,49,37)
      disc('#49555a',x,49,26)
      disc('#cacfc9',x-3,45,21)
      disc('#fff9d2',x-7,33,11)
    }
    rect('#efa12f',207,0,62,h)
    for(let x=0;x<w;x+=6)rect('#11202e26',x,0,2,h)
    rect('#fffaf57d',0,3,w,7)
  })
  tile('tail',288,278,268,96,(w,h)=>{
    rect(wash(['#82060a','#ff351d','#eb3422','#ad1113'],0,h),0,0,w,h)
    rect('#ffc264',128,0,140,31)
    rect('#fff7e9',0,0,84,36)
    for(let x=0;x<w;x+=6)rect('#30081233',x,0,2,h)
    rect('#fb8b6d',0,47,w,5)
    rect('#971416',0,53,w,7)
  })
  tile('grille',570,278,372,96,(w,h)=>{
    rect('#17191d',0,0,w,h)
    for(let y=4;y<h;y+=14){
      rect('#42484c',0,y,w,6)
      rect('#90969b',0,y,w,1)
    }
    for(let x=0;x<w;x+=31)rect('#00000066',x,0,3,h)
  })
  tile('roof',954,278,560,255,(w,h)=>{
    rect('#143552',0,0,w,h)
    rect('#da4221',0,0,200,h)
    label('C8',99,127,177,'#fff9dd',175)
    label('CERRO',384,85,82,'#fff8de',316)
    label('CÁRCEL',384,175,79,'#fff8de',316)
  })
  for(let n=0;n<12;n++)tile('plate'+n,8+n%4*235,392+Math.floor(n/4)*82,223,70,(w,h)=>{
    rect('#1e2428',0,0,w,h)
    rect('#f2f0df',3,3,w-6,h-6)
    label('CV · '+String(n*37+84),w*.5,29,50,'#222834',186)
    label('VALPO',w*.5,58,14,'#384453',70)
    disc('#312e2a',10,35,4)
    disc('#312e2a',w-10,35,4)
  })
  tile('route',8,647,998,130,(w,h)=>{
    rect('#191e20',0,0,w,h)
    label('C8',97,65,128,'#ffc42b',149)
    label('ANÍBAL PINTO',571,63,102,'#ffd882',740)
    for(let x=0;x<w;x+=6)rect('#00000040',x,0,2,h)
    for(let y=0;y<h;y+=6)rect('#00000040',0,y,w,2)
  })
  tile('side',8,790,998,160,(w,h)=>{
    rect('#f7efd5',0,0,w,h)
    rect('#c93d29',0,0,185,h)
    label('C8',92,80,148,'#fffdef',163)
    label('CERRO CÁRCEL',585,53,92,'#1b3752',751)
    label('CUMMING  •  PLAZA BISMARCK  •  PLAN',585,127,37,'#205481',771)
  })
  tile('fan',1024,550,252,252,(w,h)=>{
    rect('#bdbeb5',0,0,w,h)
    ctx.translate(126,126)
    disc('#626464',0,0,121)
    disc('#19282d',0,0,114)
    for(let n=0;n<6;n++){
      ctx.rotate(Math.PI/3)
      ctx.fillStyle='#465358'
      ctx.beginPath()
      ctx.ellipse(24,52,22,54,-.42,0,Math.PI*2)
      ctx.fill()
    }
    ctx.strokeStyle='#979d9c'
    ctx.lineWidth=2
    for(let n=24;n<114;n+=13){
      ctx.beginPath()
      ctx.arc(0,0,n,0,Math.PI*2)
      ctx.stroke()
    }
    disc('#92999d',0,0,20)
    rect('#abb0ab',-2,-116,4,232)
    rect('#abb0ab',-116,-2,232,4)
  })
  // A hand-painted destination board over the depot's roller shutters.
  tile('depot',8,1250,1480,254,(w,h)=>{
    rect('#edd1a1',0,0,w,h)
    rect('#19455c',6,6,w-12,h-12)
    rect('#cf4125',11,11,252,h-22)
    label('C8',134,139,194,'#ffedca',222)
    label('TALLERES  DEL  CERRO',871,107,136,'#fef4d6',1104)
    label('•     VALPARAÍSO      /      1 9 6 4     •',878,200,55,'#f6bf41',830)
    for(let i=0;i<7300;i++)rect(i%2?'#f1c28d38':'#2b1c1c48',rand()*w,rand()*h,rand()*3,rand()*9)
  })
  tile('stop',1290,550,224,378,(w,h)=>{
    rect('#172938',0,0,w,h)
    rect('#f6f3e8',6,6,w-12,h-12)
    rect('#205481',12,12,w-24,134)
    label('C8',112,79,130,'#fff',176)
    label('PARADERO',112,184,37,'#122731',193)
    rect('#c13b21',19,211,186,5)
    label('PLAN',112,249,51,'#24334a',177)
    label('CERRO',112,296,35,'#24334a',171)
    label('CÁRCEL',112,337,34,'#24334a',171)
  })
  for(let n=0;n<2;n++)tile('work'+n,8+750*n,968,735,268,(w,h)=>{
    const base=n?'#01677a':'#a32b24',ink=n?'#e4eb5c':'#ffcd84'
    rect(base,0,0,w,h)
    for(let x=-100;x<w;x+=93){
      ctx.beginPath()
      ctx.moveTo(x-10,h)
      ctx.lineTo(x+66,h-32)
      ctx.lineTo(x+90,h)
      ctx.fillStyle=ink
      ctx.fill()
    }
    label(n?'FLETE SUR':'PAN DEL CERRO',w*.5,110,102,'#fff7e8',680)
    label(n?'REPARTOS • MUDANZAS':'HORNO Y AMASANDERÍA',w*.5,188,47,ink,630)
  })
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return {decals,mat:material(map)}
}
