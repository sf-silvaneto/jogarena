import * as T from 'three'
import {Batch} from '../mesh.js'
import {random} from '../math.js'

// Reflections, the slatted cell windows and the exhibition programme
// occupy one sheet. The curved archivolts are built out in geometry.
export function prints(collect){
  const c=document.createElement('canvas')
  c.width=1536;c.height=1024
  const g=c.getContext('2d'),rng=random(81531)
  const pick=a=>a[rng()*a.length|0],sheet={}
  function plate(key,x,y,w,h,draw){
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
    draw()
    g.restore()
    const a=(x+2)/c.width,b=(x+w-2)/c.width,t=1-(y+2)/c.height,s=1-(y+h-2)/c.height
    sheet[key]=[a,s,b,s,b,t,a,t]
  }
  function rect(color,...a){g.fillStyle=color;g.fillRect(...a)}
  function disc(color,x,y,r){
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=color;g.fill()
  }
  function poly(color,...vertices){
    g.beginPath()
    for(const p of vertices)g.lineTo(...p)
    g.fillStyle=color;g.fill()
  }
  function text(color,label,x,y,size,w){
    g.fillStyle=color;g.font='900 '+size+'px Arial,sans-serif'
    g.textAlign='left';g.fillText(label,x,y,w)
  }
  function shade(...colors){
    const a=g.createLinearGradient(0,0,0,512)
    colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c))
    return a
  }
  plate('panorama',0,0,1024,512,()=>{
    rect(shade('#314d61','#79abc4','#abc5be','#545654','#161d22'),0,0,1024,512)
    let x=-14
    while(x<1024){
      const w=84+rng()*74,y=125+rng()*139
      const wall=pick(['#627579','#4e5151','#666964','#927367','#476c80'])
      rect(wall,x,y,w,500);rect('#cab28d',x,y,w,7)
      rect('#212c35',x,y+8,w,5)
      for(let j=0;j<3;j++)for(let u=11;u<w-25;u+=37){
        const a=x+u,b=y+27+j*74
        rect('#827e72',a-3,b-3,26,42)
        rect('#172532',a,b,20,36)
        rect('#738895',a,b,20,7+rng()*7)
        if(rng()<.6)rect('#c0a986',a+10,b,3,36)
      }
      x+=w
    }
    for(let i=0;i<4;i++){
      const x=200+i*220
      for(let j=0;j<66;j++)disc(pick(['#46594c','#5e674b','#33413e']),x+rng()*86-40,246+rng()*96,rng()*22)
    }
    for(let x of [163,828])rect('#161b23',x,63,13,466)
    for(let i=0;i<13;i++){
      const y=82+i*6
      g.beginPath();g.moveTo(-30,y+50);g.lineTo(167,y)
      g.quadraticCurveTo(527,y+123+i*7,836,y+21)
      g.lineTo(1050,y+57)
      g.strokeStyle='#1c2934';g.lineWidth=1+rng()*3;g.stroke()
    }
    rect(shade('#24416665','#21426174','#1b395590','#0f1f2eda'),0,0,1024,512)
    for(let i=0;i<72;i++){
      const x=rng()*1200,w=rng()*54
      poly(i%3?'#e1ffff05':'#07163615',[x,0],[x+w,0],[x+w-252,512],[x-252,512])
    }
    for(let x=0;x<1024;x+=64){
      rect(rng()>.5?'#c1dbda10':'#081b332f',x,0,64,512)
      rect('#092030',x,0,4,512);rect('#abcad6',x+4,0,2,512)
    }
    for(let y=128;y<512;y+=128){
      rect('#173548',0,y,1024,4);rect('#a7b9be',0,y+5,1024,1)
    }
  })
  // Printed, geometric festival posters. No external fonts or artwork.
  const dark='#192939',ivory='#fae9c1',red='#f0462e',sun='#ffc247',blue='#1f7ea3'
  plate('dance',1024,0,256,512,()=>{
    rect(red,0,0,256,512)
    disc(sun,120,264,129)
    for(let i=0;i<6;i++){
      const x=53+i*29,y=181+i*i*4
      poly(i===5?dark:i%2?blue:ivory,[x-24,y-20],[x+6,y-44],[x+19,y+17],[x-28,402],[x-48,394],[x-11,y+37])
      disc(i===5?dark:ivory,x-17,y-49,16)
    }
    text(dark,'DANZA',14,65,66,224)
    text(dark,'EN EL PUERTO',17,103,28,219)
    text(ivory,'ESCENA',13,459,61,225)
    text(ivory,'PARQUE  CULTURAL',16,490,21,221)
  })
  plate('sound',1280,0,256,512,()=>{
    rect(dark,0,0,256,512)
    for(let i=0;i<18;i++){
      const x=12+i*13.7,y=220-Math.cos(i*.46)*65-Math.sin(i*1.32)*18
      rect(i%3===1?red:i%3===2?ivory:sun,x,171,8,y)
      disc(blue,x+4,y+172,6)
    }
    text(ivory,'SON',12,84,93,226)
    text(sun,'DEL CERRO',13,141,47,227)
    text(ivory,'MÚSICA',16,492,44,212)
  })
  for(let i=0;i<4;i++)plate('cell'+i,i*256,512,256,256,()=>{
    rect(['#182028','#27353b','#1d2e39','#344143'][i],0,0,256,256)
    for(let x=9;x<248;x+=34){
      if(i===3||rng()<.36)rect(pick(['#916947','#394c5d','#a99171','#28343d']),x,20,34,228)
      rect('#617b8156',x,11,34,87)
      rect('#151a24',x,0,9,256)
      rect('#b7bab05a',x+9,0,3,256)
    }
    for(let y of [6,91,172,242]){
      rect('#181820',0,y,256,10)
      rect('#99856a',0,y,256,2)
    }
    if(i===2)for(let y=40;y<244;y+=9)rect('#605950',0,y,256,5)
    rect(shade('#111823bb','#21101b10','#260f168f'),0,0,256,256)
    g.strokeStyle='#382e2a';g.lineWidth=18;g.strokeRect(0,0,256,256)
  })
  plate('sports',1024,512,256,256,()=>{
    rect(sun,0,0,256,256)
    for(let i=9;i>=0;i--)disc([red,blue,ivory,dark][i%4],206-i*6,226-i*6,i*17)
    text(dark,'TALLERES',10,74,62,235)
    text(dark,'ABIERTOS',13,116,37,220)
  })
  plate('graphic',1280,512,256,256,()=>{
    rect(ivory,0,0,256,256)
    for(let i=0;i<12;i++){
      const x=i*24
      poly(i%3===0?dark:red,[x,11],[x+17,11],[x-40,104],[x+17,152],[x,152],[x-59,104])
    }
    text(dark,'GRABADO',13,221,65,224)
  })
  const signs=[
    ['PARQUE CULTURAL',ivory,dark],['VALPARAÍSO',dark,ivory],
    ['EX CÁRCEL',sun,dark],['TEATRO',red,ivory],
    ['GALERÍA',blue,ivory],['PLAZA BISMARCK','#20496e',ivory]
  ]
  for(let i=0;i<6;i++)plate('sign'+i,(i%3)*512,768+(i>2?128:0),512,128,()=>{
    const [label,paper,ink]=signs[i]
    rect(paper,0,0,512,128)
    if(i===5){
      g.lineWidth=4;g.strokeStyle=ink;g.strokeRect(12,12,488,104)
      text(ink,label,29,94,72,456)
    }else{
      for(let j=0;j<4;j++)rect([blue,ink,sun,red][j],14+j*12,22,11,85)
      text(ink,label,80,96,81,411)
    }
  })
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=3
  const material=new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide})
  const print=collect(material,'Cultural park',128,254,Batch,false)
  return {sheet,print}
}
