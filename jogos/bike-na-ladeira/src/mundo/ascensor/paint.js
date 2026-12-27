import * as T from 'three'
import {random} from '../math.js'

export function paint(){
  const canvas=document.createElement('canvas')
  const size=1024
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d',{alpha:false}),tiles={}
  const rng=random(374675)
  function rect(col,x,y,w,h){
    ctx.fillStyle=col
    ctx.fillRect(x,y,w,h)
  }
  function text(word,x,y,size,max,c,face='Georgia, serif'){
    ctx.fillStyle=c
    ctx.textBaseline='middle'
    ctx.textAlign='center'
    ctx.font='bold '+size+'px '+face
    ctx.fillText(word,x,y,max)
  }
  function tile(key,x,y,w,h,draw){
    ctx.save()
    ctx.translate(x,y)
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip()
    draw(w,h)
    ctx.restore()
    const a=(x+1)/size,b=(x+w-1)/size,c=1-(y+1)/size,d=1-(y+h-1)/size
    tiles[key]=[a,d,b,d,b,c,a,c]
  }
  rect('#fff',0,0,size,size)
  const blue='#17354a',ivory='#fff0c7',gold='#f6af24',tinto='#a33221'
  tile('station',5,5,1012,137,(w,h)=>{
    rect(blue,0,0,w,h)
    for(const y of [5,12,h-18,h-11])rect(gold,10,y,w-20,3)
    text('ASCENSOR  REINA  VICTORIA',w*.5,h*.5,75,w-65,ivory)
    for(const x of [21,w-21])for(const y of [27,69,111]){
      ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fillStyle=gold;ctx.fill()
    }
  })
  tile('plaque',5,148,700,87,(w,h)=>{
    rect(tinto,0,0,w,h)
    for(const y of [4,h-8])rect(ivory,8,y,w-16,3)
    text('REINA   VICTORIA',w*.5,h*.54,73,w-41,ivory)
  })
  tile('ticket',715,148,301,87,(w,h)=>{
    rect(blue,0,0,w,h)
    text('BOLETERÍA',w*.5,h*.55,50,w-23,ivory,'Arial')
  })
  for(let i=0;i<2;i++)tile('number'+i,5+i*190,241,183,182,(w,h)=>{
    rect(i?tinto:blue,0,0,w,h)
    ctx.strokeStyle=gold
    for(const r of [81,75]){
      ctx.lineWidth=3
      ctx.beginPath();ctx.arc(91.5,91,r,0,Math.PI*2);ctx.stroke()
    }
    text(String(i+1),91.5,99,139,120,ivory)
  })
  tile('poster',385,241,203,295,(w,h)=>{
    rect('#fff7dc',0,0,w,h)
    rect(tinto,8,9,w-16,35)
    text('VALPARAÍSO',w*.5,28,24,w-31,ivory)
    text('ASCENSORES',w*.5,61,21,w-31,blue,'Arial')
    for(let j=0;j<10;j++){
      const x=31+12*j
      rect(blue,x,183-j*10,26,29)
      rect(gold,x,183-j*10,20,21)
      rect(tinto,x+1,184-j*10,12,5)
    }
    text('CERRO ALEGRE',w*.5,227,18,w-30,tinto)
    text('PASEO DIMALOW',w*.5,253,18,w-30,blue)
    for(let n=0;n<3;n++)rect(blue,18,271+n*6,w-36,2)
  })
  tile('glass',594,241,422,237,(w,h)=>{
    const g=ctx.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#b5d3e1')
    g.addColorStop(.38,'#557587')
    g.addColorStop(.95,'#132334')
    rect(g,0,0,w,h)
    for(let x=0;x<w;x+=40)rect('#212b3466',x,rng()*61+87,46,h)
    ctx.rotate(.35)
    for(let x=0;x<w+180;x+=90)rect('#b3dbec33',x,-233,12+rng()*26,520)
  })
  tile('timber',5,430,373,246,(w,h)=>{
    rect('#f4f1e6',0,0,w,h)
    for(let y=0;y<h;y+=24){
      rect('#fffffa',0,y,w,3)
      rect('#504237',0,y+22,w,2)
      rect('#47342a44',0,y+19,w,3)
      for(let n=0;n<43;n++)rect('#50372423',rng()*w,y+4+rng()*15,9+rng()*114,rng()*1.7)
    }
  })
  tile('sheet',594,484,422,329,(w,h)=>{
    rect('#eeeae3',0,0,w,h)
    for(let x=0;x<w;x+=12){
      rect('#ad9e94',x,0,3,h)
      rect('#fff',x+3,0,3,h)
      if(rng()<.61)rect('#73422c33',x,h-89*rng(),4,h)
    }
    for(let n=0;n<841;n++)rect('#83432c24',rng()*w,rng()*h,rng()*3,rng()*24)
  })
  tile('wall',5,681,578,337,(w,h)=>{
    rect('#615751',0,0,w,h)
    for(let j=0;j<8;j++){
      for(let x=-rng()*123;x<w;){
        const W=64+rng()*42,y=j*h/8
        rect(['#baaa94','#85796a','#b3a693','#9e9687','#8c857c'][Math.floor(rng()*5)],x,y,W-3,39)
        rect('#f4edcb70',x,y,W-3,3)
        for(let n=0;n<28;n++)rect('#614e3924',x+rng()*W,y+rng()*34,rng()*27,rng()*6)
        x+=W
      }
    }
  })
  tile('clock',385,542,130,130,()=>{
    rect(blue,0,0,130,130)
    ctx.translate(65,65)
    ctx.beginPath();ctx.arc(0,0,61,0,7);ctx.fillStyle=ivory;ctx.fill()
    for(let i=0;i<12;i++){
      ctx.rotate(Math.PI/6)
      rect(blue,-2,-56,4,12)
    }
    ctx.rotate(.17);rect(blue,-3,-44,6,52)
    ctx.rotate(-.61);rect(blue,-4,-31,8,42)
  })
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
  return {mat,tiles}
}
