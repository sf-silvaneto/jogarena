import {mix,random} from '../../math.js'
import {tint} from '../../mesh.js'
import {point} from '../../route.js'

const iron=0x23434b,wood=0x9c663d,cedar=0x76432c,cream=0xfbead1,slate=0x293a4a
const dyes=[0xc33541,0x167c87,0xe7ac27,0x6e4053,0x466790,0x413b3f,0xf48131,0x72afb1,cream]

// Loose bougainvillea sprays breaking up the straight lines of the
// timberwork. Their structure follows a branch between two anchors.
export function vine(m,p,a,b,k){
  const rng=random(k)
  const n=Math.ceil(Math.hypot(...a.map((x,i)=>x-b[i]))*5)
  const point=(i,x=0,y=0,z=0)=>{
    const u=i/n
    return p(mix(a[0],b[0],u)+x,mix(a[1],b[1],u)-.195*Math.sin(Math.PI*u)+y,
      mix(a[2],b[2],u)+.088*Math.sin(u*19)+z)
  }
  function sprig(i,x,y,z,r,c){
    const f=rng()*.88-.38
    const l=point(i,x-r,y+f*r,z-r*.16),e=point(i,x+r,y-f*r,z+r*.21)
    const t=point(i,x+f*r,y+r,z+r*.16),g=point(i,x-f*r,y-r,z-r*.15)
    const q=point(i,x+.068*r,y+.07*r,z+r*1.12)
    m.tri(l,g,q,[tint(c,.59),tint(c,.72),c]);m.tri(g,e,q,c)
    m.tri(e,t,q,tint(c,1.14));m.tri(t,l,q,c)
    m.tri(l,t,e,c);m.tri(e,g,l,tint(c,.68))
  }
  const flowers=[0xdd115e,0xf82279,0xe81245,0xdb2167,0xff579f]
  for(let i=0;i<n;i++){
    m.rod(point(i),point(i+1),.024,0x684627,4)
    const size=.16+rng()*.14
    const fall=rng()<.33?2+Math.floor(rng()*4):1
    const dx=rng()*.12-.052
    for(let j=0;j<fall;j++){
      const x=dx*j,z=rng()*.13,y=-j*size*.69
      const r=size*(1-j*.105)
      sprig(i,x,y,z,r,j%2?0x426c29:0x467728)
      sprig(i+.27,x+r*.43,y+r*.506,z+.076,r*.73,rng()>.4?0x698e37:0x92b837)
      if(rng()<.835){
        sprig(i,x+r*.09,y+r*.37,z+r*.878,r*.529,flowers[rng()*5|0])
        sprig(i,x-r*.24,y+r*.11,z+r*.935,r*.417,flowers[rng()*5|0])
      }
    }
  }
}

function easel(F,x,y,z,w,h,id,turn=0){
  const {p,d,ctx}=F
  const c=Math.cos(turn),s=Math.sin(turn)
  const at=(u,v,a)=>p(x+c*u-a*s,y+v,z+s*u+a*c)
  const base=.56,top=base+h
  const thick=.052
  for(const k of [-1,1]){
    d.rod(at(k*w*.36,0,.213),at(k*w*.09,top+.146,-.17),.034,wood,5)
  }
  d.rod(at(0,0,-.54),at(0,top+.146,-.17),.037,wood,5)
  d.rod(at(-w*.48,base-.024,.164),at(w*.48,base-.024,.164),.046,wood,4)
  const frame=(x,y,l,r,layer,state)=>{
    const H=v=>.185-(v-base)*.176+layer
    const a=at(x,y,H(y)),b=at(x+l,y,H(y)),e=at(x+l,y+r,H(y+r)),f=at(x,y+r,H(y+r))
    state(a,b,e,f)
  }
  frame(-w*.5,base,w,h,-.035,(a,b,c,e)=>d.quad(a,b,c,e,cedar))
  frame(-w*.5+.017,base+.017,w-.034,h-.034,0,(a,b,c,e)=>d.quad(a,b,c,e,cream))
  frame(-w*.5+thick,base+thick,w-thick*2,h-thick*2,.019,(a,b,c,e)=>{
    if(typeof id==='string')ctx.tile(F.s,id,a,b,c,e)
    else ctx.paint?.(F.s).quad(a,b,c,e,0xffffff,ctx.murals.uv(id))
  })
}

function books(F,x,y,z,w,count,seed){
  const {p,d,yaw}=F,r=random(seed)
  const book=(u,v,f,a,b,t,c)=>d.box(p(u+a*.5,v+b*.5,f),a,b,t,c,yaw)
  const step=w/count
  book(x,y-.04,z,w,.052,.358,cream)
  for(let i=0;i<count;i++){
    const a=x+i*step
    if(i===1||i===count-1){
      const n=5+(r()*4|0)
      for(let j=0;j<n;j++){
        const shift=r()*.052,sz=step-.068
        book(a+shift,y+j*.041,z,sz,.041,.249,dyes[r()*dyes.length|0])
        book(a+shift+.009,y+j*.041+.007,z+.013,sz-.029,.027,.236,0xfff1d8)
      }
    }else{
      const n=7+(r()*4|0)
      for(let j=0;j<n;j++){
        const h=.168+r()*.138
        const c=dyes[r()*dyes.length|0],f=z+r()*.046
        const u=a+j*(step-.02)/n
        book(u,y,f,(step-.027)/n,h,.224,c)
        if(j%3!==0)book(u+.009,y+h*.67,f+.113,(step-.032)/n-.018,.016,.012,cream)
      }
    }
  }
}

function stall(F,x,y,z,w,color,label){
  const {m,d,block,p,rod,fan,ctx,s}=F
  const n=Math.max(8,Math.round(w/.232))
  for(let i=0;i<n;i++){
    const u=x+i*w/n,r=u+w/n,c=i%2?color:cream
    m.quad(p(u,y+2.292,z+.23),p(r,y+2.292,z+.23),p(r,y+2.787,z-.98),p(u,y+2.787,z-.98),c)
    m.quad(p(u,y+2.787,z-.98),p(r,y+2.787,z-.98),p(r,y+2.204,z-1.985),p(u,y+2.204,z-1.985),c)
    d.quad(p(u,y+2.116,z+.235),p(r,y+2.116,z+.235),p(r,y+2.292,z+.23),p(u,y+2.292,z+.23),tint(c,.86))
    d.tri(p(u,y+2.121,z+.235),p((u+r)*.5,y+2.058,z+.237),p(r,y+2.121,z+.235),tint(c,.86))
  }
  for(const u of [x+.097,x+w-.097]){
    for(const a of [z+.006,z-1.865])rod([u,y,a],[u,y+2.302,a],.035,iron)
    rod([u,y+2.301,z+.006],[u,y+2.744,z-.975],.043,cream)
    rod([u,y+2.301,z-1.865],[u,y+2.744,z-.975],.043,cream)
  }
  rod([x,y+2.737,z-.975],[x+w,y+2.737,z-.975],.043,cream)
  block(x+.08,y,w-.16,.764,z+.016,tint(color,.82),z-.616)
  block(x+.027,y+.752,w-.054,.088,z+.064,wood,z-.679)
  block(x+.013,y+2.298,w-.026,.086,z+.056,cedar,z-.134)
  const l=x+w*.221,r=x+w*.779
  block(l-.043,y+.071,r-l+.086,.542,z+.127,cream,z-.031)
  ctx.tile(s,'sign'+label,p(l,y+.11,z+.161),p(r,y+.11,z+.161),p(r,y+.571,z+.161),p(l,y+.571,z+.161))
  fan(x+.718,y,z-1.188)
  if(w>3.23)fan(x+w-.874,y,z-1.137)
  if(label===2)books(F,x+.203,y+.882,z-.221,w-.406,6,331)
  else{
    const count=Math.ceil(w/.58)
    for(let i=0;i<count;i++){
      const u=x+.122+i*(w-.211)/count
      const r=u+(w-.213)/count-.03
      block(u,y+.852,r-u,.335,z-.097,iron,z-.42)
      const kind=(i+label)%3
      ctx.tile(s,['rose','printer','pelican'][kind],p(u,y+.858,z-.078),p(r,y+.858,z-.078),
        p(r,y+1.172,z-.078),p(u,y+1.172,z-.078))
    }
  }
}

function tiledCourt(F){
  const {p,m,block,rod,kit,fan,ctx,s}=F
  // Three shallow patios. The retaining edges meet the original surface
  // even where the embankment falls sharply towards the cross street.
  kit.landing(F,.092,-.168,4.137,8.843)
  kit.landing(F,4.23,.174,6.102,8.996)
  kit.landing(F,10.331,.535,4.547,8.722)
  for(const [x,y,w,front] of [[.092,-.168,4.137,8.843],[4.23,.174,6.102,8.996],[10.331,.535,4.547,8.722]]){
    block(x,y-.061,w,.095,front+.054,cream,front-.178)
    block(x,y,w,.123,.294,0xdfc6a1,.033)
    kit.wallRail(F,x+.021,y,front-.084,w-(x>10?2.239:.043),iron,.92)
    for(let i=0;i<2;i++){
      if(i&&x>10)continue
      const k=i?.653:.119
      kit.flowers(F,x+w*k,y,front-.393,w*.246,i?0xec1177:0xef5155)
    }
  }
  kit.stairs(F,12.873,.523,1.814,8.737)
  for(const [x,y,z,w,color,id] of [[.414,-.168,5.294,3.47,0x12545e,2],
    [4.501,.174,3.312,3.666,0x894571,1],[10.732,.535,4.646,3.826,0xd56436,3]]){
    stall(F,x,y,z,w,color,id)
  }
  kit.umbrella(F,8.538,.183,6.167,1.758,0x037e8b)
  fan(7.835,.183,6.264)
  fan(8.889,.183,5.488)
  kit.cycle(F,1.051,-.154,8.218,0xf5ad26,.938)
  kit.cycle(F,4.989,.196,8.451,0x18a7a5,.84)
  for(const [x,y,z,k] of [[1.591,-.168,7.138,'printer'],[3.166,-.168,7.02,'pelican'],
      [6.374,.189,5.576,7],[10.967,.536,6.795,4],[13.68,.536,6.283,'rose']]){
    const tall=typeof k==='string'
    easel(F,x,y,z,tall?.753:1.298,tall?1.202:.681,k,.934-x*.082)
  }
  for(const [x,y,z] of [[.51,-.162,8.2],[2.497,-.162,7.584],[3.565,-.162,8.171],
    [5.383,.178,6.81],[6.612,.178,8.377],[7.343,.178,8.261],[9.841,.178,7.643],
    [11.818,.541,8.065],[12.564,.541,7.839],[14.187,.541,7.812]])fan(x,y,z)
  // A little elevated path leads from the artists' terraces to the houses.
  for(let i=0;i<4;i++){
    const y=.344+.164*i
    block(8.686+i*.412,-.067,.416,y+.067,3.03,0xc4baac,.152)
  }
  for(const v of [.184,2.936])rod([8.751,1.246,v],[10.237,1.731,v],.035,iron)
  for(const u of [8.754,10.231])for(const v of [.184,2.936])rod([u,.223,v],[u,u<9?1.253:1.734,v],.034,iron)
  for(const [x,y] of [[8.715,.178],[10.221,.541]])kit.agave(F,x,y,3.775,.873)
  ctx.tile(s,'rose',p(4.81,.198,4.755),p(7.511,.198,4.755),p(7.511,.198,2.054),p(4.81,.198,2.054))
  const a=p(2.553,-.172,2.694),b=p(13.648,.494,2.611)
  m.rod(a,p(2.553,4.066,2.694),.058,cedar,7)
  m.rod(b,p(13.648,4.26,2.611),.053,cedar,7)
  pennants(m,p,[2.553,3.857,2.694],[13.648,4.082,2.611],23)
}

function pennants(m,p,a,b,n){
  const at=(u,y=0,z=0)=>p(mix(a[0],b[0],u),mix(a[1],b[1],u)-.654*Math.sin(Math.PI*u)+y,
    mix(a[2],b[2],u)+z)
  for(let i=0;i<n;i++){
    m.rod(at(i/n),at((i+1)/n),.007,iron,4)
    const col=dyes[(i*7)%dyes.length],t=at((i+.541)/n,-.526,.073*Math.sin(i*3))
    m.tri(at((i+.093)/n),t,at((i+.484)/n,0,.034),col)
    m.tri(at((i+.488)/n,0,.034),t,at((i+.841)/n),tint(col,.83))
  }
}

function workshop(F){
  const {p,w,H,m,kit,block,face,art,rod,ctx,s,fan}=F
  const teal=0x105c6c,v=H-2.58
  face('boards',.006,-1.18,w-.012,H+1.18,.024,teal)
  kit.landing(F,.061,.048,w-.122,2.131)
  for(let i=0;i<4;i++){
    const x=w*(i+.5)/4
    kit.sash(F,x,v+.463,1.244,1.602,i,cream)
    art('shop'+(i+1),x-.894,.123,1.789,2.198,.056)
    if(i<3)block(x+.935,.064,.181,2.487,.106,cream)
  }
  block(.031,v-.195,w-.063,.192,.245,cream)
  block(.047,H-.112,w-.094,.116,.221,cream)
  kit.balcony(F,.179,v+.03,w-.358,iron,true)
  for(const u of [.241,w-.244]){
    rod([u,.031,1.773],[u,2.734,1.773],.058,cedar)
    rod([u,2.671,1.773],[u,2.739,.04],.048,cedar)
  }
  rod([.23,2.69,1.769],[w-.23,2.69,1.769],.048,cedar)
  vine(m,p,[.23,2.689,1.813],[w-.23,2.689,1.813],95157)
  vine(m,p,[w-.22,.783,1.773],[w-.22,2.687,1.773],98178)
  const left=w*.245,right=w*.755
  block(left-.053,1.898,right-left+.106,.766,1.878,cedar,1.623)
  ctx.tile(s,'sign0',p(left,1.945,1.884),p(right,1.945,1.884),p(right,2.631,1.884),p(left,2.631,1.884))
  kit.flowers(F,.182,.053,1.722,1.175,0xd92b4d)
  kit.flowers(F,w-1.521,.053,1.722,1.241,0xdc2f6e)
  kit.stairs(F,w*.365,.044,1.303,2.131)
  fan(2.033,.059,1.202)
  fan(5.847,.057,1.321)
  easel(F,5.092,.074,1.646,.854,1.245,'printer',-.29)
}

// A row of prints and books fills the opening immediately after the
// gallery jump. Keep the elevated race deck clear on both sides.
export function court(ctx,kit){
  const a=point(ctx.line,400,12),b=point(ctx.line,385,12)
  const F=kit.end(ctx,392,[a.x,a.z],[b.x,b.z],58.84,5.26)
  F.s=392;F.kit=kit
  tiledCourt(F)
  const verge=(a,b,side,y)=>{
    const A=point(ctx.line,side<0?a:b,side*7.9),B=point(ctx.line,side<0?b:a,side*7.9)
    const G=kit.end(ctx,(a+b)*.5,[A.x,A.z],[B.x,B.z],y,3.4)
    const {w,block}=G
    kit.landing(G,.032,.036,w-.069,4.126)
    for(const u of [.085,w-1.368]){
      block(u,.021,1.282,.316,4.071,0x9b5438,3.259)
      block(u-.028,.326,1.338,.093,4.117,0xe0a16b,3.211)
      kit.agave(G,u+.645,.435,3.634,.809)
    }
    kit.wallRail(G,.11,.054,4.007,w-.224,iron,.798)
    return G
  }
  const G=verge(379.46,383.81,-1,59.854)
  kit.cycle(G,.86,.065,2.972,0xf9ba38,.849)
  G.fan(2.835,.069,3.392)
  const J=verge(383.84,389.71,-1,59.32)
  J.fan(4.233,.073,3.463)
  J.fan(3.327,.073,3.41)
  kit.flowers(J,1.38,.05,3.802,3.069,0xe42d3e)
  const K=verge(379.94,384.845,1,59.833)
  kit.flowers(K,1.418,.05,3.684,1.995,0xdd2876)
}

function signboard(F){
  const {kit,p,ctx,w,H,s,block,art,face}=F,base=H-3.28
  face('boards',-.035,-1.138,w+.07,H+1.126,.018,0x316b55)
  block(.085,base-.058,w-.17,3.243,.094,cream)
  ctx.tile(s,'passage',p(.198,base+.057,.131),p(w-.198,base+.057,.131),
    p(w-.198,H-.187,.131),p(.198,H-.187,.131))
  for(let i=0;i<3;i++){
    const x=(i+.5)*w/3
    kit.sash(F,x,base-2.139,1.189,1.685,i)
    art('shop'+(i+2),x-.901,.035,1.802,2.224,.078)
  }
  kit.balcony(F,.157,base-2.505,w-.314,iron,true)
  kit.landing(F,.035,.027,w-.079,1.425)
  kit.flowers(F,.327,.059,1.144,w-.816,0xef245f)
}

export function artists(on){
  on([56.64,-332.66],3,395,58.799,workshop)
  on([37.98,-398.26],2,440,55.147,signboard)
}
