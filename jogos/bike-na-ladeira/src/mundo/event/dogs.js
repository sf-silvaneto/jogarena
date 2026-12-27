import * as T from 'three'
import {COURSES,angle,point} from '../route.js'
import {edgeAt} from '../edges.js'
import {Actor} from './actor.js'
import {border,cream,both} from './signs.js'
import {local} from '../mesh.js'
import {smooth,wrap,clamp} from '../math.js'

const dark=0x241e1d,white=0xf4dfbc
const coats=[
  [0xb07547,0x46362c],[0x3b302b,0xa98156],[0xe1c29a,0x81503a],
  [0x89694a,0x302621],[0xd9ae76,0x71503e]
]
function body(m,fur,patch,rest,id){
  m.oval(fur,[0,.422,0],.139,.185,.359,10)
  m.oval(patch,[0,.506,-.048],.144,.128,.271,10)
  m.oval(white,[0,.383,.242],.121,.142,.096,8)
  m.rod(fur,[0,.431,.182],[0,.676,.254],.144,.103,10)
  if(id===2||id===4){
    for(const s of both){
      m.oval(patch,[s*.118,.409,-.077],.024,.064,.071,8)
      m.oval(patch,[s*.132,.455,.042],.021,.031,.046,7)
    }
  }
  if(id!==2&&id!==3){
    m.rod(id===1?0x2d696a:0xb32a21,[0,.579,.222],[0,.608,.231],.137,.129,9)
    m.oval(0xe2af50,[0,.591,.352],.022,.029,.006,6)
  }
  for(const i of both){
    const x=.092*i
    if(rest){
      m.rod(fur,[x,.417,.237],[x,.313,.136],.079,.052,7)
      m.rod(fur,[x,.316,.136],[x,.312,.453],.054,.031,7)
      m.oval(white,[x,.309,.461],.047,.037,.066,7)
      m.oval(patch,[x,.412,-.197],.078,.098,.143,8)
      m.rod(fur,[x,.402,-.189],[x,.295,-.082],.061,.043,7)
      m.oval(white,[x,.294,-.045],.047,.033,.061,7)
      continue
    }
    m.rod(fur,[x,.446,.186],[x,.234,.17],.074,.045,7)
    m.rod(fur,[x,.236,.172],[x,.061,.215],.046,.028,7)
    m.oval(white,[x,.039,.243],.043,.038,.068,7)
    m.oval(patch,[x,.39,-.216],.079,.138,.113,8)
    m.rod(patch,[x,.358,-.164],[x,.192,-.321],.069,.043,7)
    m.rod(fur,[x,.197,-.324],[x,.053,-.274],.046,.031,7)
    m.oval(white,[x,.037,-.249],.046,.037,.072,7)
  }
}
function head(m,fur,patch,rest,id){
  m.loft(fur,[[-.067,.066,.068,0,.026,.54],[.011,.117,.127,0,.028],
    [.097,.109,.107,0,.024],[.135,.057,.08,0,.009]],11)
  for(const i of both){
    const folded=id===3||id===4&&i<0||id===1&&i>0
    if(folded){
      m.loft(patch,[[-.018,.019,.025,i*.145,.045],[.072,.032,.057,i*.136,.023],
        [.123,.036,.053,i*.083,-.006]],8)
      m.oval(patch,[i*.079,.09,-.003],.051,.05,.064,7)
    }else{
      m.loft(patch,[[.057,.052,.063,i*.069,-.015],[.119,.051,.044,i*.082,-.026],
        [.217,.009,.008,i*.109,-.043]],6)
      m.loft(0x9b6257,[[.098,.027,.02,i*.087,.023],[.186,.004,.005,i*.101,-.018]],6)
    }
    m.oval(white,[i*.062,-.011,.081],.041,.046,.067,7)
    m.oval(id===4&&i>0?white:patch,[i*.057,.055,.122],.039,.031,.019,8)
    m.oval(dark,[i*.053,.049,.139],.013,.015,.009,7)
    m.oval(cream,[i*.055,.056,.146],.004,.004,.002,6)
  }
  m.rod(patch,[0,.007,.103],[0,-.008,.209],.061,.041,9)
  m.oval(dark,[0,-.006,.217],.037,.029,.023,8)
  m.oval(0x786860,[-.009,.008,.234],.008,.005,.005,6)
}
function jaw(m){
  m.rod(white,[0,0,0],[0,-.033,.096],.039,.023,8)
  m.rod(0x481e26,[0,.003,.023],[0,-.021,.105],.031,.019,8)
  m.rod(0xb85956,[0,.004,.022],[0,-.021,.117],.021,.018,6)
  m.oval(0xdb7777,[0,-.041,.122],.018,.029,.012,7)
}
function tail(m,fur,patch){
  m.rod(fur,[0,0,0],[0,.104,-.132],.042,.037,7)
  m.rod(fur,[0,.104,-.132],[0,.261,-.186],.037,.031,7)
  m.rod(patch,[0,.261,-.186],[0,.304,-.111],.032,.012,7)
}

export function dogs(scene,line,batch){
  const mat=new T.MeshLambertMaterial({vertexColors:true})
  const list=COURSES[line].dogs.map(([s,side],i)=>{
    const [fur,patch]=coats[i%coats.length]
    const a=angle(line,s),root=new T.Group()
    const resting=i===1||i===3
    const wall=edgeAt(line,s,side).kind==='banner'
    const rise=wall?(resting?.96:.76):0
    const p=border(line,s,side,.715,rise||.069)
    // Along the tall banners the dogs watch from the low retaining cap.
    if(rise){
      const g=batch(s),f=local(p,a)
      g.box(f(0,-rise*.5-.183,0),.92,rise+.262,1.62,0x95796a,a)
      g.box(f(0,-.065,0),1.008,.13,1.68,0xc1b3a1,a)
      for(const z of [-.71,0,.71])g.box(f(0,-.132,z),1.008,.016,.074,0x89786d,a)
    }
    const base=a-side*2.22
    const size=[1.046,.974,1.094,.935,.963][i%5]
    root.position.fromArray(p)
    root.position.y-=resting?.268*size:0
    root.rotation.y=Math.PI-base
    root.scale.setScalar(size)
    root.name='Street dog'
    function part(shape,parent=root){
      const m=new Actor()
      shape(m,fur,patch,resting,i)
      const geometry=m.geometry()
      geometry.deleteAttribute('motion')
      geometry.deleteAttribute('uv')
      const mesh=new T.Mesh(geometry,mat)
      mesh.castShadow=mesh.receiveShadow=true
      parent.add(mesh)
      return mesh
    }
    part(body)
    const snout=part(head),wag=part(tail)
    const mouth=part(jaw,snout)
    mouth.position.set(0,-.041,.085)
    snout.position.set(0,.668,.257)
    wag.position.set(0,.489,-.288)
    scene.add(root)
    return {root,s,snout,wag,mouth}
  })
  return b=>{
    const rider=point(line,b.s,b.x)
    for(const d of list){
      const dist=d.s-b.s
      d.root.visible=Math.abs(dist)<57
      if(!d.root.visible)continue
      const t=d.s+(b.time||0)
      const close=smooth(17,0,Math.abs(dist))
      const p=d.root.position
      const dx=rider.x-p.x,dz=rider.z-p.z
      const turn=wrap(Math.atan2(dx,dz)-d.root.rotation.y)
      const up=Math.atan2((b.y??rider.y)+1.232-p.y-.668*d.root.scale.y,Math.hypot(dx,dz))
      // Two short barks as the rider approaches the same 16.5 m radius
      // that fires the audio. Pant and wag the rest of the time.
      const elapsed=(16.5-dist)/Math.max(5,b.speed||0)
      const pulse=x=>smooth(0,.071,x)*smooth(.231,.126,x)
      const bark=pulse(elapsed)+pulse(elapsed-.28)
      d.wag.rotation.y=Math.sin(t*13)*(.21+.65*close)
      d.snout.rotation.order='YXZ'
      d.snout.rotation.y=clamp(turn,-1.18,1.18)*smooth(26,13,Math.abs(dist))
      d.snout.rotation.x=-clamp(up,-.26,.56)-.169*bark-.028*Math.sin(t*9)
      d.snout.rotation.z=.09*Math.cos(t*1.58)
      d.mouth.rotation.x=.139+.397*bark+.087*Math.sin(t*12)
    }
  }
}

