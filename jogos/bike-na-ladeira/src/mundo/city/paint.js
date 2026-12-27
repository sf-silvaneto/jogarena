import {random,mix} from '../math.js'
import {relief} from './relief.js'
export const N=512
function weather(rng,amount,fine){
  const map=new Float32Array(N*N)
  for(let size=4;size<=128;size*=2){
    const values=new Float32Array(size*size)
    for(let i=0;i<values.length;i++)values[i]=rng()-.5
    const k=size/N
    const amp=amount*(1.14-.064*Math.log2(size))
    for(let j=0;j<N;j++){
      const z=j*k,row=(z|0)*size,next=(row+size)&(size*size-1),v=z-(z|0)
      for(let i=0;i<N;i++){
        const x=i*k,l=x|0,r=(l+1)&(size-1),u=x-l
        map[j*N+i]+=amp*mix(mix(values[row+l],values[row+r],u),mix(values[next+l],values[next+r],u),v)
      }
    }
  }
  for(let j=0;j<map.length;j++)map[j]+=fine*(rng()+rng()+rng()-1.5)
  return map
}
function paint(c,kind,index,texture){
  const rng=random(index*7277+132581),pick=a=>a[rng()*a.length|0]
  const stroke=(color,x,y,u,v,w=1)=>{
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  const rect=(color,...box)=>{c.fillStyle=color;c.fillRect(...box)}
  function fleck(color,x,y,rx,ry=rx,angle=0){
    c.fillStyle=color;c.beginPath()
    c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fill()
  }
  // Winding shrinkage cracks follow a continuous fracture with branches.
  function crack(x,y,angle,n,w){
    for(let t=0;t<n;t++){
      const a=angle+(rng()-.5)*1.37,L=1+rng()*8
      const u=x+L*Math.cos(a),v=y+L*Math.sin(a)
      stroke('#f7eccf62',x+1,y+1,u+1,v+1,w*.79)
      stroke('#2a211ab1',x,y,u,v,w*(.75+rng()*.65))
      if(w>1&&rng()<.1)crack(x,y,a+1.17,5+rng()*9,w*.42)
      x=u;y=v;angle+=(rng()-.5)*.38
    }
  }
  let rough=12,grain=13
  rect('#ffffff',0,0,N,N)
  if(kind==='asphalt'||kind==='concrete'||kind==='dirt'||kind==='render'){
    const dark=kind==='asphalt',mud=kind==='dirt',vertical=kind==='render'
    rough=mud?20:12;grain=dark?26:mud?13:10
    rect(dark?'#666461':mud?'#b37d52':vertical?'#eee9e2':'#b1a99d',0,0,N,N)
    if(!mud&&!vertical)for(let i=0;i<4;i++)crack(125+rng()*240,125+rng()*240,rng()*6,7+rng()*23,.4+rng())
    if(dark)for(let i=0;i<13;i++){
      let x=rng()*N,y=rng()*N
      const r=rng()*15+2
      for(let k=0;k<r;k++)fleck('#41383010',x+rng()*r,y+rng()*r,r*rng()*1.3,r*.8)
    }
    if(vertical){
      for(let i=0;i<115;i++){
        const x=rng()*N,y=rng()*N
        rect('#86684914',x,y,2+rng()*12,8+rng()*121)
      }
      for(let i=0;i<5;i++)crack(143+rng()*214,167+rng()*195,rng()*6,21,.73)
    }
    for(let j=0;j<(dark?5250:2010);j++){
      const x=rng()*N,y=rng()*N,r=.23+(mud?2.25:1.15)*rng()**2
      if(mud&&r>1.45)fleck('#542e174d',x+.95,y+1.6,r*.99,r*.73)
      fleck(pick(['#20181443','#fffad351','#fff3df67','#230d0848']),x,y,r,r*.79,rng()*2)
    }
  }else if(kind==='wood'||kind==='boards'){
    const siding=kind==='boards',n=siding?13:10,h=N/n
    rough=7;grain=8
    for(let j=0;j<n;j++){
      const y=j*h
      rect(siding?pick(['#e8e8e8','#f1f0ef','#f5efde']):pick(['#c49360','#cba274','#cfa473','#bd915e','#b98b5d','#d7b585']),0,y,N,h+1)
      for(let i=0;i<55;i++){
        const x=rng()*N-50,v=y+rng()*h,w=16+rng()*192
        stroke(rng()<.58?'#412d2121':'#ffffdd36',x,v,x+w,v+rng()-.5,.35+rng()*.86)
      }
      if(!siding&&rng()<.5){
        const x=15+rng()*(N-30),v=y+7+rng()*(h-15)
        for(let i=4;i>=1;i--)fleck('#6c392524',x,v,i*4,i*.92)
        fleck('#44241e79',x,v,5.7,1.7)
      }
      rect('#211813aa',0,y,N,siding?2.75:2.2)
      rect('#ffffe469',0,y+2.1,N,1.31)
      for(let i=0;i<6;i++){
        const x=(i+.37)*N/6
        for(let k of [7,h-7]){
          fleck('#37281a81',x,y+k,1.84)
          fleck('#aaaa92',x-.22,y+k-.45,1.17)
          fleck('#44433c',x,y+k,.58)
        }
      }
    }
  }else if(kind==='roof'||kind==='sheet'){
    // Narrow flutes roll across each sheet, deeper seams at sheet edges.
    rough=10;grain=11
    const flutes=kind==='roof'?22:24
    for(let i=0;i<N;i++){
      const a=i/N*flutes*Math.PI*2
      const v=Math.round(217+16*Math.sin(a)+4*Math.sin(a*2))
      rect('rgb('+v+','+v+','+v+')',i,0,1,N)
    }
    for(let i=0;i<3;i++){
      const x=i*N/3
      rect('#251a1698',x,0,3.72,N);rect('#ffffffa6',x+3.8,0,2,N)
      rect('#69352515',x+3,0,3+rng()*11,N)
      // Thin, overlapping sheets get replaced separately. Exposed zinc
      // shows through in chips along a seam, where the paint lifts first.
      if(i===1)rect('#2824281d',x+3,0,N/3-3,N)
      const side=kind==='roof'?1:-1
      for(let n=0;n<83;n++){
        const y=rng()*N,l=3+rng()*32,w=.52+rng()**3*7
        const u=x+rng()*3+1
        fleck('#64311a30',u,y,w,l*.54,(rng()-.5)*.093)
        for(let j=0;j<14;j++){
          const a=u+(rng()-.38)*w,b=y+l*(rng()-.5)
          fleck(pick(['#592a15b3','#bd6735a5','#fff5d749','#92a9b0ba']),a,b,.26+rng()*1.3,.37+rng()*1.83)
        }
      }
      for(let j=0;j<3;j++){
        const y=(j+.34)*N/3
        for(let k=0;k<3;k++){
          const u=x+N/9*k+12
          // Oxide forms around the fastener and washes down in streaks.
          const worn=rng()<.4
          if(worn){
            fleck('#78302051',u,y,5,7)
            fleck('#78302021',u,y+side*16,4,23)
            for(let j=0;j<20;j++){
              const xx=u+(rng()+rng()-1)*5.4
              rect('#70361620',xx,y,.5+rng(),side*(2+rng()**3*93))
            }
            for(let j=0;j<58;j++){
              fleck(pick(['#64311561','#5e240e6e','#b5572394']),u+(rng()+rng()-1)*6,y-2+side*rng()**3*26,.37+.73*rng(),.41+rng()**2*2.5)
            }
          }
          rect('#89472c44',u,y,1.4,side*rng()*31)
          fleck('#351611b8',u,y+1,2.94)
          fleck('#b1a698',u-1,y-1,1.95)
        }
      }
    }
    // A horizontal lap catches both chalk dust and water. Let it flake
    // unevenly across several flutes, with the wet side almost black.
    const edge=kind==='roof'?337:13
    rect('#36170187',0,edge,N,2.6)
    rect('#fff6cb9c',0,edge+2.6,N,1.3)
    for(let i=0;i<620;i++){
      const x=rng()*N,y=edge+(rng()+rng()-1)*(3.2+4*Math.cos(x*.041))
      fleck(pick(['#6b391884','#707c85b9','#f4f2ec8f']),x,y,.39+rng()**2*2,.39+rng()**2*2.7)
    }
    for(let i=0;i<310;i++){
      const x=rng()*N,y=rng()*N
      rect('#74372524',x,y,rng()*3,rng()*63)
    }
  }else if(kind!=='plain'){
    const irregular=kind==='stone',brick=kind==='brick',sett=kind==='cobble',tile=kind==='tile'
    const columns=irregular?6:brick?10:sett?11:tile?7:7,rows=irregular?9:brick?14:sett?15:tile?7:12
    const w=N/columns,h=N/rows
    rect(irregular?'#59524a':sett?'#534e49':brick?'#968271':'#989186',0,0,N,N)
    rough=irregular?25:13;grain=14
    for(let j=0;j<rows;j++)for(let i=-1;i<columns;i++){
      const x=(i+(tile?0:j%2*.5))*w,y=j*h
      if(x+w<=0)continue
      const col=irregular?pick(['#95897a','#b09e89','#7c7468','#827765','#93807a']):brick?
        pick(['#b85436','#be694f','#994536','#b15c3f','#c37654']):sett?
        pick(['#9d9990','#979389','#8a8681','#807c75','#aaa19b','#9b9493']):tile?
        pick(['#afa794','#bbb3a6','#a5998a','#c5bcac']):pick(['#9c9487','#968e84','#a69e91','#a2998e'])
      const rounded=irregular?8:sett?4:1
      const bevel=irregular?4:sett?2:1.32
      const pad=irregular?3:sett?2:1.28
      function block(off,paint){
        c.beginPath();c.roundRect(x+pad,y+pad+off,w-2*pad,h-2*pad,rounded)
        c.fillStyle=paint;c.fill()
      }
      block(bevel,'#3930289a');block(-bevel*.72,'#f9f0dc9f');block(0,col)
      for(let k=0;k<7;k++){
        const u=x+pad+2+rng()*(w-2*pad-4),v=y+pad+2+rng()*(h-2*pad-4)
        fleck(rng()<.58?'#39291236':'#fff6db41',u,v,.61+rng()*1.43,.45+rng()*.81)
      }
    }
  }
  const pixels=c.getImageData(0,0,N,N).data
  // Apply the rolled relief and mortar joints before adding the finest
  // grain. Otherwise grazing light makes one-pixel specks sparkle.
  if(index){
    relief(pixels,N,kind)
    const light=weather(rng,rough,grain)
    for(let i=0;i<light.length;i++){
      pixels[i*4]+=light[i];pixels[i*4+1]+=light[i];pixels[i*4+2]+=light[i]
    }
  }
  texture.set(pixels,index*N*N*4)
}

export function raster(c,layers){
  c.width=c.height=N
  const g=c.getContext('2d',{willReadFrequently:true,alpha:false})
  const pixels=new Uint8Array(N*N*4*layers.length)
  layers.forEach((k,i)=>paint(g,k,i,pixels))
  return pixels
}
