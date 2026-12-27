import {Part, v, turn} from './geometry.js'
import {ink, carbon, rubber, iron, chalk, accent, stripe, seam,
  cloth, bib, number, backhand, emblem, yoke, trim, panel, mint, armFlash, legFlash} from './surface.js'

const {cos,sin,abs,PI}=Math
const sides=[-1,1]

export const KITS=[
  {name:'Salitre',zh:'海鹽',colors:['#0b1c35','#ff4c30','#fff9ea']},
  {name:'Marea',zh:'潮汐',colors:['#14ddcb','#122a4d','#fddd49']},
  {name:'Faro',zh:'燈塔',colors:['#fddd49','#251d40','#ff4c30']}
]

// Parametric fabric tubes let colour bands and printed details follow folds.
// Height runs from one joint (0) to the next (1).
function clothBand(p, color, shape, from, to, rows=4, columns=18) {
  p.sheet(color,columns,rows,(u,t)=>shape(turn*u,from+(to-from)*t),{closed:true})
}

function knit(angle,h,w,d,folds=1) {
  const gather=folds*(.044*sin(59*h+3*sin(angle*2))+.018*sin(36*h+angle*3))
  const p=v(sin(angle)*w*(1+gather), h, cos(angle)*d*(1+gather))
  p.shade=1+gather*2.6
  return p
}

// A wheel: the tyre, and the hub in the second colour.
export function crest(p,outer,inner,project){
  function crescent(color,radius,width){
    p.sheet(color,2,29,(u,t)=>{
      const r=radius-width*(1-u),a=2*PI*t
      return project(r*(cos(a)+.12*sin(a)),r*sin(a))
    })
  }
  crescent(outer,1,.264)
  crescent(inner,.42,.3)
}

// A small forward-slanted stencil follows the folds above the bib.
export function racePrint(p,color,project,text='JOGARENA') {
  const glyphs={
    J:['0011','0011','0011','1011','1111'],
    G:['1111','1000','1011','1001','1111'],
    N:['1001','1101','1111','1011','1001'],
    O:['1111','1001','1001','1001','1111'],
    A:['1111','1001','1111','1001','1001'],
    E:['1111','1000','1110','1000','1111'],
    R:['1110','1001','1110','1010','1001']
  }
  const advance=text.length*5
  for(let i=0;i<text.length;i++){
    glyphs[text[i]].forEach((row,j)=>{
      for(let n=0;n<4;n++){
        if(row[n]!=='1')continue
        const start=n
        while(row[n+1]==='1')n++
        const x=i*5+start,w=n-start+1
        p.sheet(color,2,1,(u,t)=>project((x+u*w+(4-j+t)*.17)/advance,(4-j+t)/5))
      }
    })
  }
}

// Slanted bib numerals projected onto a curved garment or shell.
export function raceNumber(p,color,project) {
  function stroke(x,y,w,h,slant=0) {
    p.sheet(color,5,6,(u,t)=>{
      const py=y+t*h, px=x+u*w+t*slant
      return project(px+(py-.5)*.12,py)
    })
  }
  stroke(.155,0,.165,1)
  stroke(.024,.703,.16,.16,.04)
  stroke(.441,.822,.535,.178)
  stroke(.487,0,.18,.84,.302)
}

export function jersey(parent,material) {
  const p=new Part()
  function shape(a,h,offset=0) {
    const shoulders=Math.max(0,1-abs(.895-h)*3)
    const w=.143+.054*shoulders+.008*h+offset
    const d=.112+.02*shoulders+offset
    const point=knit(a,h,w,d,Math.max(.14,1.26-h*2.2))
    point.z+=.023*sin(PI*h)-.01
    return point
  }
  clothBand(p,cloth,shape,-.09,.025)
  clothBand(p,seam,shape,.025,.062)
  clothBand(p,yoke,shape,.062,.226,7)
  clothBand(p,ink,shape,.226,.259,2)
  clothBand(p,bib,shape,.259,.875,14,32)
  clothBand(p,yoke,shape,.875,1.005,5,32)
  p.sheet(yoke,32,1,(u,t)=>t===0?shape(turn*u,1.005):v(.149*sin(turn*u),1.06,.088*cos(turn*u)-.01),{closed:true})
  p.loft(yoke,[[1.06,.149,.088,-.01],[1.107,.069,.064],[1.1,.005,.005]],32)
  p.loft(ink,[[1.046,.088,.083],[1.09,.082,.083],[1.125,.071,.074],[1.14,.004,.004]],20)
  // The back carries the number. The front carries the team crest.
  raceNumber(p,number,(x,y)=>shape((x-.5)*1.34,.355+y*.398,.004))
  racePrint(p,number,(x,y)=>shape((x-.5)*1.3,.784+y*.055,.005))
  crest(p,emblem,accent,(x,y)=>shape(PI+x*.56,.587+y*.173,.006))
  for(const side of sides){
    for(let i=0;i<2;i++) {
      p.sheet(i===0?accent:number,4,16,(u,t)=>shape(side*(1.55+.26*i-t*.505+(u-.5)*.16),.261+t*.594,.004),
        {reverse:side<0})
    }
  }
  return p.mesh(parent,material,'Number 17')
}

export function hips(parent,material) {
  const p=new Part()
  p.loft(cloth,[[-.102,.008,.008],[-.09,.135,.09],[-.028,.164,.126,.015],[.039,.156,.11],[.061,.135,.099],[.061,.012,.014]])
  p.loft(ink,[[.004,.16,.12],[.046,.16,.12],[.049,.145,.106]])
  p.box(accent,v(0,.025,.118),.072,.029,.008)
  return p.mesh(parent,material,'Waist')
}

export function upperArm(parent,material) {
  const p=new Part()
  const shape=(a,h)=>knit(a,h,.084-h*.023,.087-h*.025,.84)
  p.loft(trim,[[-.156,.001],[-.144,.046],[-.087,.069],[.035,.084]])
  clothBand(p,trim,shape,.025,.24,5)
  clothBand(p,ink,shape,.24,.31,3)
  clothBand(p,armFlash,shape,.31,.68,8)
  clothBand(p,cloth,shape,.68,1,6)
  p.loft(ink,[[.793,.067],[.845,.07],[.995,.069],[1.121,.052],[1.181,.02],[1.18,.002]])
  return p.mesh(parent,material,'Elbow guard')
}

// In a wide helmet view the near plane can cut through the upper arm.
// Continue the elbow pad past the edge of the lens in this view only.
export function elbowPad(parent,material) {
  const p=new Part()
  p.loft(ink,[[-.06,.015],[-.041,.049],[0,.063],[.11,.068],[.28,.072],[1,.081]])
  p.loft(cloth,[[.268,.073],[.312,.073],[.336,.0725]])
  p.loft(panel,[[.346,.074],[.765,.081]])
  const pad=p.mesh(parent,material,'Near elbow guard')
  pad.castShadow=false
  return pad
}

export function sleeve(parent,material,side) {
  const p=new Part()
  function shape(a,h,offset=0) {
    const r=.062-.026*h+.007*sin(h*PI*1.35)+offset
    return knit(a,h,r*.927,r,Math.max(.12,.96-h))
  }
  clothBand(p,ink,shape,-.05,.091)
  clothBand(p,trim,shape,.091,.383,11)
  clothBand(p,seam,shape,.383,.417,2)
  clothBand(p,panel,shape,.417,.78,12)
  clothBand(p,cloth,shape,.78,.876,4)
  // The elbow and wrist can rotate independently, so only print on
  // the outward face of the forearm between the side seams.
  crest(p,emblem,mint,(x,y)=>shape(x*.64,.59+y*.106,.0024))
  for(const s of sides) {
    p.sheet(s===side?ink:seam,3,24,(u,t)=>shape(s*1.256+u*.073,t*.646+.115,.0014))
  }
  p.loft(ink,[[.835,.037],[.868,.039],[.987,.037],[1.039,.036],[1.06,.005]])
  p.loft(accent,[[.869,.0392],[.888,.0392]])
  p.loft(ink,[[.895,.0393],[.909,.041],[.98,.0396],[.986,.0371]])
  p.sheet(iron,8,2,(u,t)=>v(.0414*sin((u-.5)*.86),.916+t*.045,.0414*cos((u-.5)*.86)))
  for(let i=0;i<5;i++){
    const x=.131*(i-2)
    p.sheet(i===0?mint:chalk,1,1,(u,t)=>v(.0417*sin(x+u*.049),.921+t*.035,.0417*cos(x+u*.049)))
  }
  return p.mesh(parent,material,'Jersey sleeve')
}

export function glove(parent,material,side) {
  const p=new Part()
  const point=(x,y,z)=>v(x*side,y,z)
  // The origin of the glove is the centre of the grip.
  p.oval(ink,point(0,.012,.03),.05,.026,.052,[-.49,0,0])
  p.oval(backhand,point(0,.027,.026),.052,.026,.06,[-.43,0,.12*side],18)
  p.oval(backhand,point(.001,.044,.061),.039,.027,.036,[-.3,0,.1*side])
  p.tube(ink,[point(-.028,.018,.058),point(-.043,.006,.021),point(-.053,-.01,.003),point(-.042,-.015,-.019)],.014,12,8)
  p.oval(seam,point(-.04,.014,.033),.017,.018,.032,[-.59,-side*.27,0])
  // Three fingers close around the grip, with one covering the brake.
  for(let i=0;i<3;i++){
    const x=-.011+i*.021, span=i===2?.023:.029
    const finger=[point(x,.034,.015),point(x,.027,-.009),point(x,.011,-span),point(x,-.01,-.026),point(x,-.018,-.01)]
    p.tube(i===2?seam:cloth,finger.slice(0,3),.0118-i*.00058,7,8)
    p.tube(ink,[finger[2],finger[3],finger[4],point(x,-.018,.007)],.0122-i*.00058,7,7)
    p.oval(ink,finger[2],.012,.012,.012,undefined,8)
    p.oval(ink,point(x,.031,.006),.013,.013,.022,[-.34,0,0],9)
    p.oval(i===2?stripe:cloth,point(x,.039,.007),.009,.005,.012,[-.34,0,0],8)
    for(let j=0;j<2;j++){
      p.rod(j===1?ink:accent,point(x-.006,.038-.002*j,-.008-.003*j),point(x+.006,.038-.002*j,-.008-.003*j),.0015,.0015,5)
    }
  }
  p.tube(cloth,[point(-.029,.031,.016),point(-.036,.026,-.019),point(-.039,.014,-.04)],.0128,8,10)
  p.oval(ink,point(-.031,.035,.002),.013,.012,.02,[-.31,-side*.15,0],12)
  p.rod(stripe,point(-.041,.033,-.014),point(-.043,.019,-.037),.004,.003,6)
  // Woven crest follows the knuckle arc. Use the same reading direction
  // on both gloves so the imprint can be read from the helmet.
  crest(p,emblem,mint,(u,t)=>{
    const x=u*.019,z=.021-.017*t
    const y=.057+.386*(z-.026)-5.7*x*x-4.9*(z-.027)**2
    return v(x,y+side*x*.093,z)
  })
  const hand=p.mesh(parent,material,'Brake glove')
  const finger=new Part()
  finger.oval(cloth,v(),.013,.013,.013,undefined,9)
  finger.tube(cloth,[v(),point(-.002,-.007,-.012),point(.002,-.026,-.031)],.0128,6,9)
  finger.rod(stripe,point(-.008,.0052,-.01),point(.006,.0052,-.01),.002,.002,6)
  finger.tube(ink,[point(.002,-.024,-.031),point(.005,-.035,-.043),point(.006,-.046,-.035)],.0129,8,7)
  const index=finger.mesh(hand,material,'Brake finger')
  index.position.copy(point(-.039,.014,-.04))
  return {hand,brakeFinger:index}
}

export function thigh(parent,material,side) {
  const p=new Part()
  const shape=(a,h,offset=0)=>knit(a,h,.095-h*.029+offset,.109-h*.032+offset,.85)
  clothBand(p,legFlash,shape,-.037,.708,18)
  clothBand(p,ink,shape,.708,1,9)
  p.sheet(cloth,18,2,(u,t)=>{
    const point=shape(turn*u,-.037)
    return point.multiplyScalar(t).add(v(0,-.126*(1-t)))
  },{closed:true})
  p.sheet(ink,6,14,(u,t)=>shape(-side*1.45+(u-.5)*.7,t*.52+.06,.003))
  for(let i=0;i<3;i++) p.sheet(i?accent:chalk,6,3,(u,t)=>shape(-side*1.45+(u-.5)*.68,.39+i*.058+t*.032+u*.024,.004))
  return p.mesh(parent,material,'Riding pants')
}

export function shin(parent,material) {
  const p=new Part()
  const shape=(a,h)=>knit(a,h,.058-h*.021,.069-h*.026,.51)
  clothBand(p,cloth,shape,.17,.78,15)
  p.loft(ink,[[-.146,.001],[-.11,.047,.061],[-.045,.074,.074],[.088,.072,.08],[.29,.059,.068],[.332,.052,.057]])
  p.loft(carbon,[[-.109,.008,.025,.044],[-.04,.064,.051,.043],[.068,.065,.042,.056],[.239,.032,.019,.063],[.255,.006,.004,.065]])
  p.loft(rubber,[[.249,.06,.074],[.266,.06,.073],[.297,.059,.07]])
  p.loft(ink,[[.734,.048,.05],[.791,.046,.048],[1.054,.038,.038]])
  p.loft(accent,[[.801,.0463,.0484],[.856,.046,.048]])
  return p.mesh(parent,material,'Knee guard')
}

export function boot(parent,material) {
  const p=new Part()
  const rounded=(pt,a)=>{
    pt.x*=1+.26*cos(a)**2
    if(pt.z<0) pt.x*=1.08
  }
  p.loft(rubber,[[.01,.002,.002],[.01,.048,.127,.029],[.021,.054,.139,.029],[.032,.054,.139,.029]],18,rounded)
  p.loft(0xc1a583,[[.032,.054,.139,.029],[.04,.055,.138,.029],[.046,.054,.137,.029]],18,rounded)
  p.loft(carbon,[[.046,.054,.137,.029],[.063,.054,.136,.03],[.076,.051,.123,.038],[.102,.047,.074,.075],[.122,.046,.054,.094],[.122,.001,.001,.094]],18,rounded)
  for(const s of sides) p.rod(accent,v(.053*s,.047,.008),v(.048*s,.088,.067),.01,.012,5)
  for(let i=0;i<4;i++) {
    const y=.077+i*.008,z=-.05+i*.02
    p.rod(i===3?accent:iron,v(-.031,y,z),v(.031,y+.004,z+.008),.004,.004,5)
  }
  return p.mesh(parent,material,'Flat shoe')
}
