// Letterpress, stencils and marker on small sections of exposed masonry.
// The right strip of the road atlas has four independent transfers.
import {mix,random,clamp} from '../math.js'

export const pageWidth=1536
export function printShop(c){
  const r=random(271824)
  const box=(colour,...args)=>{c.fillStyle=colour;c.fillRect(...args)}
  function text(copy,size,x,y,width,family='sans-serif'){
    c.textAlign='center'
    c.font='900 '+size+'px '+family
    c.fillText(copy,x,y,width)
  }
  function stroke(colour,size,path){
    c.strokeStyle=colour;c.lineWidth=size;c.stroke(path)
  }
  function oval(x,y,w,h){
    c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
  }
  function mark(i){
    const ink=i?'#731623':'#141522'
    const pen=new Path2D(i?
      'M162 47 C67 15 11 89 100 99 C271 132 15 215 52 155 M174 54 Q90 257 240 73 L208 151 M258 180 L295 37 C470 31 333 127 279 111 L413 171 L349 123 M283 95 L443 14 M62 214 L366 178 L196 216':
      'M107 118 C23 249 -7 38 101 59 C259 97 50 221 64 133 L147 17 M168 159 L245 32 L169 149 L277 114 M241 160 Q289 71 382 51 L322 157 L379 139 M217 132 L393 89 M53 199 Q285 161 437 174 L337 193')
    c.lineCap='round';c.lineJoin='round'
    stroke(ink+'18',24,pen)
    stroke(ink+'43',15,pen)
    stroke(ink+'cd',9.4,pen)
    c.fillStyle=ink+'a6'
    for(let k=0;k<520;k++){
      const x=10+r()*455,y=5+r()*213
      if(c.isPointInStroke(pen,1024+x,256*i+y)){
        const dy=r()**2*51
        box(ink+'82',x,y,.73+r()*.87,dy)
        oval(x,y+dy,1,1.9)
      }
    }
    text(i?'SUR':'26',22,431,143,54)
    for(let k=0;k<3;k++)oval(423+16*k,111-k*8,4,6)
  }
  function poster(i){
    const paper=['#f1b342','#f3d6bb','#edf0d7','#1d2d59'][i]
    const ink=['#113857','#772128','#243e2f','#f2c957'][i]
    c.save()
    c.beginPath();c.moveTo(-60,-85);c.lineTo(60,-85)
    for(let j=60;j>=-60;j-=4)c.lineTo(j,85-(i===2?27:7)*r()**2)
    c.closePath();c.clip()
    box(paper,-60,-85,120,170)
    c.fillStyle=ink
    text(['CUECA','TEATRO','FERIA','CINE'][i],31,0,-47,105)
    text(['del puerto','EN EL CERRO','DE VINILOS','BAJO EL SOL'][i],13,0,-34,98,'serif')
    if(i===0||i===2){
      oval(-5,5,36,36)
      c.fillStyle=paper;oval(-5,5,12,12)
      c.fillStyle=ink;oval(-5,5,4,4)
      box(ink,22,-26,19,7);box(ink,39,-26,3,42)
      box(ink,34,11,8,8)
    }else{
      c.save();c.scale(.71,.74);c.translate(0,4)
      oval(0,0,65,39);c.fillStyle=paper;oval(0,0,49,23)
      c.fillStyle=ink;oval(0,0,19,19)
      c.fillStyle=paper;oval(-6,-6,4,4)
      c.restore()
    }
    c.fillStyle=ink
    text(['SÁBADO','DOMINGO','LUNES','VIERNES'][i],17,0,58,98)
    text('ENTRADA LIBRE',9,0,68,105)
    for(let k=0;k<8;k++)box(r()>.5?'#fffff31a':'#301a100b',-60+120*r(),-85,1+r()*6,170)
    c.restore()
  }
  for(let i=0;i<4;i++){
    c.save()
    c.translate(1024,i*256)
    c.beginPath();c.rect(7,7,498,242);c.clip()
    if(i<2){mark(i);c.globalCompositeOperation='destination-out'}
    else{
      for(let j=0;j<6;j++){
        c.save()
        c.translate(84+(j%4)*112+(j<4?0:85),112+r()*28)
        c.rotate((r()-.5)*.4)
        poster((j+i+(j>2?1:0))%4)
        c.restore()
      }
      c.globalCompositeOperation='destination-out'
    }
    for(let n=0;n<1300;n++){
      const x=r()*500,y=r()*239
      box('#e6debc62',x,y,.59+2*r(),.68+3*r())
    }
    c.restore()
  }
}

function decal(i,u,v){
  const a=(1030+500*u)/pageWidth,b=(1030+500*v)/pageWidth
  const y=1-(256*i+7)/1024,z=y-242/1024
  return [a,z,b,z,b,y,a,y]
}

// The wall geometry is faceted. Slice at the same vertices so the paper
// follows the bend and stays behind window frames and downpipes.
export function paste(ink,s,p,n,width,kind,start,len,base,h){
  const m=ink(s),w=width/n
  for(let i=0;i<n;i++){
    const a=i*w,b=a+w
    const lo=clamp(start,a,b),hi=clamp(start+len,a,b)
    if(hi-lo<.002)continue
    const corner=(x,t)=>{
      const A=p(a,t),B=p(b,t)
      return A.map((v,k)=>mix(v,B[k],(x-a)/w))
    }
    m.quad(corner(lo,base),corner(hi,base),corner(hi,base+h),corner(lo,base+h),
      0xe3dfda,decal(kind,(lo-start)/len,(hi-start)/len))
  }
}
