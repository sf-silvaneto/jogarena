import * as T from 'three'
import {random} from '../math.js'
import {tradeSigns} from '../shops/signs.js'
import {luminousGlass} from './illuminate.js'
import {Glass} from '../city/rooms.js'

// A small shared atlas for the merchants' plate glass, sash windows,
// shop fascias, balcony rails and the office block seen above the square.
const shops=[
  ['LIBRERÍA',0x1f4351,0xffdf91],['PANADERÍA',0xae472b,0xffedb0],
  ['ÓPTICA',0x21465c,0xffffff],['Café',0x6f2534,0xffd683],
  ['FARMACIA',0x047d75,0xf8ffe8],['Fuente de Soda',0xc3422f,0xfff7bc],
  ['GALERÍA',0xf1d799,0x3a3035],['RELOJERÍA',0x262134,0xf9c661],
  ['ALMACÉN',0xc65726,0xfff1be],['Papelería',0x2b776f,0xf6e9c1],
  ['IMPRENTA',0x3b2822,0xffcc71],['HELADOS',0xe37f8b,0xfffdf1],
  ['MERCERÍA',0x883825,0xffe898],['BOTICA',0x254830,0xffe490],
  ['PASTELERÍA',0x742349,0xffdfbd],['Salón de Té',0xb54625,0xe7f3bc],
  ['Bazar',0x126565,0xffde85],['PESCADERÍA',0x264887,0xe1ffff],
  ['CARNICERÍA',0xbc3023,0xfff7de],['FERRETERÍA',0xfec73e,0x22262d],
  ['Tostaduría',0x68393e,0xfde584],['CALZADO',0xb25f27,0xfff2d8],
  ['SASTRERÍA',0x212d36,0xfad492],['EMPANADAS',0xffbc35,0x9a2213],
  ['PAN AMASADO',0xbd3b1f,0xffeab4],['Jugos',0x679433,0xfff4c7],
  ['Café Teatro',0x9a2740,0xffdc82],['FRUTERÍA',0x15836a,0xffdf53],
  ['BICICLETAS',0x1b5473,0xfff7d9],['SOPAIPILLAS',0xcc692c,0xfff9d6],
  ['MÚSICA',0x553279,0xffdb4a],['EL DESCANSO',0x904334,0xffe5b4]
]
const css=n=>'#'+n.toString(16).padStart(6,'0')
export const shopPaint=i=>shops[i][1]
let shared
export function panes(){
  if(shared)return shared
  const c=document.createElement('canvas')
  c.width=1536;c.height=1920
  const g=c.getContext('2d'),rng=random(375465),pick=t=>t[rng()*t.length|0]
  const art={}
  function frame(id,x,y,w,h,draw){
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();draw();g.restore()
    const l=(x+2)/c.width,r=(x+w-2)/c.width,t=1-(y+2)/c.height,b=1-(y+h-2)/c.height
    art[id]=[l,b,r,b,r,t,l,t]
  }
  function rect(color,...args){g.fillStyle=color;g.fillRect(...args)}
  function stroke(color,w,...points){
    g.beginPath();g.moveTo(...points[0])
    for(let i=1;i<points.length;i++)g.lineTo(...points[i])
    g.lineWidth=w;g.strokeStyle=color;g.stroke()
  }
  function circle(x,y,r,color){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill()
  }
  function fade(y,h,...tones){
    const color=g.createLinearGradient(0,y,0,y+h)
    tones.forEach((tone,i)=>color.addColorStop(i/(tones.length-1),tone))
    return color
  }
  function reflectedSky(w,h){
    rect(fade(0,h,'#80cef663','#a5d3ea26','#58464b20','#182d3d55'),0,0,w,h)
    let x=-5
    while(x<w){
      const y=h*(.18+rng()*.28),u=29+rng()*55
      rect(pick(['#d1885463','#bbb49955','#39455f77','#66897969']),x,y,u,h)
      for(let j=9;j<u-10;j+=17){
        rect('#30394b4a',x+j,y+11,10,26)
        rect('#24243a7a',x+j,y+55,10,26)
      }
      x+=u
    }
    for(let j=0;j<4;j++){
      const u=rng()*w*1.7
      stroke('#d9e9f31e',rng()*22,[u,0],[u-h*.42,h])
    }
    stroke('#262e42bf',2,[0,h*.56],[w,h*.39])
    stroke('#26263cce',1,[0,h*.52],[w,h*.39])
  }
  for(let i=0;i<8;i++)frame('w'+i,i*192,0,192,288,()=>{
    rect(pick(['#172334','#202c36','#1f1823','#122130']),0,0,192,288)
    if(i%3!==0)reflectedSky(192,288)
    if(i%2===0){
      for(let e of [-1,1]){
        g.save()
        g.translate(96,0);g.scale(e,1)
        let x=14+i*4
        g.fillStyle=fade(0,288,'#c4ae83','#ebd9bf','#98928a')
        g.beginPath();g.moveTo(x,0);g.quadraticCurveTo(x,130,78,173)
        g.lineTo(50,288);g.lineTo(96,288);g.lineTo(96,0);g.fill()
        for(let j=0;j<9;j++)stroke('#4a251c58',2+rng()*6,[x+(96-x)*rng(),0],[81+rng()*11,170],[57+rng()*35,288])
        g.restore()
      }
    }else if(i!==1){
      const h=[0,0,0,109,0,222,0,48][i]
      rect(i===5?'#baae9a':'#c4a27f',0,0,192,h)
      for(let y=0;y<h;y+=9){
        rect('#28192a98',0,y,192,3)
        rect('#f6f2e688',0,y+3,192,2)
      }
    }
    const trim=['#dbc9ad','#b8cac8','#e1c9a7','#544441','#472c25','#624637','#c4be9a','#c29077'][i]
    const cross=(x,y,w,h)=>{
      rect('#11131eb0',x-1,y-1,w+5,h+5)
      rect(trim,x,y,w,h)
      rect('#fff3ad65',x,y,w,1.5)
    }
    cross(92,0,8,288)
    for(let y of i<4?[68,174]:[78])cross(0,y,192,6)
    if(i<2)for(let x of [49,141])cross(x,0,4,68)
    rect(fade(0,81,'#080d19e0','#1f111800'),0,0,192,81)
    rect(fade(0,288,'#1a152122','#1b0b0400','#120e26bb'),0,0,192,288)
    g.strokeStyle='#241e24';g.lineWidth=17;g.strokeRect(0,0,192,288)
    g.strokeStyle=trim;g.lineWidth=5;g.strokeRect(11,11,170,266)
  })
  const covers=['#b9472b','#edd493','#5e7b59','#eea226','#d96640','#dbd1ad','#397090','#e99b7c']
  for(let i=0;i<6;i++)frame('shop'+i,i*256,288,256,288,()=>{
    rect('#121222',0,0,256,288)
    for(let j=0;j<3;j++){
      const y=143+j*38
      rect('#95613b',0,y,256,4)
      for(let x=10;x<250;x+=14){
        if(i===0){
          const h=12+rng()*20
          rect(pick(covers),x,y-h,12,h)
          rect('#ffe8b5',x+1,y-h+3,10,3)
        }else if(i===5){
          rect('#e2bb6c',x,y-25,10,25)
          rect('#ffe9b6',x+2,y-34,6,11)
          rect('#6eae8a',x,y-19,10,11)
        }else if(i!==2&&i!==3){
          circle(x,y-8,9,pick(covers))
          circle(x-3,y-11,4,'#fbe9bb94')
        }
      }
    }
    for(let x of [59,191]){
      rect('#ba7847',x,0,2,64)
      circle(x,66,8,'#fff7b9')
      circle(x,66,14,'#ffe77942')
      circle(x,66,21,'#f8a65022')
    }
    reflectedSky(256,288)
    rect(fade(0,288,'#10141de3','#27202335','#1f16221c','#110d18ba'),0,0,256,288)
    const trim=i===3?'#fff9db':i===2?'#6a4035':'#c29154'
    const rail=(x,y,w,h)=>{
      rect('#160f12',x-2,y-2,w+5,h+5)
      rect(trim,x,y,w,h)
      rect('#482b19c6',x,y+h-4,w,4)
    }
    rail(0,0,10,288);rail(246,0,10,288)
    rail(0,44,256,7)
    rail(123,0,10,288)
    for(let x of [45,82,169,206])rail(x,0,4,45)
    if(i%2)for(let y of [104,167])rail(0,y,256,4)
    rail(0,226,256,11)
    for(let x of [9,134]){
      rect(i===3?'#6c8f95':'#503026',x,235,112,53)
      rect('#231d23',x+6,239,100,41)
      rect(i===3?'#a3b1ae':'#6f4b3c',x+8,242,96,36)
    }
    if(i===2||i===3)for(let x of [115,140])rail(x,135,4,47)
    if(i===4){
      const p=143
      rect('#f4edd7',p,83,83,59);rect('#cb5032',p+4,87,75,49)
      g.fillStyle='#f0f2f2';g.font='bold 26px sans-serif';g.textAlign='center';g.fillText('OFERTA',p+41,121,72)
    }
  })
  for(let i=0;i<shops.length;i++)frame('name'+i,i%4*384,(i<16?576:896)+(i>>2)*64,384,64,()=>{
    const [label,base,letter]=shops[i],cream=css(letter)
    rect(css(base),0,0,384,64)
    rect(fade(0,64,'#251124b0','#bb612314','#110d1b00','#1e12239c'),0,0,384,64)
    g.strokeStyle=cream;g.lineWidth=1.6;g.strokeRect(7,6,370,52)
    const italic=label!==label.toUpperCase()
    for(let x of [22,362]){
      stroke(cream,2,[x,21],[x+5,32],[x,43],[x-5,32],[x,21])
      circle(x,32,2.5,cream)
      if(italic){
        const side=x<192?1:-1
        for(let y of [24,30,36,42])stroke(cream,1,[x+10*side,y],[x+side*(32-Math.abs(y-32)),y])
      }
    }
    g.font=italic?'italic bold 49px Georgia,serif':i%3?'900 44px Arial,sans-serif':'bold 43px Georgia,serif'
    g.textAlign='center'
    g.shadowColor='#110905aa';g.shadowOffsetX=1;g.shadowOffsetY=3
    g.fillStyle=cream;g.fillText(label,192,italic?46:49,italic?233:302)
    for(let j=0;j<128;j++)rect('#a38a6226',rng()*384,rng()*64,1+rng()*3,1+rng()*5)
  })
  frame('rail',0,832,256,192,()=>{
    const black='#191f29'
    for(let x=5;x<=253;x+=41)rect(black,x-3,0,6,192)
    for(let y of [1,23,146,175])rect(black,0,y,256,8)
    for(let j=0;j<6;j++){
      const x=25+j*41
      stroke(black,5,[x-19,80],[x,30],[x+20,80],[x,143],[x-19,80])
      g.beginPath();g.ellipse(x,85,8,17,0,0,2*Math.PI)
      g.strokeStyle=black;g.lineWidth=5;g.stroke()
      for(let y of [14,165])circle(x,y,6,black)
    }
  })
  frame('baluster',256,832,256,192,()=>{
    for(let i=0;i<6;i++){
      const x=23+42*i
      for(let y=12;y<176;y++){
        const r=y<27||y>164?17:y<38||y>152?12:9+Math.sin((y-31)*.053)*4
        rect('#f9f3e8',x-r,y,r*2,1)
        rect('#b1a599',x+r*.25,y,r*.75,1)
      }
    }
    rect('#fffbed',0,0,256,17)
    rect('#b6aca1',0,16,256,4)
    rect('#faefdb',0,173,256,19)
  })
  frame('office',512,832,256,192,()=>{
    rect('#16303d',0,0,256,192)
    for(let i=0;i<6;i++){
      const y=rng()*100,x=i*42
      rect(pick(['#7195aa','#afb3a4','#314656','#343641']),x,0,42,192)
      rect('#d7dfdf83',x,0,42,y)
      rect('#d6d1cd',x,0,4,192)
      rect('#362334',x+3,0,3,192)
    }
    rect('#484047',0,126,256,6)
    rect(fade(0,192,'#1b1224be','#33495912','#0c172492'),0,0,256,192)
  })
  frame('fan',768,832,256,192,()=>{
    circle(128,186,126,'#e7dabe')
    circle(128,186,111,'#614d47')
    circle(128,186,103,'#b2c7c9')
    circle(128,186,97,'#29363f')
    for(let i=0;i<=10;i++){
      const a=Math.PI*i*.1
      stroke('#eee4ce',4,[128,186],[128+99*Math.cos(a),186-99*Math.sin(a)])
    }
    circle(128,186,27,'#e7dabe');circle(128,186,22,'#3e4544')
    rect('#dad2b8',0,177,256,15)
  })
  frame('clock',1024,832,256,192,()=>{
    g.translate(128,96)
    for(let [r,col] of [[92,'#543e34'],[86,'#ce9b46'],[79,'#23212a'],[74,'#f9efce']])circle(0,0,r,col)
    for(let i=0;i<60;i++){
      const hour=i%5===0
      rect('#191c25',hour?-3:-1,52+(hour?0:12),hour?6:2,hour?17:5)
      g.rotate(Math.PI/30)
    }
    stroke('#191c25',8,[0,0],[-37,-14])
    stroke('#191c25',5,[7,8],[-36,-42])
    circle(0,0,8,'#a46822')
  })
  frame('awning',1280,832,256,192,()=>{
    for(let i=0;i<8;i++){
      const col=i%2===0?'#ffefd1':'#b33a2c',x=i*32
      rect(col,x,0,32,171)
      circle(x+16,170,16,col)
    }
    rect(fade(0,165,'#1410268f','#eea32100','#aaa4a510'),0,0,256,170)
  })
  const names=[
    ['CALLE','R. CUMMING'],['PLAZA','ANÍBAL PINTO'],
    ['CALLE','ALMTE. MONTT'],['CALLE','CONDELL']
  ]
  names.forEach(([road,name],i)=>frame('road'+i,i*312,1024,312,128,()=>{
    rect('#112038',0,0,312,128)
    rect(fade(0,128,'#234c77','#113e67','#0c2140'),6,6,300,116)
    g.strokeStyle='#faefdd';g.lineWidth=3;g.strokeRect(8,8,296,112)
    g.fillStyle='#fff9de';g.textAlign='center'
    g.font='bold 24px sans-serif';g.fillText(road,156,37)
    g.font='900 51px sans-serif';g.fillText(name,156,85,266)
    for(let x of [24,288]){
      circle(x,27,5,'#bdc6c3')
      circle(x,100,5,'#bdc6c3')
    }
    for(let j=0;j<3;j++)stroke(['#faf3da','#d15c37','#ffd557'][j],3,[89,94+4*j],[223,94+4*j])
  }))
  frame('slats',1248,1024,144,128,()=>{
    rect('#433b32',0,0,144,128)
    for(let y=0;y<128;y+=8){
      rect('#a7a69e',0,y,144,3)
      rect('#786e65',0,y+3,144,3)
    }
    for(let j=0;j<138;j++)rect('#412a1d52',rng()*144,rng()*128,2,1+rng()*13)
    for(let x of [3,126]){
      rect('#46352d',x,0,15,128);rect('#aca899',x,0,13,128)
    }
  })
  frame('flowers',1392,1024,144,128,()=>{
    for(let i=0;i<125;i++){
      const x=6+rng()*132,y=77+rng()*32-Math.sin(x*Math.PI/144)*rng()*56
      circle(x,y,rng()*7+5,pick(['#1d3621','#416128','#3c5427','#678024']))
      if(rng()<.23){
        circle(x+1,y-4,6,pick(['#ed872b','#ca273b','#e52e75','#e5bc4a']))
        circle(x,y-5,2,'#ffcf67')
      }
    }
    rect('#59261c',8,96,128,32);rect('#c76536',10,100,124,24)
    rect('#822f20',10,100,124,10);rect('#ed9f6b',8,96,128,5)
  })
  tradeSigns({g,rect,stroke,circle,frame,fade,rng,pick})
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=2
  const material=new T.MeshLambertMaterial({vertexColors:true,map,alphaTest:.35,side:T.DoubleSide})
  luminousGlass(material,c)
  material.addEventListener('dispose',()=>{shared=undefined})
  return shared={material,art,Glass}
}
