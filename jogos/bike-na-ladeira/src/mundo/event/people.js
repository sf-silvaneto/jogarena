import {Actor,SHIRT,PANTS,SKIN,CAP,HAIR,SHOE,SHIN,SLEEVE,WRIST,LENS,HEAD,VISOR,SHADES,LOCK,TAIL,BEARD,FLY,FACE,TEE,NOTE,CUE} from './actor.js'
import {navy,cream,red,black,steel,both,slice} from './signs.js'
import {clamp,mix} from '../math.js'

const ink=0x15161b

// Detail 0 for distant heads and gestures, 1 for the middle rows, 2 for
// faces and clothing by the rail and 3 for the two officials in the hut.
function head(m,q,crew,rail){
  const n=[4,6,9,14][q]
  m.push([0,1.463,.091],0,rail?-.37:.062)
  m.part=HEAD
  if(q===0){
    m.loft(SKIN,[[0,.069,.077,0,0,.45],[.207,.118,.123,0,.017]],4,false)
    m.loft(HAIR,[[.196,.13,.133,0,.008],[.305,.084,.087]],4)
    m.part=VISOR
    m.quad(CAP,[-.115,.208,.227],[.115,.208,.227],[.117,.236,-.026],[-.117,.236,-.026])
    m.part=0
    m.pop()
    return
  }
  m.loft(SKIN,[[-.014,.074,.077,0,-.018,.53],[.116,.065,.07,0,-.019,.71]],n,false)
  const face=q>1?[
    [.074,.044,.049,0,.056,.48],[.097,.068,.075,0,.036,.8],[.152,.088,.102,0,.018,1],
    [.224,.092,.103,0,.008,.87],[.259,.058,.065,0,.006,.68]
  ]:[
    [.068,.05,.065,0,.042,.43],[.169,.101,.111,0,.012],[.252,.071,.081,0,.011,.71]
  ]
  m.wrap(SKIN,face,[0,8,12,16][q],FACE)
  m.part=HEAD
  // Follow the brow with a slightly off-centre parting. At the hairline
  // the front ring stands proud of the forehead to avoid a jagged fringe.
  m.loft(HAIR,q>1?[
    [.104,.075,.072,0,-.035,.53],[.228,.099,.116,0,.004,.91],
    [.261,.095,.109,-.004,.005],[.294,.061,.075,-.006,.01,.83]
  ]:[[.109,.076,.071,0,-.034,.53],[.228,.103,.12,0,.004],[.29,.065,.08,0,.013]],n)
  if(q>1){
    // Ears, a projecting nose and brows give the face a profile in passing.
    m.loft(SKIN,[[.137,.019,.017,0,.114,.51],[.15,.017,.022,0,.112],[.193,.01,.01,0,.11]],6)
    for(const i of both){
      m.oval(SKIN,[i*.088,.159,.003],.014,.032,.018,6)
      m.rod(HAIR,[i*.086,.222,.027],[i*.087,.154,.028],.012,.005,6,false)
    }
    m.part=BEARD
    m.loft(HAIR,[[.059,.033,.043,0,.054,.48],[.084,.067,.077,0,.039,.81],[.105,.078,.086,0,.029]],n)
    m.rod(HAIR,[-.023,.131,.118],[.023,.131,.118],.005,.005,5)
    m.part=SHADES
    for(const i of both){
      m.push([i*.044,.171,.114],i*.366,-.13)
      m.oval(ink,[0,0,0],.049,.028,.013,7)
      m.loft(LENS,[[-.024,.019,.006,0,.005,.37],[0,.046,.013,0,.003],[.024,.024,.006,0,.004,1.84]],7)
      m.quad(0xb2d5d6,[-.027,.008,.015],[.016,.012,.015],[.016,.014,.015],[-.027,.011,.015])
      m.pop()
      m.rod(ink,[i*.079,.181,.096],[i*.095,.179,-.012],.005,.004,4)
    }
    m.rod(ink,[-.025,.184,.121],[.025,.184,.121],.006,.006,4)
  }else{
    // A few angled facets keep expressions legible behind the front row.
    for(const i of both){
      m.push([i*.044,.18,.103],i*.54)
      m.part=SHADES
      m.quad(LENS,[-.042,-.032,.018],[.042,-.032,.018],[.05,.021,.018],[-.05,.021,.018],'blank',.32,1.16)
      m.pop()
    }
    m.part=HEAD
    m.rod(SKIN,[0,.18,.107],[0,.14,.123],.011,.021,4,true)
    m.part=SHADES
    m.quad(ink,[-.017,.167,.131],[.017,.167,.131],[.017,.187,.131],[-.017,.187,.131])
  }
  m.part=TAIL
  m.loft(HAIR,[[-.175,.031,.028,.04,-.174,.67],[.09,.062,.057,.018,-.131,.83],[.224,.042,.044,0,-.088]],n-1)
  m.part=LOCK
  for(const i of both){
    const rows=[[-.089,.012,.018,i*.116,.098,.61],[.04,.035,.065,i*.108,.009,.81],
      [.196,.029,.079,i*.088,-.015]]
    if(q===1)rows[2]=[.248,.032,.079,i*.072,-.013]
    else rows.push([.267,.026,.054,i*.052,-.012])
    m.loft(HAIR,rows,q===1?4:6,false)
  }
  m.part=VISOR
  m.loft(CAP,[[.214,.112,.121,0,.011,.7],[.276,.107,.11,0,.01],[.309,.068,.065,0,.017]],n)
  m.loft(CAP,[[.201,.099,.074,0,.129,.43],[.213,.097,.07,0,.129,.89]],n)
  if(q>1){
    m.rod(CAP,[0,.307,.011],[0,.316,.011],.014,.011,6)
    m.quad(0xffffff,[-.024,.226,.137],[.024,.226,.137],[.024,.273,.123],[-.024,.273,.123],'crest')
  }
  if(crew){
    m.part=HEAD
    for(const i of both){
      m.oval(0x262524,[i*.102,.158,.003],.026,.054,.049,10)
      m.oval(0x514f4d,[i*.12,.158,.003],.012,.037,.038,9)
      m.rod(ink,[i*.111,.189,.003],[i*.097,.297,.009],.012,.012,6)
      m.rod(ink,[i*.097,.297,.009],[0,.326,.008],.012,.013,6)
    }
    m.rod(ink,[.113,.15,.026],[.095,.104,.147],.005,.005,6)
    m.rod(ink,[.095,.104,.147],[.033,.108,.16],.005,.006,6)
    m.oval(black,[.022,.111,.161],.017,.012,.012,8)
  }
  m.part=0
  m.pop()
}

function legs(m,q,sitting){
  const n=[3,5,7,10][q]
  for(const side of both){
    const x=.145*side,z=side*.068
    if(sitting){
      m.rod(PANTS,[side*.091,.88,0],[side*.142,.84,.408],.109,.089,n)
      m.rod(SHIN,[side*.142,.84,.408],[side*.148,.451,.423],.076,.057,n)
      m.push([side*.148,.362,.421],side*.13,.103)
    }else{
      if(q>1){
        m.loft(SHIN,[[.057,.052,.057,x,z,.36],[.286,.074,.072,x,z*.58,.83],
          [.479,.078,.086,.121*side,.043,.87],[.567,.075,.083,.12*side,.023,.73]],n,false)
        m.loft(PANTS,[[.464,.09,.096,.126*side,.029,.59],[.677,.106,.108,.109*side,.007],
          [.81,.116,.13,.091*side,-.015,.92],[.912,.094,.09,.083*side,-.019,.43]],n)
      }else{
        m.loft(SHIN,[[q?.04:0,.061,.062,x,z,.34],[.543,.082,.09,.128*side,.041]],n,false)
        m.loft(PANTS,[[.468,.091,.097,.124*side,.041,.86],[.921,.115,.128,.087*side,-.012,.72]],n,false)
      }
      if(!q)continue
      m.push([x,-.014,z],side*.21)
    }
    if(q===0)m.rod(SHOE,[0,.041,-.04],[0,.041,.175],.067,.044,3)
    else m.loft(SHOE,[[0,.073,.148,0,.044,.39],[.066,.066,.143,0,.046],[.128,.056,.078,0,-.009,.79]],n)
    if(q>1){
      m.loft(0xccc4b6,[[0,.073,.152,0,.044,.48],[.022,.071,.151,0,.044,.71]],n)
      if(q===3){
        for(const z of [.049,.075,.101])m.box(cream,[0,.123-z*.46,z],.067,.007,.009)
        m.rod(0xdcd6cc,[0,.105,0],[0,.172,0],.061,.058,9)
      }
    }
    m.pop()
  }
}

function body(m,q,marshal,crew){
  if(!q){
    m.loft(SHIRT,[[.823,.24,.168,0,-.008,.67],[1.347,.26,.169,0,.063],[1.49,.133,.105,0,.073,.84]],4,false)
    if(marshal)m.loft(cream,[[1.105,.261,.18,0,.036],[1.172,.263,.181,0,.041]],4,false)
    return
  }
  const n=[4,6,9,13][q]
  const rows=q===1?[[.823,.246,.168,0,-.008,.67],[1.337,.256,.157,0,.059],[1.499,.124,.099,0,.074,.83]]:[
    [.814,.225,.156,0,-.021,.63],[.9,.215,.153,-.006,-.019,.89],
    [.934,.207,.146,.002,-.009,.81],[1.133,.183,.134,0,.015,.92],
    [1.354,.227,.142,0,.049],[1.458,.213,.097,0,.066,.93],[1.491,.088,.089,0,.076,.69]
  ]
  if(marshal||crew)m.loft(SHIRT,rows,n)
  else m.wrap(SHIRT,rows,n+1,TEE)
  if(q>1){
    m.rod(SHIRT,[0,1.476,.077],[0,1.493,.077],.095,.092,9)
    if(crew||marshal)m.quad(0xffffff,[.048,1.294,.193],[.132,1.294,.158],[.132,1.323,.16],[.048,1.323,.195],crew?'crew':'event')
  }
  if(crew||marshal){
    if(marshal){
      // Reflective silver bands with a dark lower edge and hi-vis tabard.
      for(const y of [.969,1.088]){
        const r=q===1?.261:.211-(y-.969)*.135
        m.loft(0xe3e3cb,[[y,r+.009,q===1?.185:.151,0,y-1>.01?.014:.002,.49],
          [y+.057,r+.006,q===1?.186:.151,0,y-1>.01?.022:.011]],n,false)
      }
      if(q>1)for(const i of both){
        const x=i*.108
        m.quad(cream,[x-.022,1.149,.154],[x+.022,1.149,.154],[x+.022,1.412,.196],[x-.022,1.412,.196])
      }
    }
    if(q>1){
      for(const i of both){
        m.rod(navy,[i*.081,1.492,.141],[i*.052,1.391,.193],.006,.006,5,false)
        m.rod(navy,[i*.052,1.391,.193],[0,1.207,.18],.006,.006,5,false)
      }
      m.box(cream,[0,1.143,.178],.094,.134,.012)
      m.box(red,[0,1.091,.185],.09,.021,.006)
      m.quad(0xffffff,[-.045,1.176,.186],[.045,1.176,.186],[.045,1.208,.186],[-.045,1.208,.186],'crew')
      m.quad(0xffffff,[-.023,1.116,.187],[.023,1.116,.187],[.023,1.159,.187],[-.023,1.159,.187],'crest')
    }
  }
}

function camera(m){
  m.push([-.091,1.605,.408],0,-.037)
  m.box(ink,[0,0,0],.17,.127,.188)
  m.box(0x3b3c40,[.093,.008,-.011],.063,.097,.124)
  m.box(ink,[0,.082,0],.067,.043,.099)
  // Eyepiece, hot shoe, windscreen, gain dial and a recording tally.
  m.box(0x303339,[.037,.021,-.111],.067,.047,.077)
  m.rod(ink,[.036,.024,-.137],[.039,.025,-.177],.019,.027,11)
  m.rod(0x494a51,[.036,.024,-.178],[.039,.025,-.189],.033,.033,11)
  m.rod(0x68656a,[.09,.052,.014],[.09,.069,.014],.023,.024,12)
  for(let i=0;i<3;i++)m.rod(i===1?steel:ink,[.116,-.01+i*.016,.035],[.127,-.01+i*.016,.035],.006,.006,6)
  m.rod(0x44454b,[0,0,.093],[0,0,.22],.058,.063,12)
  for(let j=0;j<9;j++){
    const z=.105+.013*j
    m.rod(j===1?red:ink,[0,0,z],[0,0,z+.007],.066,.066,12,false)
  }
  m.rod(ink,[0,0,.208],[0,0,.309],.061,.084,15)
  m.rod(0x24495b,[0,0,.301],[0,0,.314],.073,.073,15)
  m.rod(0x0c1c26,[0,0,.315],[0,0,.316],.059,.05,15)
  m.oval(0x397693,[-.006,.016,.316],.038,.021,.0013,14)
  m.oval(0x539097,[-.024,.019,.317],.018,.012,.002,8)
  m.oval(0xd4edee,[-.028,.023,.317],.004,.004,.003,7)
  m.rod(black,[-.021,.098,-.01],[-.026,.13,.05],.014,.014,6)
  m.rod(black,[-.026,.13,.05],[-.026,.13,.201],.033,.044,8)
  m.rod(0x555759,[-.026,.13,.057],[-.026,.13,.162],.043,.045,8)
  for(let j=0;j<8;j++){
    const z=.061+.012*j
    m.rod(0x48464a,[-.026,.13,z],[-.026,.13,z+.003],.046,.046,10,false)
  }
  m.box(red,[.071,.043,.102],.019,.01,.016)
  m.box(cream,[.071,.043,.112],.007,.005,.005)
  m.pop()
}

function propFlag(m,wrist,q,checker){
  const [x,y,z]=wrist
  m.push([x,y,z],-.34,-.12,checker?-.42:-.08)
  m.rod(0xcc9f68,[0,-.17,0],[0,checker?1.416:1.015,0],.013,.01,4,false)
  m.part=FLY
  const p=(t,v)=>[t*(checker?1.176:.633),(checker?.749:.584)+v*(checker?.68:.423)-.043*t,.064*Math.sin(t*7.43)]
  const art=checker?m.tiles.checks:m.tiles.flag
  const count=q===0?2:6
  for(let i=0;i<count;i++){
    const a=i/count,b=(i+1)/count
    m.quad(0xffffff,p(a,0),p(b,0),p(b,1),p(a,1),slice(art,a,b))
    m.quad(0xffffff,p(b,0),p(a,0),p(a,1),p(b,1),slice(art,b,a))
  }
  m.part=0
  m.pop()
}

function hands(m,q,i,wrist,wave,pose){
  const [x,y,z]=wrist
  if(q>1){
    if((pose==='starter'||pose==='wave')&&i>0){
      const n=q===3?6:4
      m.oval(SKIN,[x,y+.019,z],.051,.068,.024,n+2)
      m.rod(SKIN,[x-.028,y+.008,z],[x-.069,y+.066,z+.016],.019,.012,n)
      for(let k=0;k<4;k++){
        const u=k-1.5
        m.rod(SKIN,[x+u*.021,y+.058,z],[x+u*.033,y+.145-.016*Math.abs(u),z+.01],.011,.008,n)
      }
      return
    }
    if(pose==='rail'){
      // Palm flat on top of the rail, fingers curling over its front.
      m.push(wrist,0,-.35)
      m.oval(SKIN,[0,0,.009],.046,.033,.061,7)
      m.rod(SKIN,[-.023*i,-.004,0],[-.055*i,-.023,-.009],.02,.014,5)
      for(let k=0;k<4;k++){
        const d=(k-1.5)*.018
        m.rod(SKIN,[d,.004,.048],[d,-.071+.007*Math.abs(k-1),.042],.011,.009,4)
      }
      m.pop()
      return
    }
    if(pose==='phone'){
      m.oval(SKIN,[x,y+.009,z],.038,.052,.033,7)
      m.rod(SKIN,[x,y-.007,z],[x-.053*i,y+.008,z-.005],.016,.013,5)
      for(let k=0;k<3;k++){
        const v=y+.004+k*.018
        m.rod(SKIN,[x+.012*i,v,z+.019],[x-i*.031,v+.006,z+.027],.009,.008,4)
      }
      return
    }
    m.oval(SKIN,wrist,pose==='clap'?.031:.046,.059,.043,7)
    m.oval(SKIN,[x-.031*i,y+.016,z+.011],.022,.041,.025,6)
    if(wave&&pose==='cheer'&&i>0){
      m.rod(SKIN,[x-.023*i,y+.032,z],[x-.033*i,y+.121,z+.016],.014,.011,5)
      m.rod(SKIN,[x+.022*i,y+.032,z],[x+.051*i,y+.118,z-.008],.014,.011,5)
    }
    if(pose==='clap'){
      for(let k=0;k<4;k++){
        const d=(k-1.5)*.019
        m.rod(SKIN,[x,y+.028,z+d],[x-i*.024,y+.108-.005*Math.abs(k-1),z+d+.018],.012,.009,4)
      }
    }else if(q===3||pose==='marshal'){
      for(let j=0;j<4;j++)m.oval(SKIN,[x-i*.008,y-.029+j*.021,z+.038],.041,.012,.013,6)
    }
  }else if(q||wave)m.rod(SKIN,wrist,[x,y+(wave?.09:.028),z+.033],.056,.048,4)
}

function arms(m,q,pose){
  const n=[3,4,7,10][q]
  const start=m.count
  for(const i of both){
    const shoulder=[i*.191,1.391,.061]
    const wave=(pose==='wave'||pose==='flag'||pose==='check')&&i===1||pose==='cheer'
    let elbow=[i*.289,1.239,.268],wrist=[i*.18,1.389,.479]
    if(pose==='wave'||pose==='flag'||pose==='check'){
      elbow=[i*.263,1.183,.127]
      wrist=[i*.107,1.322,.274]
    }
    if(wave){
      elbow=[i*.362,1.578,.158]
      wrist=[i*.314,1.853,.243]
    }else if(pose==='clap'){
      elbow=[i*.282,1.202,.284]
      wrist=[i*.171,1.437,.412]
    }else if(pose==='phone'){
      elbow=[i*.228,1.257,.331]
      wrist=[i*.083,1.501,.462]
    }else if(pose==='rail'){
      elbow=[i*.317,1.126,.09]
      wrist=[i*.195,1.267,.259]
    }else if(pose==='board'){
      elbow=[i*.298,1.638,.128]
      wrist=[i*.215,1.885,.241]
    }else if(pose==='camera'){
      elbow=[i*.259-.061,1.302,.283]
      wrist=[i*.111-.079,1.533,i===1?.413:.479]
    }else if(pose==='starter'||pose==='marshal'){
      elbow=[i*.301,1.108,.078]
      wrist=[i*.169,.987,.185]
      if(i<0){
        elbow=[-.263,1.181,.267]
        wrist=[-.14,1.409,.291]
      }else if(pose==='starter'){
        elbow=[.397,1.568,.166]
        wrist=[.376,1.847,.229]
        m.part=CUE
      }
    }else if(pose==='sit'){
      elbow=[i*.278,1.149,.184]
      wrist=[i*.146,.935,.359]
    }
    const first=m.count
    const sleeve=shoulder.map((s,j)=>mix(s,elbow[j],.67))
    const cloth=pose==='marshal'?navy:SLEEVE
    if(q>1){
      const [dx,dy,dz]=sleeve.map((x,j)=>x-shoulder[j])
      const h=Math.hypot(dx,dy,dz)
      m.push(shoulder,Math.atan2(dx,dz),Math.atan2(Math.hypot(dx,dz),dy))
      m.loft(cloth,[[-.074,.047],[-.035,.082],[.038,.09],[h-.013,.073,.073,0,0,.81],[h,.074]],n)
      m.pop()
      m.arm(cloth,sleeve.map((x,j)=>mix(x,shoulder[j],.087)),elbow,wrist,n,i>0?navy:q===3?red:WRIST)
      if(q===3){
        m.rod(pose==='starter'?red:cream,sleeve,sleeve.map((x,j)=>mix(x,shoulder[j],.149)),.079,.082,n)
        m.rod(cream,sleeve,sleeve.map((x,j)=>mix(x,shoulder[j],.041)),.081,.083,n)
        if(i>0){
          const b=elbow.map((x,j)=>mix(x,wrist[j],.829))
          m.oval(black,[...b.slice(0,2),b[2]+.041],.035,.035,.017,8)
          m.oval(0x528c8b,[...b.slice(0,2),b[2]+.055],.027,.026,.011,8)
        }
      }
    }else m.arm(cloth,shoulder,elbow,wrist,n,false)
    hands(m,q,i,wrist,wave,pose)
    m.part=0
    if((pose==='flag'||pose==='check')&&i>0)propFlag(m,wrist,q,pose==='check')
    if(wave)m.offset(first,(x,y,z)=>{
      const f=clamp((y-1.393)*2.1)
      return [i*.14*f,.081*f,-.137*f]
    })
    if(pose==='clap')m.offset(first,(x,y,z)=>{
      const f=clamp((z-.165)*4.11)
      return [-i*.137*f,.04*f,.022*f]
    })
  }
  if(pose==='board'){
    const start=m.count
    m.box(cream,[0,2.007,.272],.94,.314,.018,'board')
    m.part=NOTE
    m.quad(0xffffff,[-.47,1.85,.283],[.47,1.85,.283],[.47,2.164,.283],[-.47,2.164,.283],[0,0,1,1])
    m.part=0
    m.offset(start,()=>[.013,.056,0])
  }
  if(pose==='phone'){
    // Lift the complete arms about their shoulders. Keep the phone
    // vertical in the hands so the lens still points at the road.
    const raise=(y,z)=>[0,-.46*(y-1.391)+.841*(z-.061),-.46*(z-.061)-.841*(y-1.391)]
    m.offset(start,(x,y,z)=>raise(y,z))
    const grip=m.count
    m.box(0x121623,[0,1.532,.474],.163,.083,.014)
    m.box(0x49556c,[.056,1.546,.485],.031,.029,.009)
    if(q>1)m.rod(0x132b37,[.058,1.55,.486],[.058,1.55,.493],.011,.011,6)
    m.offset(grip,()=>raise(1.501,.462))
  }
  if(pose==='camera')camera(m)
  if((pose==='starter'||pose==='marshal')&&q){
    m.push([-.155,1.433,.304],0,-.276)
    m.box(black,[0,0,0],.084,.164,.056)
    m.rod(ink,[.021,.082,0],[.021,.188,0],.006,.005,5)
    m.box(steel,[0,.057,.028],.062,.026,.005)
    m.pop()
  }
}

export function model(tiles,pose,q){
  const m=new Actor(tiles)
  const crew=pose==='starter'||pose==='camera'
  const rail=pose==='rail'
  legs(m,q,pose==='sit')
  if(rail){
    m.push([0,.812,0],0,.35)
    m.push([0,-.812,0])
  }
  body(m,q,pose==='marshal'||pose==='check',crew)
  head(m,q,crew,rail)
  arms(m,q,pose)
  if(rail){m.pop();m.pop()}
  return m.geometry()
}

