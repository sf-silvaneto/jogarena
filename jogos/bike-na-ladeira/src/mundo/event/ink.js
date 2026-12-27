import * as T from 'three'
import {random} from '../math.js'
import {portraits} from './portrait.js'

// One sheet of printed vinyl for the gantries, screens, flags, jerseys and
// hundreds of fences. Each tile has its own 5-pixel trim for the mipmaps.
const scarlet='#ff4c30',yellow='#fddd49',cream='#fff9ea',blue='#0b1c35',mint='#25e1c2'
export function makeInk(course){
  const width=2560,height=2048
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height
  const ctx=canvas.getContext('2d')
  const rand=random(312941)
  const blank=[.999,.001,.999,.001]
  const tiles={blank}
  const rect=(x,y,w,h,c)=>{
    ctx.fillStyle=c
    ctx.fillRect(x,y,w,h)
  }
  rect(0,0,width,height,'#ffffff')
  function poly(c,...xy){
    ctx.fillStyle=c
    ctx.beginPath()
    ctx.moveTo(xy[0],xy[1])
    for(let i=2;i<xy.length;i+=2)ctx.lineTo(xy[i],xy[i+1])
    ctx.closePath()
    ctx.fill()
  }
  function disk(x,y,r,c){
    ctx.fillStyle=c
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fill()
  }
  function paint(x,y,draw,rot=0,w=1,h=w){
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(rot)
    ctx.scale(w,h)
    draw()
    ctx.restore()
  }
  // Width is explicit, keeping the typography fitted across system fonts.
  function type(word,x,y,w,h,c,lean=0,font='900 100px Arial Black, sans-serif'){
    ctx.save()
    ctx.fillStyle=c
    ctx.font=font
    ctx.textAlign='center'
    ctx.textBaseline='alphabetic'
    ctx.translate(x,y)
    ctx.transform(1,0,-lean,1,0,0)
    ctx.scale(w/ctx.measureText(word).width,h/73)
    ctx.fillText(word,0,36.5)
    ctx.restore()
  }
  function tile(id,x,y,w,h,bg,draw){
    rect(x,y,w,h,bg)
    ctx.save()
    ctx.translate(x,y)
    ctx.beginPath()
    ctx.rect(0,0,w,h)
    ctx.clip()
    draw()
    ctx.restore()
    tiles[id]=[(x+5)/width,1-(y+h-5)/height,(x+w-5)/width,1-(y+5)/height]
  }
  const border=(x,y,w,h,c,t=2)=>{
    rect(x,y,w,t,c)
    rect(x,y+h-t,w,t,c)
    rect(x,y,t,h,c)
    rect(x+w-t,y,t,h,c)
  }
  function punched(x,y){
    disk(x,y,3.2,'#dee0dd')
    disk(x,y,1.9,'#3a3b42')
  }
  function tic(x,y,w,h,c,count=3){
    for(let j=0;j<count;j++,x+=w*1.7)poly(c,x,y+h,x+w,y+h,x+w+h*.5,y,x+h*.5,y)
  }
  function mark(x,y,sz,first=yellow,last=cream){
    paint(x,y,()=>{
      ctx.transform(1,0,-.12,1,0,0)
      ctx.strokeStyle=last
      ctx.lineWidth=5
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4
        ctx.beginPath()
        ctx.moveTo(9*Math.cos(a),9*Math.sin(a))
        ctx.lineTo(38*Math.cos(a),38*Math.sin(a))
        ctx.stroke()
      }
      for(const [r,w,c] of [[42,13.3,first],[9,8,last]]){
        ctx.strokeStyle=c
        ctx.lineWidth=w
        ctx.beginPath()
        ctx.arc(0,0,r,0,Math.PI*2)
        ctx.stroke()
      }
    },0,sz*.01)
  }
  function event(x,y,scale,fg=cream){
    paint(x,y,()=>{
      mark(-174,0,96,fg===blue?scarlet:yellow,fg)
      type('JOGARENA',50,0,315,54,fg,.145)
    },0,scale)
  }
  function hill(x,y,c){
    paint(x,y,()=>{
      for(let j=0;j<4;j++){
        const y=j*10
        poly(c,-12,y+25,-12,y+20,55,y-21,85,y-13,152,y-35,202,y-8,278,y-45,324,y-22,330,y-17,278,y-40,202,y-3,152,y-30,85,y-8,55,y-16)
      }
    })
  }
  function ends(a,b,c){
    for(const i of [-1,1])paint(i<0?0:512,0,()=>{
      poly(a,-6,-9,28,-9,100,170,-6,170)
      poly(b,-6,-9,3,-9,57,170,-6,170)
      poly(c,-6,38,32,170,-6,170)
      for(let j=0;j<20;j++){
        const x=rand()*45+39,y=rand()*160,n=rand()*14+6
        poly(j%2?a:b,x,y,x+3,y,x+2+n*.33,y+n)
      }
    },0,-i,1)
  }
  function banner(id,bg,draw){
    tile(id,(b%4)*512,(b>>2)*160,512,160,bg,()=>{
      draw()
      for(const y of [12,148])for(const x of [13,256,499])punched(x,y)
    })
    b++
  }
  let b=0
  banner('event',blue,()=>{
    hill(282,143,'#192c49')
    event(256,80,1)
    tic(-8,123,12,32,scarlet)
    tic(455,4,12,32,mint)
  })
  banner('day',cream,()=>{
    ends(yellow,scarlet,blue)
    event(260,80,.81,blue)
  })
  banner('port',mint,()=>{
    mark(36,128,196,'#33f1cd','#14b3a8')
    hill(215,153,'#19c6ac')
    type('VALPARAÍSO',272,76,373,54,blue,.13)
    type('C H I L E',272,125,128,16,blue)
  })
  banner('course',scarlet,()=>{
    tic(4,9,16,41,cream)
    tic(420,110,16,41,yellow)
    type('DESCENSO',256,63,340,56,cream,.13)
    type('U R B A N O',256,112,229,26,blue,.13)
  })
  banner('rider',cream,()=>{
    ends('#164ed7',mint,'#d6fa53')
    poly('#164ed7',100,102,132,48,123,92,166,92,154,111,94,111)
    poly(mint,143,48,176,48,149,84,134,84)
    type('LÍTUMA',291,82,209,44,blue,.24)
  })
  banner('gear',yellow,()=>{
    poly(blue,-12,-12,130,-12,56,180,-12,180)
    tic(6,61,12,38,yellow,3)
    type('NUDO',237,81,183,57,blue,.15)
    type('33',384,81,94,57,scarlet,.15)
    rect(455,39,3,80,blue)
  })
  banner('fruit',cream,()=>{
    const c='#2d7646'
    ends('#ed3751','#fdbf1c',c)
    disk(139,85,34,'#ed3751')
    disk(144,82,17,'#fe9533')
    poly(c,137,48,147,29,176,29,159,50)
    type('Albrío',287,84,190,44,c,.04,'bold italic 100px Georgia,serif')
  })
  banner('tyre',blue,()=>{
    for(let i=0;i<3;i++)poly(i===0?scarlet:cream,56+14*i,52+11*i,69+14*i,52+11*i,94+14*i,106+11*i,81+14*i,106+11*i)
    type('BRAVESCA',289,84,286,44,cream,.22)
    for(let i=0;i<6;i++)rect(262+i*28,117,20,5,scarlet)
  })
  banner('valpo',yellow,()=>{
    type('¡VAMOS VALPO!',256,84,418,52,blue,.11)
    hill(14,163,scarlet)
  })
  banner('crew',blue,()=>{
    mark(79,80,104)
    type('JOGARENA',307,63,272,48,cream,.14)
    type('O R G A N I Z A C I Ó N',302,113,268,17,yellow)
  })
  banner('partida',scarlet,()=>{
    type('PARTIDA',256,80,375,74,cream,.14)
    tic(13,118,12,37,blue)
    tic(431,5,12,37,yellow)
  })
  banner('meta',blue,()=>{
    for(const x of [8,392])for(let i=0;i<4;i++)for(let j=0;j<5;j++)if((i+j)%2===0)rect(x+i*28,10+j*28,28,28,cream)
    type('META',256,80,232,76,yellow,.12)
  })
  const names=course.sections.slice(1)
  names.forEach(({name},i)=>{
    const id=String(i+1).padStart(2,'0')
    tile('gate'+i,i%2*1024,480+Math.floor(i*.5)*132,1024,132,blue,()=>{
      poly(scarlet,-10,-5,194,-5,129,145,-10,145)
      type(id,81,66,100,70,cream,.14)
      mark(923,65,104)
      tic(975,0,8,132,mint,2)
      type(name.toUpperCase(),511,69,Math.min(613,name.length*59),59,cream,.10)
      rect(215,118,647,5,yellow)
    })
  })
  tile('wide',0,1140,1024,288,blue,()=>{
    hill(0,273,'#1c3049')
    mark(153,142,220)
    type('JOGARENA',621,123,660,115,cream,.14)
    type('VALPARAÍSO    /    CHILE',605,220,518,31,yellow,.06)
    tic(7,210,17,75,scarlet)
    tic(915,2,17,75,mint)
  })
  tile('crewBoard',1024,1140,1024,288,blue,()=>{
    rect(0,0,1024,44,yellow)
    rect(0,44,1024,11,scarlet)
    event(524,130,1.16)
    for(const [i,name] of ['LÍTUMA','NUDO 33','Albrío','BRAVESCA'].entries()){
      type(name,146+i*245,236,182,30,cream,.1)
      if(i<3)rect(257+i*245,207,2,55,'#57647c')
    }
  })
  tile('badge',0,1428,480,480,yellow,()=>{
    mark(239,202,345,scarlet,blue)
    type('JOGARENA',240,412,346,51,blue,.12)
  })
  tile('flag',480,1428,720,480,'#fdfbf5',()=>{
    rect(0,0,241,240,'#15429c')
    rect(0,240,720,240,'#dd1532')
    const star=[]
    for(let i=0;i<10;i++){
      const r=i%2?32:75
      star.push(123+Math.sin(i*Math.PI/5)*r,122-Math.cos(i*Math.PI/5)*r)
    }
    poly('#ffffff',...star)
  })
  tile('sail',1200,1428,816,194,scarlet,()=>{
    event(412,104,1.27)
    tic(12,0,18,194,yellow)
    tic(656,0,18,194,blue)
  })
  tile('feather',1200,1622,816,194,blue,()=>{
    type('VALPARAÍSO',408,106,470,89,cream,.13)
    tic(12,0,18,194,mint)
    tic(656,0,18,194,scarlet)
  })
  tile('board',1200,1816,660,214,cream,()=>{
    type('¡DALE!',335,107,505,122,blue,.12)
    border(11,11,638,192,scarlet,11)
  })
  tile('crest',1860,1816,154,154,blue,()=>mark(77,77,130))
  tile('checks',1860,1970,144,76,cream,()=>{
    for(let i=0;i<10;i++)for(let j=0;j<5;j++)if((i+j)%2===0)rect(3+14*i,3+14*j,14,14,blue)
  })
  tile('timing',0,1908,1200,132,scarlet,()=>{
    type('JOGARENA',587,67,507,79,cream,.14)
    for(let j=0;j<3;j++)for(const x of [75,905])poly(yellow,x+54*j,26,x+54*j+31,26,x+54*j+65,66,x+54*j+31,106,x+54*j,106,x+54*j+34,66)
  })
  portraits(ctx)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  map.name='Printed race graphics'
  return {map,tiles}
}

