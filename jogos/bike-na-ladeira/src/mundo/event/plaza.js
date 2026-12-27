import * as T from 'three'
import {angle,width} from '../route.js'
import {at,local} from '../mesh.js'
import {red,sun,navy,cream,steel,alloy,black,flag,both,border,slice} from './signs.js'

// Each tube section follows an elliptical hoop. Normals run around the
// hoop for a puffy silhouette. The joins pinch in at the sewn gores.
export function arch(m,line,s){
  const a=angle(line,s),p=local(at(line,s),a)
  const b=width(line,s)/2,R=b+1.08,H=4.98,r=1.015,h=2
  const blue=0x193660
  const sin=Math.sin,cos=Math.cos
  function sweep(t,v,extra=0){
    const u=Math.PI*t,c=cos(u),d=sin(u)
    const len=Math.hypot(H*c,R*d)
    const x=H*c/len,z=R*d/len
    const w=r*(.981+.019*Math.sin(t*Math.PI*28)**2)+extra
    return p(R*c+x*w*sin(v),h+H*d+z*w*sin(v),w*cos(v))
  }
  const count=112,rings=20
  function normal(t,v){
    const c=H*cos(t*Math.PI),d=R*sin(t*Math.PI)
    const x=c/Math.hypot(c,d)*sin(v),y=d/Math.hypot(c,d)*sin(v),z=cos(v)
    m.normals.push(x*cos(a)-z*sin(a),y,x*sin(a)+z*cos(a))
  }
  for(let j=0;j<count;j++){
    const lo=j/count,hi=(j+1)/count,k=Math.min(j,count-j-1)
    const col=k<14?navy:k===14?cream:k===15?sun:k<19?red:k<34?blue:k<36?sun:k<39?red:navy
    for(let i=0;i<rings;i++){
      const v=i*Math.PI*2/rings,w=(i+1)*Math.PI*2/rings
      m.quad(sweep(lo,v),sweep(lo,w),sweep(hi,w),sweep(hi,v),col)
      m.normals.length-=12
      normal(lo,v);normal(lo,w);normal(hi,w);normal(hi,v)
    }
  }
  // Printed sections conform to the radius of the air-filled arch.
  function ink(lo,hi,tile){
    for(let j=lo;j<hi;j++){
      const t=j/count,u=(j+1)/count
      for(let i=-3;i<3;i++){
        const v=i*.285,w=v+.285
        const uv=slice(m.tiles[tile],1-(j+1-lo)/(hi-lo),1-(j-lo)/(hi-lo),(i+3)/6,(i+4)/6)
        m.quad(sweep(u,v,.017),sweep(t,v,.017),sweep(t,w,.017),sweep(u,w,.017),0xffffff,uv)
        const back=slice(m.tiles[tile],(j-lo)/(hi-lo),(j+1-lo)/(hi-lo),(i+3)/6,(i+4)/6)
        m.quad(sweep(t,Math.PI-v,.017),sweep(u,Math.PI-v,.017),
          sweep(u,Math.PI-w,.017),sweep(t,Math.PI-w,.017),0xffffff,back)
      }
    }
  }
  ink(41,71,'event')
  ink(19,34,'port')
  ink(78,93,'port')
  for(const side of both){
    const x=R*side
    for(let i=0;i<rings;i++){
      const u=i*Math.PI*2/rings,v=(i+1)*Math.PI*2/rings
      const q=(h,t,l)=>p(x+l*sin(t),h,l*cos(t))
      for(const [y,z,rr,c] of [[-.05,.32,1.041,black],[.32,.47,1.038,sun],[.47,.54,1.03,cream],[.54,.8,1.022,red],[.8,h,1.017,navy]])
        m.quad(q(y,u,rr),q(y,v,rr),q(z,v,rr),q(z,u,rr),c)
    }
    // Tie-downs run diagonally to ballast drums on either side.
    for(const j of both){
      const z=3.68*j
      m.rod(p(x,4.26,j*.51),p(x+side*.612,.136,z),.014,black,4)
      m.box(p(x+side*.612,.217,z),.88,.434,.75,alloy,a)
      m.box(p(x+side*.612,.221,z),.09,.457,.778,red,a)
    }
    m.rod(p(side*1.378,5.324,0),p(side*1.378,6.4,0),.033,navy,6)
  }
  m.box(p(0,5.439,0),3.54,.966,.14,navy,a)
  m.face(p,0,5.439,.08,3.5,.95,'meta')
  m.face(local(at(line,s),a+Math.PI),0,5.439,.08,3.5,.95,'meta')
  const step=2*b/32
  for(let j=0;j<32;j++)for(let i=0;i<3;i++){
    const x=j*step-b,z=step*(i-1.5)
    m.quad(p(x,.018,z),p(x,.018,z+step),p(x+step,.018,z+step),p(x+step,.018,z),i%2===j%2?navy:cream)
  }
}

// A live timing board, visible from the last drop and again on the podium
// camera. Update the digits at broadcast frame rate, only near the finish.
function display(scene,origin,a){
  const panel=document.createElement('canvas')
  panel.width=640;panel.height=320
  const c=panel.getContext('2d')
  const map=new T.CanvasTexture(panel)
  map.colorSpace=T.SRGBColorSpace
  map.name='Time board'
  map.anisotropy=4
  const screen=new T.Mesh(new T.PlaneGeometry(5.78,2.892),new T.MeshBasicMaterial({map}))
  screen.name='Timing screen'
  screen.position.fromArray(origin)
  screen.rotation.y=-a
  scene.add(screen)
  const type=(label,x,y,size,f,w=560)=>{
    c.fillStyle=f
    c.font='italic 900 '+size+'px Arial Black, sans-serif'
    c.fillText(label,x,y,w)
  }
  const two=i=>String(i).padStart(2,'0')
  let last=-1
  return (b,active)=>{
    screen.visible=active
    if(!active)return
    const t=Math.max(0,b.finishTime||b.time||0)
    const k=b.finished?-4-Math.round(t*1000):Math.floor(t*16)
    if(k===last)return
    last=k
    c.fillStyle='#0b1c35'
    c.fillRect(0,0,640,320)
    c.fillStyle='#ff4c30'
    c.fillRect(0,0,640,74)
    type('JOGARENA',22,56,52,'#fff9ea')
    type('VALPARAÍSO',421,51,24,'#fff9ea',197)
    const ms=Math.round(t*1000)
    const stamp=two(Math.floor(ms/60000))+':'+two(Math.floor(ms/1000)%60)+'.'+String(ms%1000).padStart(3,'0')
    type(stamp,18,207,123,'#fddd49',600)
    c.fillStyle='#16375f'
    c.fillRect(0,248,640,72)
    type('17    /    DESCENSO',22,298,34,'#fff9ea')
    type(b.finished?'META':Math.round((b.speed||0)*3.6)+' km/h',426,298,38,'#25e1c2',190)
    for(let i=0;i<320;i+=3){
      c.fillStyle='rgba(10,17,29,.26)'
      c.fillRect(0,i,640,1)
    }
    map.needsUpdate=true
  }
}

export function podium(scene,m,cloth,line,s){
  // Face both the oncoming field and the approach into the finish arch.
  const a=angle(line,s)+1.24,f=local(border(line,s,1,3.71),a)
  m.box(f(0,.31,0),7.02,.68,3.47,black,a)
  m.box(f(0,.64,0),7.18,.13,3.56,alloy,a)
  m.face(f,0,.326,1.739,6.86,.59,'timing')
  for(const side of both){
    const x=side*3.20
    for(const d of [-.14,.14]){
      for(const z of [-.78,-.48])m.rod(f(x+d,.69,z),f(x+d,6.28,z),.036,alloy,5)
    }
    for(let j=0;j<16;j++){
      const y=.72+j*.332
      m.rod(f(x-.14,y,-.48),f(x+.14,y+.332,-.48),.023,steel,4)
      m.rod(f(x+.14,y,-.48),f(x-.14,y+.332,-.48),.023,steel,4)
    }
    m.rod(f(x,6,0),f(x,8.23,0),.028,steel)
    flag(cloth,local(f(x,8.21,0),a),0,0,0,1.7)
    m.box(f(x,1.406,.271),.621,1.42,.625,black,a)
    for(const y of [1.103,1.721]){
      m.rod(f(x,y,.58),f(x,y,.619),.262,0x13161c,16,true)
      m.rod(f(x,y,.617),f(x,y,.666),.121,0x353843,12,true,.095)
    }
  }
  m.box(f(0,4.353,-.67),6.064,3.21,.372,black,a)
  m.box(f(0,6.111,-.613),7.05,.183,.51,steel,a)
  for(let j=0;j<8;j++)m.box(f(-3.08+j*.877,6.089,-.299),.411,.231,.124,black,a)
  for(const [j,h] of [.47,.81,.315].entries()){
    const x=(j-1)*1.1
    m.box(f(x,.69+h*.5,.95),1.09,h,1.04,j===1?red:navy,a)
    m.face(f,x,.69+h*.48,1.474,.64,h*.85,j===1?'crest':'event')
  }
  m.box(f(0,1.54,-1.014),5.77,1.697,.162,navy,a)
  m.face(f,0,1.54,-.921,5.743,1.668,'crewBoard')
  return display(scene,f(0,4.353,-.468),a)
}

