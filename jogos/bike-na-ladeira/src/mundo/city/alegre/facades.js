import {random,mix} from '../../math.js'
import {tint} from '../../mesh.js'
import {person} from '../sides.js'
import {vine} from './printmakers.js'

const iron=0x263340,cream=0xffefd5,gilt=0xb79353,white=0xffffff
const veranda=[0xfce9cb,0xffefe1,0xe7cf92,0xefeada,0xf5ebdc,0xf7edcf]
const tile=[0x752f32,0x4e433a,0x14585c,0x21475c]
const inks=[0xe13528,0x397d94,0x11746a,0xd9931c,0xce5274,0x214261]

// Upper Templeman has projecting timber bays. Around the gallery the
// ground floors have become workshops, arcades and picture windows.
// The pressure of the street is shared with the wall in frontage.js.
// Even a deep moulding follows the curvature of the racing corridor.
function stroke(ctx,s,p,segment){
  const m=ctx.detail(s),q=ctx.print(s)
  const count=w=>Math.max(1,Math.ceil(w/segment))
  const rod=(a,b,r,c=iron)=>m.rod(p(...a),p(...b),r,c,r<.018?3:4)
  const art=(key,l,y,w,h,z,c=white,studio=false)=>{
    const [a,b,e,,,t]=ctx.art[key]
    const n=count(w),anchor=p(l,y,z)
    for(let j=0;j<n;j++){
      const x=l+j*w/n,r=x+w/n,u=mix(a,e,j/n),v=mix(a,e,(j+1)/n)
      q.quad(p(x,y,z),p(r,y,z),p(r,y+h,z),p(x,y+h,z),c,[u,b,v,b,v,t,u,t],anchor,studio)
    }
  }
  const plane=(c,l,y,w,h,z,kind='plain')=>{
    const n=count(w)
    for(let j=0;j<n;j++){
      const x=l+j*w/n,r=x+w/n
      m.face(kind,p(x,y,z),p(r,y,z),p(r,y+h,z),p(x,y+h,z),c,x,y,r,y+h)
    }
  }
  const beam=(c,l,y,w,h,z,f=.003)=>{
    const n=count(w)
    for(let j=0;j<n;j++){
      const x=l+j*w/n,r=x+w/n
      const a=p(x,y,z),b=p(r,y,z),d=p(x,y+h,z),e=p(r,y+h,z)
      m.quad(a,b,e,d,c)
      m.quad(d,e,p(r,y+h,f),p(x,y+h,f),c)
      m.quad(p(x,y,f),p(r,y,f),b,a,tint(c,.77))
      if(!j)m.quad(p(x,y,f),a,d,p(x,y+h,f),c)
      if(j===n-1)m.quad(b,p(r,y,f),p(r,y+h,f),e,c)
    }
  }
  return {rod,plane,art,beam,p,m,q,ctx}
}

function sill(F,x,y,w,h,key,trim,shutter,flowers){
  const {art,plane,beam}=F,l=x-w/2
  plane(0x4a3c3c,l-.133,y-.13,w+.266,h+.31,.024)
  plane(trim,l-.098,y-.08,w+.196,h+.17,.039)
  art('w'+(key&7),l,y,w,h,.062)
  for(const v of [l-.094,l+w]){
    if(y<3)beam(trim,v,y-.04,.094,h+.068,.096)
    else plane(trim,v,y-.04,.094,h+.068,.096)
  }
  beam(trim,l-.136,y+h+.015,w+.272,.13,.118)
  beam(trim,l-.181,y+h+.141,w+.362,.056,.154)
  beam(trim,l-.137,y-.128,w+.274,.128,.157)
  if(shutter){
    for(const v of [l-.409,l+w+.122]){
      plane(shutter,v,y-.006,.288,h+.055,.064)
      art('slats',v+.016,y+.037,.26,h-.045,.074,shutter)
    }
  }
  if(flowers){
    beam(0xac513e,l+.04,y-.032,w-.08,.21,.284)
    art('flowers',l+.06,y-.04,w-.12,.81,.309)
  }
}

// A canted oriel. Despite the angle, each pane is set in its own real
// plane. The small eaves, supporting brackets and rails cast real shadows.
export function oriel(F,x,y,w,h,c,trim,k){
  const {m,p,q,ctx}=F
  const a=w*.5,b=w*.283
  const verts=[[-a,.027],[-b,.737],[b,.737],[a,.027]]
  const V=(i,t,shift=0)=>p(x+verts[i][0]*(1+shift*.08),y+t,verts[i][1]+shift*.06)
  for(let i=0;i<3;i++){
    const panel=(l,r,f,t,col,shift=0)=>m.quad(V(l,f,shift),V(r,f,shift),V(r,t,shift),V(l,t,shift),col)
    panel(i,i+1,-.09,h,c)
    panel(i,i+1,.19,.58,tint(c,.76),.23)
    panel(i,i+1,.226,.54,tint(c,1.08),.46)
    for(const [u,v] of [[-.08,.12],[.578,.719],[h-.4,h-.244],[h-.116,h]]){
      panel(i,i+1,u,v,trim,1)
      m.quad(V(i,v,1),V(i+1,v,1),V(i+1,v),V(i,v),trim)
    }
    q.quad(V(i,.725,.49),V(i+1,.725,.49),V(i+1,h-.399,.49),V(i,h-.399,.49),white,ctx.art['w'+((k+i)&7)])
    m.quad(V(i,h,1),V(i+1,h,1),p(x+verts[i+1][0],y+h+.37,.002),p(x+verts[i][0],y+h+.37,.002),0x5b7b7e)
  }
  m.quad(V(0,-.09),V(3,-.09),V(2,-.09),V(1,-.09),tint(c,.64))
  for(let i=0;i<4;i++)m.rod(V(i,-.055,.71),V(i,h,.71),.067,trim,5)
  for(const side of [-1,1]){
    const u=x+side*b*.8
    m.rod(p(u,y-.75,.045),p(u,y-.1,.688),.069,trim,4)
    m.rod(p(u,y-.15,.63),p(u,y-.15,.012),.079,tint(trim,.86),4)
  }
}

function verandaRail(F,x,y,w,c,key,s,facing,people){
  const {beam,rod,p,q,art,ctx}=F,l=x-w/2
  beam(c,l,y-.154,w,.154,.89)
  for(const u of [l+.09,l+w-.09]){
    rod([u,y-.66,.037],[u,y-.12,.718],.042)
    rod([u,y,.823],[u,y+.904,.823],.032)
    q.quad(p(u,y,.011),p(u,y,.831),p(u,y+.887,.831),p(u,y+.887,.011),white,ctx.art.rail)
    rod([u,y+.899,.023],[u,y+.899,.826],.031)
  }
  const n=Math.ceil(w/1.53)
  for(let j=0;j<n;j++)art(key%3?'rail':'baluster',l+j*w/n,y,w/n,.888,.826)
  rod([l+.05,y+.905,.826],[l+w-.05,y+.905,.826],.031)
  if(people){
    const stand=t=>person(ctx.stands,p(x+t,y,.478),facing,s)
    stand(-.27)
    if(w>2.71)stand(.51)
  }else{
    beam(0xb7553f,l+.29,y+.39,1.07,.17,1,.786)
    art('flowers',l+.29,y+.39,1.07,.8,1.014)
  }
}

function door(F,x,y,w,c,k){
  const {plane,rod,art,beam}=F,l=x-w/2
  beam(c,l-.136,y,w+.272,2.48,.039)
  plane(0x252636,l,y,w,2.318,.048)
  const color=tile[k%tile.length]
  for(let i=0;i<2;i++){
    const a=l+.024+w*i*.5,b=w*.5-.047
    plane(color,a,y+.044,b,1.94,.06,'boards')
    plane(tint(color,.69),a+.049,y+.112,b-.106,.699,.073)
    plane(color,a+.076,y+.157,b-.16,.61,.083)
    art('w'+((k+i)&7),a+.056,y+.86,b-.123,1.046,.079)
    rod([x+(i-.5)*.169,y+.77,.073],[x+(i-.5)*.169,y+1.053,.094],.019,gilt)
  }
  for(let i=1;i<6;i++)plane(c,l+i*w/6-.013,y+1.987,.023,.332,.061)
  beam(c,l-.15,y+2.35,w+.3,.133,.128)
  beam(c,l-.179,y+2.471,w+.358,.067,.156)
  beam(0x9e9182,l-.136,y-.153,w+.272,.159,.137)
}

const albums=[29,24,18,9,15,4,14,28,26,12,2,3,21]
function shop(F,c,w,key,s){
  const {beam,art,plane}=F,l=-w*.5
  const n=Math.max(2,Math.round((w-.54)/2.28)),step=(w-.54)/n
  const name=albums[key%albums.length]
  for(let j=0;j<n;j++){
    const x=l+.27+j*step
    plane(iron,x,-.034,step,2.5,.031)
    art('shop'+((j+key)%6),x+.061,.099,step-.122,2.32,.067)
    beam(c,x-.068,-.01,.14,2.524,.104)
    beam(tint(c,.67),x,.023,step,.099,.114)
  }
  beam(c,-l-.351,0,.146,2.523,.106)
  beam(c,l+.127,2.478,w-.254,.608,.091)
  const label=Math.min(4.66,w-.59)
  art('name'+name,-label*.5,2.521,label,.511,.118)
  beam(c,l+.069,3.068,w-.138,.133,.206)
  if(key%3===0&&s>575){
    for(let i=0;i<n;i++){
      const x=l+.27+step*i
      F.q.quad(F.p(x,2.38,.729),F.p(x+step,2.38,.729),F.p(x+step,2.711,.124),F.p(x,2.711,.124),inks[name%inks.length],F.ctx.art.awning)
    }
  }
}

// Studio display windows vary by trade. The frames sit in front of
// recessed glass, behind a pair of narrow timber glazing bars.
function display(F,f,x,w,id,j,trim){
  const {beam,art,p,ctx,plane}=F,{s,key}=f
  const l=x-w/2,r=x+w*.5
  beam(trim,l-.095,.379,w+.19,2.036,.067)
  plane(0x22242b,l,.463,w,1.882,.079)
  const bay=(j+key)%6
  // The bookseller keeps the sale board in one window and shelves of
  // books in the other. The remaining studios hang work in the glass.
  art('shop'+(id===2&&bay!==4?0:bay),l+.04,.463,w-.08,1.847,.083,white,true)
  const frame=(u,v,width,height,idx)=>{
    plane(0xe1ae61,u-.042,v-.041,width+.084,height+.082,.093)
    plane(0xf4eecd,u-.024,v-.022,width+.048,height+.044,.103)
    const at=(x,y)=>p(x,y,.115)
    if(typeof idx==='string'){
      ctx.tile(s,idx,at(u,v),at(u+width,v),at(u+width,v+height),at(u,v+height))
    }else if(ctx.paint){
      ctx.paint(s).quad(at(u,v),at(u+width,v),at(u+width,v+height),at(u,v+height),white,ctx.murals.uv(idx))
    }
  }
  if(id===3){
    frame(x-.447,.841,.894,1.075,'rose')
  }else if(id!==2&&j%2===0){
    frame(l+.163,.801,w-.326,.479,(key+3)%12)
    frame(l+.169,1.407,w-.338,.542,(key+8)%12)
  }else if(id===1){
    frame(x-.34,.969,.68,1.092,key%2?'printer':'pelican')
  }
  beam(trim,l-.115,.322,w+.23,.111,.141)
  beam(trim,l-.126,2.385,w+.252,.103,.138)
  for(const a of [l+.12,r-.162])plane(iron,a,.448,.037,1.9,.131)
}

function sign(F,f,id,trim){
  const {p,m,ctx,beam}=F,{side,w,s}=f
  const x=side*(w*.5-.462),z=.281,u=1.518
  const l=side<0?z:u,r=side<0?u:z
  // The enamel sign is read uphill. Keep the glass clear of the
  // helmet and the projection distinct from an arrow or warning board.
  const y=2.718,t=.408
  const pt=(v,h,a=0)=>p(x+a*side,y+h,v)
  m.rod(pt(.032,t+.214),pt(u+.128,t+.214),.032,iron,6)
  m.rod(pt(.032,t+.584),pt(u-.436,t+.214),.022,iron,5)
  for(const v of [z+.133,u-.133])m.rod(pt(v,t-.042),pt(v,t+.217),.023,iron,4)
  m.quad(pt(l-.009*side,-.03),pt(r+.009*side,-.03),pt(r+.009*side,t+.03),pt(l-.009*side,t+.03),trim)
  ctx.tile(s,'sign'+id,pt(l,0,.033),pt(r,0,.033),pt(r,t,.033),pt(l,t,.033))
  const width=Math.min(w-.87,3.24)
  beam(tint(trim,.85),-.5*width-.04,2.517,width+.08,.512,.107)
  ctx.tile(s,'sign'+id,p(-.5*width,2.553,.134),p(.5*width,2.553,.134),
    p(.5*width,2.993,.134),p(-.5*width,2.993,.134))
}

export function dress(ctx,f){
  const {side,s,p,w,H,paint,levels,facing,grade,offset,stepped,key,segment}=f
  const F=stroke(ctx,s,p,segment),{art,beam,rod,plane}=F
  const l=-w*.5,h=H/levels,trim=veranda[key%veranda.length]
  const bottom=s>575,corridor=s>390&&s<520,close=offset<.5
  const rng=random(key)
  const shutters=tile[key%tile.length]
  const cols=Math.max(2,Math.round(w/(bottom?2.47:2.21))),step=w/cols
  const entry=grade(l+.5*step,.18)>grade(-l-.5*step,.18)?0:cols-1
  const studio=close&&corridor&&((s>401&&s<409)||(s>438&&s<446)||(s>474&&s<482)||(s>494&&s<501))
  const trade=s<421?1:s<456?0:s<487?3:2
  if(f.shop)shop(F,trim,w,key,s)
  else{
    beam(tint(paint,.67),l,-.06,w,.29,.072)
    for(let i=0;i<cols;i++){
      const x=l+(i+.5)*step
      const rise=-grade(x,.05)
      if(i===entry&&!stepped&&rise>-.42&&rise<.437)door(F,x,0,Math.min(step-.58,1.2),trim,key)
      else if(studio)display(F,f,x,Math.min(1.58,step-.351),trade,i,trim)
      else{
        const u=Math.min(step*.521,1.22)
        sill(F,x,.774,u,1.626,key+i,trim,false,false)
        if(close||rng()<.71){
          const n=Math.ceil(u/.154)
          for(let j=0;j<=n;j++)rod([x+u*(j/n-.5),.718,.123],[x+u*(j/n-.5),2.444,.123],.012)
          for(const v of [.943,2.23])rod([x-u*.5-.04,v,.127],[x+u*.5+.04,v,.127],.016)
        }
      }
    }
  }
  for(let i=1;i<levels;i++){
    const y=i*h
    beam(trim,l,y-.089,w,.139,.165)
    const bay=i===1&&!corridor&&key%3===0&&w>5.1&&segment>.7
    const bal=!bay&&!studio&&segment>.7&&(key+i)%3===0
    const middle=Math.floor(cols/2)
    for(let j=0;j<cols;j++){
      const x=l+(j+.5)*step
      if(bay&&j===middle){
        oriel(F,x,y+.081,Math.min(2.42,step*1.143),h-.225,paint,trim,j+key)
      }else{
        const narrow=step<2.07
        sill(F,x,y+.688,Math.min(1.173,step*.522),h-1.211,key+i*17+j,trim,
          !narrow&&(key+j)%2?shutters:0,!bal&&rng()<.32)
      }
    }
    if(bal)verandaRail(F,0,y,w*(bottom?.919:.662),trim,key,s,facing,rng()<.72)
  }
  const far=segment>.7
  beam(trim,l,H-.252,w,.131,.182)
  if(far){
    beam(tint(paint,.64),l,H-.389,w,.106,.063)
    for(let i=1;i<w/.45;i++)plane(trim,l+i*.45-.047,H-.346,.095,.156,.154)
  }
  for(const x of [l+.068,-l-.164])beam(trim,x,.022,.096,H-.067,.098)
  if(studio)sign(F,f,trade,trim)
  if(corridor&&close&&!studio&&levels>=2&&s<502){
    const y=3.738,z=.241
    rod([l+.152,y,z],[-l-.162,y,z],.022)
    for(const x of [l+.152,-l-.162])rod([x,y,.012],[x,y,z],.026)
    vine(F.m,p,[l+.167,y,z],[-l-.173,y,z],key)
  }
}
