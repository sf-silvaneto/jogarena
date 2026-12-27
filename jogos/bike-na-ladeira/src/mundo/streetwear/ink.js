import * as T from 'three'
import {printShop,pageWidth} from './afiches.js'
import {Batch} from '../mesh.js'
import {random} from '../math.js'

// All the road transfers live on one sheet. North in a cell is downhill.
// Four taller cells keep some resolution along the grooves and rubber marks.
const cells={iron:0,iron2:1,patch:2,oil:3,dust:3,stop:4,speed:5,cross:6,parking:7,
  paint:8,rubber:9,joint:10,grit:11}
export function uv(name,u=0,v=0,x=1,y=1){
  const i=cells[name],l=(i%4)*256+6+(name==='dust'?128:0),t=(i>>2)*256+6
  const h=i<8?244:500,w=i===3?116:name==='joint'?60:244
  const a=(l+w*u)/pageWidth,b=1-(t+h*(1-v))/1024,c=(l+w*x)/pageWidth,d=1-(t+h*(1-y))/1024
  return [a,b,c,b,c,d,a,d]
}

// The hairline joint needs very little horizontal space. Eight enamel
// street names fit beside it on the same sheet with a mipmap gutter.
export function plate(i){
  const u=590/pageWidth,v=1-(567+64*i)/1024,x=762/pageWidth,y=v+46/1024
  return [u,v,x,v,x,y,u,y]
}
function sheet(names){
  const page=document.createElement('canvas')
  page.width=pageWidth;page.height=1024
  const c=page.getContext('2d',{willReadFrequently:true})
  const rand=random(269851),tau=Math.PI*2
  const each=(n,draw)=>{for(let i=0;i<n;i++)draw(i)}
  function box(col,...args){c.fillStyle=col;c.fillRect(...args)}
  function oval(col,x,y,rx,ry=rx,a=0){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fill()
  }
  function line(col,w,...pts){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    c.stroke()
  }
  function polygon(col,n,r){
    c.beginPath()
    each(n,i=>{
      const a=(i+.5)*tau/n
      c.lineTo(r*Math.cos(a),r*Math.sin(a))
    })
    c.closePath();c.fillStyle=col;c.fill()
  }
  function tile(name,draw){
    const i=cells[name],h=i<8?256:512
    c.save()
    c.translate(i%4*256,(i>>2)*256)
    c.beginPath();c.rect(3,3,250,h-6);c.clip()
    draw()
    c.restore()
  }

  // Cast anti-slip ribs with a dark recess on one side and a worn lip
  // on the other. The centre stamp is a little anchor over the bay.
  function cast(second){
    c.translate(128,128)
    const base=c.createLinearGradient(-66,-94,80,90)
    base.addColorStop(0,second?'#77634b':'#675f55')
    base.addColorStop(.43,second?'#624535':'#554c41')
    base.addColorStop(1,second?'#453b34':'#49443f')
    oval('#17181c',0,0,121)
    oval(base,0,0,116)
    for(const r of [109,55]){
      oval('#24201b',0,1,r+2);oval('#ad9780',0,-1,r);oval(base,0,0,r-3)
    }
    c.save()
    each(36,i=>{
      c.rotate(tau/36)
      const bar=(lo,hi)=>{
        line('#31241e',10,2,lo,2,hi)
        line('#ab9478',7,0,lo,0,hi)
        line('#726457',6,1,lo,1,hi)
      }
      if(second){
        bar(62,78);bar(85,101)
      }else if(i%2===0)bar(62,102)
      if(i%9===0){oval('#a99375',0,99,7);oval('#211d1c',0,98,5)}
    })
    c.restore()
    if(second){
      oval('#28211d',0,0,39)
      oval('#947458',0,-1,35)
      oval('#594336',0,0,30)
      c.fillStyle='#b19478';c.font='900 32px sans-serif';c.textAlign='center';c.fillText('AP',0,11)
    }else{
      c.lineCap='round'
      for(const [dy,col] of [[2,'#211c1b'],[-1,'#b2a290'],[0,'#968773']]){
        c.save();c.translate(dy,dy)
        oval(col,0,-33,7)
        line(col,5,0,-31,0,15)
        line(col,5,-15,-17,15,-17)
        line(col,5,-27,-2,-19,9,0,16,19,9,27,-2)
        line(col,4,-27,25,-18,22,-9,26,0,22,9,26,18,22,27,25)
        c.restore()
      }
      oval('#292625',0,-33,3)
    }
    each(470,()=>{
      const a=tau*rand(),r=112*Math.sqrt(rand())
      oval(rand()<.77?'#4022172e':'#d97c332f',r*Math.sin(a),r*Math.cos(a),rand()*3.8)
    })
  }
  tile('iron',()=>cast(false));tile('iron2',()=>cast(true))
  tile('patch',()=>{
    c.translate(128,128)
    each(60,()=>{
      const x=rand()*138-69,y=rand()*138-69
      oval('#5045373d',x,y,12+rand()*31,8+rand()*32)
    })
    each(700,()=>{
      const x=rand()*199-100,y=rand()*199-100
      oval(rand()<.5?'#24151242':'#c2a38836',x,y,rand()*2.9)
    })
  })
  tile('oil',()=>{
    c.translate(3,0);c.scale(.478,1)
    each(220,()=>{
      const r=98*rand(),a=tau*rand()
      oval('#39272029',128+r*Math.sin(a),128+r*Math.cos(a),1+rand()**3*10)
    })
  })
  tile('dust',()=>{
    const dust=random(8158)
    c.translate(192,128)
    each(480,()=>{
      const a=dust()*tau,r=dust()**.65
      oval('#fffef80a',39*r*Math.cos(a),92*r*Math.sin(a),dust()*12,dust()*22,dust())
    })
    each(1300,()=>{
      const a=dust()*tau,r=dust()**.6
      oval(dust()<.31?'#64483955':'#ddd0be5a',52*r*Math.cos(a),114*r*Math.sin(a),dust()*1.75,dust()*1.23)
    })
  })

  const red='#b01e12',dark='#1c2427',chalk='#eee8d9'
  function round(){
    c.translate(128,128)
    oval(chalk,0,0,122);oval(red,0,0,116);oval(chalk,0,0,91)
    c.textAlign='center';c.fillStyle=dark
  }
  tile('stop',()=>{
    c.translate(128,128);polygon(chalk,8,131);polygon(red,8,115)
    c.textAlign='center';c.fillStyle='#fff4e5';c.font='900 76px sans-serif'
    c.fillText('PARE',0,27,197)
  })
  tile('speed',()=>{
    round();c.font='900 115px sans-serif';c.fillText('30',0,40,150)
  })
  tile('parking',()=>{
    round();c.font='900 140px sans-serif';c.fillText('E',0,51)
    line(red,21,-72,72,72,-72)
  })
  tile('cross',()=>{
    c.translate(128,128);c.rotate(Math.PI/4)
    const amber='#f3b626'
    polygon(amber,4,86*Math.SQRT2);polygon(dark,4,80*Math.SQRT2);polygon(amber,4,75*Math.SQRT2)
    c.rotate(-Math.PI/4)
    oval(dark,-9,-50,12)
    line(dark,19,-5,-33,5,4)
    line(dark,12,3,1,20,32,34,40)
    line(dark,13,6,0,-17,15,-28,44)
    line(dark,9,-3,-29,-25,-9,-46,-3)
    line(dark,9,-3,-32,23,-23,28,-2)
    for(let i=-2;i<=2;i++)box(dark,i*20-7,50,14,8)
  })

  tile('paint',()=>{
    box('#fffbedbc',11,8,234,496)
    // Scoured edges, chips, fractures and the strip polished by traffic.
    c.globalCompositeOperation='destination-out'
    for(const side of [13,243])each(245,()=>oval('#0007',side,rand()*512,rand()*17,rand()*6))
    each(1500,()=>{
      const r=1+rand()**5*9
      oval(rand()<.5?'#0005':'#000c',rand()*256,rand()*512,r,r*.32,rand()*.4)
    })
    each(18,()=>{
      const x=rand()*256,y=rand()*512
      each(34,()=>{
        const dx=(rand()+rand()-1)*49,dy=(rand()+rand()-1)*24
        oval('#000c',x+dx,y+dy,2+rand()*14,rand()*5,rand()*.72)
      })
    })
    each(13,()=>{
      let x=rand()<.5?5:251,y=rand()*512,dir=x<40?1:-1
      each(5+rand()*21,()=>{
        const u=x+dir*rand()*16,v=y+rand()*11-5.5
        line('#000a',1+rand()*3,x,y,u,v)
        x=u;y=v
      })
    })
    const fade=c.createLinearGradient(0,0,256,0)
    for(const [s,a] of [[0,'#0001'],[.35,'#0007'],[.62,'#0002'],[1,'#0003']])fade.addColorStop(s,a)
    box(fade,0,0,256,512)
  })
  tile('rubber',()=>{
    const fade=c.createLinearGradient(0,4,0,508)
    for(const [s,a] of [[0,'#fff0'],[.15,'#fff8'],[.48,'#fffc'],[.83,'#fff9'],[1,'#fff0']])fade.addColorStop(s,a)
    each(85,()=>{
      c.globalAlpha=rand()*.32
      const x=128+(rand()+rand()-1)*105
      box(fade,x,0,rand()*8,512)
    })
    c.globalAlpha=1
    c.globalCompositeOperation='destination-out'
    each(150,()=>oval('#0004',128+rand()*200-100,rand()*512,5+rand()*52,rand()*1.6))
  })
  tile('joint',()=>{
    c.scale(.278,1)
    const fade=c.createLinearGradient(0,0,256,0)
    for(const [s,a] of [[0,'#403a2500'],[.27,'#35261916'],[.47,'#38291c58'],[.54,'#9e8b6842'],[1,'#513f2500']])fade.addColorStop(s,a)
    box(fade,0,0,256,512)
    box('#2019106e',121,0,13,512);box('#ffedca48',136,0,8,512)
    each(112,()=>oval('#211d1244',121+rand()*24,rand()*512,rand()*23,rand()*3))
    const ends=c.createLinearGradient(0,0,0,512)
    for(const [s,a] of [[0,'#000'],[.043,'#0000'],[.92,'#0000'],[1,'#000']])ends.addColorStop(s,a)
    c.globalCompositeOperation='destination-out'
    box(ends,0,0,256,512)
  })
  names.forEach((name,i)=>{
    c.save()
    c.translate(590,521+64*i)
    box('#12355b',-3,-3,178,52)
    box('#e4e4d3',2,2,168,42)
    box('#163b5c',4,4,164,38)
    c.textAlign='center';c.fillStyle='#fff8e3';c.font='bold 26px sans-serif'
    c.fillText(name,86,32,144)
    for(const x of [8,164]){
      oval('#0e182a',x,24,2.7)
      oval('#bdbdb5',x,23,2)
    }
    c.restore()
  })
  tile('grit',()=>{
    const fade=c.createLinearGradient(0,0,256,0)
    for(const [s,a] of [[0,'#483320c6'],[.32,'#75543867'],[.56,'#75523622'],[1,'#66451f00']])fade.addColorStop(s,a)
    box(fade,0,0,256,512)
    each(3000,()=>{
      const x=12+rand()**3*220,y=rand()*512,r=.4+rand()**3*4.7
      oval('#3a25196b',x,y+1,r,r*.83)
      oval(rand()<.8?'#b4956e91':'#ddd3bb95',x-1,y-.4,r,r*.63,rand()*2)
    })
  })
  printShop(c)
  const pixels=c.getImageData(0,0,page.width,page.height),a=pixels.data
  for(let i=0;i<a.length;i+=4)if(a[i+3]){
    const n=(rand()+rand()-1)*(i<1048576?36:24)
    a[i]+=n;a[i+1]+=n;a[i+2]+=n
  }
  c.putImageData(pixels,0,0)
  const texture=new T.CanvasTexture(page)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

// Draw after opaque pavement, before the guide and ghosts. Custom blending
// keeps the marks in the same sun and baked shadow pass as the road.
class Transfers extends Batch {
  mesh(...args){
    const m=super.mesh(...args)
    if(m)m.renderOrder=1
    return m
  }
}
export function ink(collect,names){
  const material=new T.MeshLambertMaterial({
    map:sheet(names),vertexColors:true,side:T.DoubleSide,blending:T.CustomBlending,
    blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-.25,polygonOffsetUnits:-1
  })
  return collect(material,'Road transfers',82,168,Transfers,false)
}
