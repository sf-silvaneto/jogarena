import {tint} from '../mesh.js'
import {panels,shell,trim,metal,white,rubber} from './frame.js'

function fascia(frame,L,W,h,plate,van){
  const {end,rod}=frame
  const w=W*.5,d=L*.5
  end(0,h-.298,-d-.016,W*.53,.239,trim)
  end(0,h-.298,-d-.021,W*.49,.215,white,0,'grille')
  end(0,h-.181,-d-.025,W*.54,.024,metal,3)
  end(0,.301,-d-.019,W*.62,.094,trim)
  end(0,.305,-d-.022,W*.594,.037,rubber)
  end(0,.395,-d-.023,.49,.151,white,0,plate)
  if(van){
    end(0,(h+.329)*.5,d+.012,.014,h-.501,trim)
    end(-.122,.77,d+.022,.21,.065,trim)
    end(-.122,.784,d+.024,.151,.016,metal,3)
  }
  end(0,.532,d+.021,.581,.201,trim)
  end(0,.535,d+.025,.5,.158,white,0,plate)
  for(const s of [-1,1]){
    const x=s*w*.675
    end(x,h-.281,-d-.016,W*.226,.201,trim)
    end(x,h-.281,-d-.021,-s*W*.204,.168,white,3,'headlamp')
    end(x,.319,-d-.019,.185,.048,0xb8b4a3,3)
    end(x,h-.25,d+.016,.347,.214,0x54171a)
    end(x,h-.25,d+.021,s*.33,.193,white,3,'tail')
    if(van)end(s*w*.773,.492,d+.021,.118,.071,0x942523)
  }
  rod([-.57,h-.143,d+.012],[.57,h-.143,d+.012],.011,metal)
}

function bed(frame,cabin,L,W,h){
  const {box,top}=frame
  const depth=L*.485-cabin,w=W*.5
  const k=cabin+depth*.5
  top(0,h+.003,k,W*.82,depth,0x303235)
  for(let i=-6;i<=6;i++)box(i*.106,h+.012,k,.038,.018,depth*.965,0x434742)
  for(const s of [-1,1]){
    box(s*w*.847,h+.087,k,.096,.19,depth,trim)
    box(s*w*.847,h+.195,k,.117,.038,depth,metal,3)
    box(s*w*.894,h+.028,k,.086,.05,depth*.989,0x424342)
  }
  box(0,h+.075,k+depth*.483,W*.88,.178,.082,trim)
}

function rack(frame,y,W){
  const {rod,box}=frame
  for(const side of [-1,1]){
    const x=side*W*.34
    rod([x,y+.081,-.74],[x,y+.081,1.69],.036,trim)
    for(const z of [-.72,.4,1.59])box(x,y+.03,z,.093,.085,.15,trim)
  }
  for(const z of [-.7,.39,1.57])box(0,y+.11,z,W*.81,.052,.086,metal,3)
}

export function car(m,decals,frame,kind,width,color,index,livery=-1){
  const van=kind==='van',pickup=kind==='pickup',sedan=kind==='sedan'
  const {p}=frame
  const body=panels(m,p,decals)
  const {q,box,side,top,end,pane,rod}=body
  const L=frame.len-.077,W=width-.054,w=W*.5
  const waist=van?1.068:pickup?1.053:.922
  const h=van?(index%2?2.18:2.07):pickup?1.71:sedan?1.451:1.543
  const r=van?.351:pickup?.363:.311
  const axles=[-L*(van?.329:.299),L*(pickup?.303:.294)]
  const a=-L*(van?.371:.294),b=-L*(van?.219:pickup?.155:.122)
  const c=L*(van?.449:pickup?.141:sedan?.335:.448)
  const d=L*(van?.42:pickup?.075:sedan?.169:.373)
  const edge=w*(van?.864:.758)
  const rim=van||pickup?0:index%2+1
  shell(body,L,W,waist,r,axles,color,rim)
  fascia(body,L,W,waist,'plate'+index,van)
  const liner=tint(color,.73)
  // Pillars and seals follow the varying rake of every bodystyle.
  for(const s of [-1,1]){
    const x=s*w*.91,u=s*edge
    const face=pane([x,waist,a],[x,waist,c],[u,h,d],[u,h,b],0,s)
    face(0,0,1,1,color,1)
    const upper=van?.79:.913
    const paneAt=(l,r)=>{
      face(l,.068,r,upper,trim,0,null,.008)
      face(l+.016,.099,r-.015,upper-.035,0xc6dfe7,2,'glass',.014)
    }
    const pillar=van?.329:pickup?.831:.497
    paneAt(.062,pillar-.017)
    if(!pickup&&!van)paneAt(pillar+.017,.903)
    if(van){
      face(.352,.084,.921,.846,liner,1,null,.006)
      face(.358,.101,.916,.831,color,1,null,.01)
      face(.337,.024,.343,.926,trim,0,null,.014)
      face(.933,.024,.938,.926,trim,0,null,.014)
      face(.942,.02,.974,.579,0xae2125,3,null,.012)
      if(livery>=0)face(s<0?.396:.886,.22,s<0?.886:.396,.695,white,0,'work'+livery,.016)
    }
    const doorEnd=pickup?.34:van?-.37:0
    const mirrorZ=van?-1.27:-.822
    for(const z of [doorEnd,van?.953:pickup?null:.84]){
      if(z===null)continue
      const height=waist-.4
      side(s*w*.979,.242+height*.5,z,.014,height,liner)
      box(s*w*.987,waist-.172,z-.136,.034,.044,.186,trim)
      box(s*w*.997,waist-.16,z-.136,.028,.026,.154,metal,3)
    }
    const sillEnd=axles[1]-r-.094,sillStart=axles[0]+r+.094
    const centre=(sillEnd+sillStart)*.5
    side(s*w*.979,.33,centre,sillEnd-sillStart,.079,trim)
    side(s*w*.982,.374,centre,sillEnd-sillStart,.011,metal,3)
    side(s*w*.977,waist-.175,-L*.363,.088,.04,0xe4992c,3)
    // Keep the mirror inside the measured clearance between vehicle and wall.
    rod([x,waist+.038,mirrorZ],[s*(w-.024),waist+.116,mirrorZ+.05],.024,trim)
    box(s*(w-.033),waist+.149,mirrorZ+.064,.102,.117,.157,trim)
    end(s*(w-.033),waist+.15,mirrorZ+.146,.086,.082,metal,3)
  }
  for(const s of [-1,1]){
    const z=s===1?c:a,y=s===1?d:b
    const face=pane([-w*.91,waist,z],[w*.91,waist,z],[edge,h,y],[-edge,h,y],2,s)
    face(0,0,1,1,color,1)
    face(.043,.055,.957,.943,trim,0,null,.009)
    face(.063,.094,.937,.913,0xd3eff3,2,'glass',.016)
    if(s===-1)for(const side of [-1,1]){
      face(.5+side*.016,.122,.5+side*.363,.143,rubber,0,null,.024)
    }
    if(s===1&&van){
      face(.495,.014,.506,.981,trim,0,null,.021)
      face(.22,.922,.78,.955,0x9d2418,3,null,.019)
      for(const u of [.008,.944]){
        face(u,.015,u+.048,.61,0x9c1713,3,null,.02)
        face(u,.46,u+.048,.58,0xe69924,3,null,.027)
      }
    }
  }
  const roof=sedan?.038:.06
  top(0,h+roof,(b+d)*.5,edge*1.87,d-b,color,1)
  for(const s of [-1,1]){
    q([edge*s,h,b],[edge*s,h,d],[edge*s*.935,h+roof,d],[edge*s*.935,h+roof,b],color,1)
    const z=s<0?b:d
    q([-edge,h,z],[edge,h,z],[edge*.935,h+roof,z],[-edge*.935,h+roof,z],color,1)
  }
  if(pickup)bed(body,c,L,W,waist)
  if(van&&index%2===1)rack(body,h+roof,W)
  if(!van&&!pickup)rod([0,h+roof,d-.1],[0,h+roof+.22,d+.106],.008,trim,4)
}
