import {ways} from '../../data/district.js'
import {mix} from '../../math.js'
import {tint} from '../../mesh.js'
import {ground} from '../../ground.js'

const cream=0xffefd0,steel=0x29454e,teal=0x157d83,navy=0x205678,vermilion=0xd14b37
const tile=[0x0c8d98,0x183e6b,0xf1ae2d,0xe95339,0x48999f,0xc7e6df]

// The stair landings on the opposite side of Urriola are a useful cue
// for the blind turn. Use the real first leg of Escalera Apolo for both
// their alignment and the limits of the houses stepping up beside it.
function apolo(ctx,kit){
  const way=ways.find(w=>w.name==='Escalera Apolo')
  const [a,b]=way.pts.slice(-2)
  const [x,,z]=b,[u,,v]=a
  const F=kit.end(ctx,567,[x,z],[x+z-v,z+u-x],ground(ctx.line,x,z),8)
  const {m,p,block,rod,fan,w}=F
  const half=1.378
  function flight(y,f,n,run){
    const step=.156
    for(let i=0;i<n;i++){
      const left=-half+.012,h=y+step*i,t=-f-run*i
      block(left,-.74,2*(half-.012),h+.756+step,t,0xc4b4a3,t-run)
      for(let j=0;j<8;j++){
        const s=left+j*(half-.012)*.25,e=s+(half-.012)*.25
        const c=tile[(i+j*3+(j>>1))%6]
        m.quad(p(s,h,t+.007),p(e,h,t+.007),p(e,h+step,t+.007),p(s,h+step,t+.007),c)
      }
    }
    for(const d of [-1,1]){
      const l=d*(half-.046)
      for(const i of [0,n/2,n])rod([l,y+step*i,-f-run*i],[l,y+step*i+.936,-f-run*i],.037,navy)
      for(const h of [.346,.921])rod([l,y+h,-f],[l,y+h+n*step,-f-run*n],.036,navy)
    }
    return y+n*step
  }
  const low=.116
  block(-half,-.44,half*2,low+.44,.04,0xd2bda0,-1.26)
  const middle=flight(low,1.201,6,.363)
  block(-half,-.631,half*2,middle+.647,-3.377,0xc3b89e,-7.74)
  ctx.tile(567,'rose',p(-1.237,middle+.031,-4.562),p(1.237,middle+.031,-4.562),
    p(1.237,middle+.031,-7.036),p(-1.237,middle+.031,-7.036))
  const crown=flight(middle,7.74,6,.36)
  block(-half,-.84,half*2,crown+.856,-9.89,0xd6c4b0,-w)
  for(const d of [-1,1]){
    const l=d*(half-.046)
    for(const h of [.345,.921])rod([l,middle+h,-3.377],[l,middle+h,-7.74],.032,navy)
    for(const t of [-10,-12.5,-w])rod([l,crown,t],[l,crown+.941,t],.03,navy)
    rod([l,crown+.927,-10],[l,crown+.927,-w],.034,navy)
  }
  fan(-.54,middle+.02,-3.821)
  fan(.45,middle+.02,-4.226)
  fan(.197,crown+.047,-10.517)
  // These supplementary narrow plots stop at the surveyed stair and
  // secondary carriageway. Their terraces meet the uphill retaining wall.
  function frame(l,r,y,f,H){
    const A=p(l,y,-f),B=p(r,y,-f)
    const G=kit.end(ctx,567,[A[0],A[2]],[B[0],B[2]],A[1],H)
    G.kit=kit;G.s=567
    return G
  }
  function dwelling(l,r,y,f,n,d,c,sign){
    const H=n*3.021,G=frame(l,r,y,f,H)
    const {w,p,m}=G,roof=n===2?0xb66b53:0xacaaa3
    G.face('sheet',0,-.14,w,H+.14,0,c)
    G.face('stone',0,-3.01,w,2.89,0,0xada292)
    for(const a of [0,w])m.face('sheet',p(a,-3,0),p(a,-3,-d),p(a,H+.588,-d),p(a,H,0),tint(c,.82),0,0,d,H+3)
    G.face('sheet',0,-3,w,H+3.58,-d,tint(c,.64))
    m.face('roof',p(-.114,H,.212),p(w+.114,H,.212),p(w+.114,H+.594,-d-.141),p(-.114,H+.594,-d-.141),roof,0,0,w,d)
    kit.landing(G,0,0,w,1.316)
    facade(G,n,c,sign,false)
    for(const a of [0,w]){
      for(let j=0;j<n;j++){
        const y=j*3.021+.674,x=a===0?-.041:w+.041
        for(let i=0;i<2;i++){
          const z=-1.237-i*(d-2.474)
          G.q.quad(p(x,y,z-.6),p(x,y,z+.6),p(x,y+1.585,z+.6),p(x,y+1.585,z-.6),0xffffff,ctx.art['w'+(j+1)])
        }
      }
    }
    return G
  }
  const A=dwelling(-14.01,-8.11,3.487,8.694,2,5.74,0xa74135,11)
  const B=dwelling(-8.073,-1.673,2.149,7.81,3,6.902,0x2c8293,23)
  const C=dwelling(2.431,9.067,.637,4.258,2,6.638,0xeda52e,5)
  kit.landing(A,.041,.024,A.w-.086,2.761)
  kit.wallRail(A,.061,.027,2.713,A.w-.122,navy)
  kit.flowers(A,.282,.022,2.252,3.744,0xf2336b)
  kit.landing(B,.012,.017,B.w-.024,3.516)
  kit.wallRail(B,.043,.024,3.433,B.w-.088,teal)
  kit.umbrella(B,1.931,.036,1.897,1.416,vermilion)
  kit.flowers(B,3.667,.026,3.113,2.277,0xf53377)
  B.fan(3.249,.043,2.345)
  B.fan(4.021,.023,1.735)
  kit.wallRail(C,.051,.015,1.219,2.021,steel)
  kit.stairs(C,2.365,0,1.819,1.311)
  kit.flowers(C,.314,.026,.978,1.573,0xef2251)
  C.fan(5.283,.019,.811)
  // Handrails beside the first flight, flowerbeds and retaining walls.
  const garden=frame(-6.83,-1.55,1.153,4.261,1.42)
  kit.landing(garden,.011,0,garden.w-.022,1.223)
  for(let i=0;i<6;i++)kit.agave(garden,.488+i*.856,.037,.63,i%2?.732:.949)
  const stall=frame(2.974,10.771,.187,2.591,2.6)
  kit.landing(stall,.054,.021,stall.w-.113,1.754)
  kit.flowers(stall,4.874,.029,1.404,2.365,0xe92566)
  kit.cycle(stall,1.261,.033,1.334,navy,.957)
  stall.fan(3.116,.052,.757)
  stall.fan(3.892,.052,.994)
  kit.stairs(stall,.035,.018,1.167,1.724)
  // A stepped stone kerb on Urriola. Its offset follows the separate
  // carriageway, behind the parking rather than behind the race gates.
  for(let i=0;i<4;i++){
    const l=-22.5+i*3.21,y=4.42-i*.73
    const G=frame(l,l+3.19,y,8.512-i*.687,1.68)
    kit.landing(G,.023,.033,3.164,1.154)
    G.block(.014,.041,3.176,.111,1.217,0xad9a84,1.026)
    for(let j=0;j<3;j++)kit.agave(G,.551+j*1.042,.077,.543,j%2?.691:.9)
    if(i===1||i===2)kit.wallRail(G,.028,.027,1.12,3.144,steel,.871)
  }
  const post=p(-1.663,.064,-.188),tip=p(-1.69,6.651,-.259)
  m.rod(post,tip,.093,0x71543a,7,true,.065)
  for(const y of [6.397,5.954]){
    m.rod(p(-2.42,y,-.277),p(-.93,y,-.278),.046,steel,5)
    let last=p(-2.006,y,-.277)
    for(let i=1;i<=8;i++){
      const t=i/8,next=p(mix(-2.006,7.85,t),mix(y,5.627,t)-.62*Math.sin(t*Math.PI),mix(-.277,-4.244,t))
      m.rod(last,next,.013,steel,4);last=next
    }
  }
}

// Bright houses between the stair landings. Some overlook an occupied
// terrace and some have a glazed shop beneath a pair of sash windows.
function facade(F,n,c,shop,render=true){
  const {w,H,kit,block,face,art}=F,step=H/n
  const cols=Math.max(2,Math.round(w/2.131)),bay=w/cols
  if(render){
    face('boards',-.022,-1.716,w+.044,H+1.712,.029,c)
    face('stone',-.022,-2.74,w+.044,2.86,.042,0xb9b5ab)
  }
  for(let j=0;j<n;j++){
    const v=step*j
    block(.016,v+step-.155,w-.036,.149,.174,cream)
    for(let k=0;k<cols;k++){
      const u=bay*(k+.5)
      if(!j&&shop!=null){
        art('shop'+((k+shop)%6),u-bay*.416,.077,bay*.832,step-.708,.081)
      }else{
        const h=j===1?.567:.734
        kit.sash(F,u,v+h,Math.min(1.179,bay*.542),step-h-.51,k+j,cream)
        if(j>0&&k+j===2)art('flowers',u-.573,v+h-.045,1.146,.877,.264)
      }
    }
  }
  if(shop!=null){
    const l=Math.min(w*.74,4.416)
    block(w*.5-l*.5-.063,step-.711,l+.126,.637,.217,cream)
    art('name'+shop,(w-l)*.5,step-.66,l,.549,.228)
  }
  for(const x of [.036,w-.152])block(x,-.064,.116,H+.064,.131,cream)
  if(n>1)kit.balcony(F,w*.136,step+.079,w*.735,steel,n===3)
  if(n>2)kit.drying(F,w*.272,H-.571,w*.493,1.072,Math.floor(w))
}

function overlook(F){
  const {w,kit}=F
  facade(F,2,0x427968)
  kit.landing(F,.055,.153,w-.111,1.223)
  kit.wallRail(F,.079,.154,1.183,w-.157,steel)
  kit.flowers(F,.271,.172,.911,w*.421,0xc71051)
  kit.flowers(F,w*.616,.172,.911,w*.339,0xe42b74)
}

function amber(F){
  const {face,w,H,kit,block}=F
  face('render',-.036,-2.67,w+.073,H+2.665,.032,0xeab879)
  for(let j=0;j<4;j++){
    const y=j*H/4
    block(.021,y-.092,w-.047,.15,.199,cream)
    for(let i=0;i<4;i++){
      const x=(i+.5)*w/4
      kit.sash(F,x,y+.713,1.15,1.97,2*j+i,cream)
      block(x-.774,y+2.781,1.549,.13,.191,cream)
    }
  }
  kit.balcony(F,.519,H*.25+.051,w-1.038,steel,true)
  kit.balcony(F,w*.263,H*.5+.063,w*.471,steel,false)
  block(0,H-.265,w,.267,.309,cream)
}

export function fischer(ctx,kit,on){
  apolo(ctx,kit)
  on([87.6,-406.01],2,531,52.147,overlook)
  on([82.84,-420.27],2,542,49.71,F=>facade(F,2,0xd87c58))
  on([82.84,-420.27],1,547,49.71,F=>facade(F,2,0xd87c58))
  on([83.19,-427.25],1,553,48.215,F=>facade(F,3,navy))
  on([83.19,-427.25],2,549,48.215,F=>facade(F,3,navy))
  on(231980614,2,553,45.931,amber)
  on(231980614,1,547,45.931,amber)
}
