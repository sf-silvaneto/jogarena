import {bed} from '../ground.js'
import {point,width} from '../route.js'
import {local} from '../mesh.js'

// The 22-storey block stands behind the finish. Its full height is in the
// map, so keep the narrow horizontal bands even in distant views.
export function tower({batch,print,art},lot,s){
  const m=batch(s),ink=print(s),base=lot.eave-lot.floors*3.48
  const facade=(first,last,n)=>{
    const [x,z]=lot.ring[first],[u,v]=lot.ring[last]
    const w=Math.hypot(u-x,v-z),pitch=w/n
    const angle=Math.atan2(v-z,u-x),p=local([x,base,z],angle)
    const stucco=0xe8a990,concrete=0xf4e8d3
    m.quad(p(-.1,0,.21),p(w+.1,0,.21),p(w+.1,lot.eave-base,.21),p(-.1,lot.eave-base,.21),stucco)
    for(let j=0;j<n;j++){
      const a=j*pitch+.35,b=a+pitch-.69
      for(let i=0;i<lot.floors;i++){
        const y=i*3.48+1.01
        ink.quad(p(a,y,.265),p(b,y,.265),p(b,y+2.12,.265),p(a,y+2.12,.265),0xffffff,art.office)
        m.box(p(a+pitch*.5-.35,y-.057,.38),pitch-.13,.136,.35,concrete,angle)
      }
    }
    for(let j=0;j<=n;j++)m.box(p(j*pitch,(lot.eave-base)/2,.58),.78,lot.eave-base+1,.84,concrete,angle)
    m.box(p(w/2,lot.eave-base,.27),w+1,.62,1.48,concrete,angle)
  }
  facade(0,3,4)
  facade(3,2,3)
  const a=lot.ring[0],b=lot.ring[3],angle=Math.atan2(a[1]-b[1],a[0]-b[0])
  m.box([lot.x,lot.eave+1.47,lot.z],11.7,3.21,13,0xccb298,angle)
  m.box([lot.x,lot.eave+3.18,lot.z],12.2,.41,13.5,0xf3e6d7,angle)
  for(let i of [-1,1]){
    const p=local([lot.x,lot.eave+3.25,lot.z],angle)
    m.rod(p(i*4,0,2),p(i*4,6+i,2),.12,0x5f5e5b,5)
    m.rod(p(i*4,0,2),p(i*1.3,0,-3),.12,0x545453,5)
    m.rod(p(i*4,3.5,2),p(i*1.3,0,-3),.084,0x545453,5)
  }
}

// Cast-iron three-globe standards outside the spectators and finish banners.
export function lamps(line,{batch,print,art},lights=[]){
  const black=0x22312f,green=0x30615a,gold=0xb28648
  function lamp(s,offset){
    const m=batch(s),a=point(line,s,line?offset:offset+Math.sign(offset)*width(line,s)/2)
    const p=local([a.x,bed(line,s),a.z],a.angle+Math.PI/2)
    const fret=(x,y,t,w,r,color)=>m.rod(p(x,y,0),p(x,y+t,0),w,color,7,false,r)
    const globe=(x,y)=>{
      lights.push({bulb:p(x,y+.256,0),globe:true,arm:x!==0})
      fret(x,y-.17,.16,.079,.21,black)
      fret(x,y-.024,.049,.218,.22,gold)
      fret(x,y,.151,.17,.286,0xf3ead6)
      fret(x,y+.151,.157,.286,.279,0xfaf8ed)
      fret(x,y+.308,.16,.279,.164,0xfff9dd)
      fret(x,y+.468,.07,.164,.001,0xfffcf2)
    }
    fret(0,-.57,.87,.39,.295,black)
    fret(0,.30,.053,.292,.22,green)
    fret(0,.353,.68,.214,.146,black)
    fret(0,1.033,.12,.187,.164,green)
    fret(0,1.15,.037,.163,.105,gold)
    fret(0,1.185,2.96,.116,.063,black)
    fret(0,3.25,.10,.14,.163,green)
    fret(0,3.35,.06,.16,.143,gold)
    globe(0,4.29)
    for(let dir of [-1,1]){
      const x=dir*.76
      m.rod(p(0,3.53,0),p(x,3.53,0),.065,green,5)
      m.rod(p(0,3.04,0),p(x*.35,3.35,0),.047,black,5)
      m.rod(p(x*.35,3.35,0),p(x,3.53,0),.043,black,5)
      globe(x,3.68)
    }
    const key={1677:0,1694:2,1713:1,1741:3}[s]
    if(key!==undefined){
      const q=local([a.x,29,a.z],a.angle)
      m.box(q(.46,2.80,.118),1.73,.69,.103,black,a.angle)
      print(s).quad(q(-.38,2.472,.184),q(1.30,2.472,.184),q(1.30,3.128,.184),q(-.38,3.128,.184),0xffffff,art['road'+key])
      // The timing camera sees the opposite side of the street plate.
      print(s).quad(q(1.30,2.472,.052),q(-.38,2.472,.052),q(-.38,3.128,.052),q(1.30,3.128,.052),0xffffff,art['road'+key])
    }
  }
  if(line){
    for(const s of [914,930,944,958,972,991,1003])lamp(s,-10.56)
    for(const s of [921,959,971,984,1004])lamp(s,s>961?12.63:s===921?8.13:9.61)
    return
  }
  for(let s of [1677,1694,1713,1741])lamp(s,-5.84)
  for(let s of [1686,1699,1717,1730,1745])lamp(s,5.84)
}
