import {gold,navy,iron,cream,bronze,oak,white,black,teal,red,sky,burgundy} from './construction.js'

export const wheel=.193
export const cabinFloor=1.535
export const lane=1.236
export const gauge=.704

function runningGear({rod,box,beam,q},grade){
  for(const t of [-.834,.834]){
    const y=wheel*Math.hypot(1,grade)-grade*t
    rod([-.835,y,t],[.835,y,t],.085,iron,8)
    for(const s of [-1,1]){
      const x=s*gauge
      rod([x-.102,y,t],[x+.102,y,t],wheel,black,10,true)
      rod([x+.106*s,y,t],[x+.13*s,y,t],wheel*.57,bronze,8,true)
      box(s*.578,(y+cabinFloor)*.5,t,.135,cabinFloor-y,.159,iron)
    }
  }
  for(const s of [-1,1]){
    const a=s*.575
    beam(a,-1.015,.208+grade*1.015,1.015,.208-grade*1.015,.169,.154,iron)
    rod([a,.305-grade*.77,.77],[a,cabinFloor,-.848],.076,iron)
    rod([a,.33+grade*.811,-.811],[a,cabinFloor,.826],.059,bronze)
    rod([a,.31,.048],[-a,cabinFloor,.832],.058,iron)
    const plate=s*.634
    q([plate,.45,.036],[plate,.45-grade*.741,.777],[plate,cabinFloor,.777],[plate,cabinFloor,.169],iron)
    for(const t of [.26,.697])for(const y of [.592,cabinFloor-.224]){
      rod([plate,y,t],[plate+.017*s,y,t],.049,bronze,5,true)
    }
  }
  box(0,.252+.9*grade,-.9,.545,.175,.155,black)
  rod([0,.252+.9*grade,-.9],[0,.03+1.38*grade,-1.38],.052,iron)
}

function travellers({box,rod},index){
  const people=index?
    [[-.44,-.544,0x8b2b1f,1],[.483,-.58,0xa79741,0],[.494,.52,0x3c6172,2],[-.338,.59,0x483144,1]]:
    [[-.466,.513,0x26726d,2],[.459,-.416,0x912c22,0],[.457,.603,0xdbb24c,1]]
  for(const [x,t,shirt,hair] of people){
    const skin=[0x985539,0xc38258,0xd89c73][hair]
    const dark=[0x211d1c,0x2c221d,0x5b3d2b][hair]
    const y=cabinFloor+1.51+x*.14
    const sign=Math.sign(x)
    rod([x,y-.782,t],[x,y-.232,t],.204,shirt,7,true)
    rod([x,y-.19,t],[x,y+.083,t],.142,skin,9,true)
    rod([x,y+.011,t],[x,y+.133,t],.16,dark,7,true)
    if(hair===1)box(x+.045*sign,y+.064,t,.354,.035,.272,red)
    box(x+.124*sign,y-.066,t,.062,.061,.054,skin)
    for(const dz of [-.058,.058])box(x+.139*sign,y-.033,t+dz,.018,.027,.029,black)
    box(x+.139*sign,y-.114,t,.016,.014,.067,0x743f35)
    if(hair===2){
      box(x+.142*sign,y-.038,t,.023,.067,.218,navy)
      box(x-.078*sign,y-.137,t,.124,.31,.27,dark)
    }
    const a=[x+.194*sign,y-.184,t+.147],b=[x+.296*sign,y-.426,t+.18],c=[x+.352*sign,y+.111,t+.268]
    if(hair===0){
      rod(a,b,.069,shirt)
      rod(b,[x+.327*sign,y-.65,t+.14],.055,skin)
    }else{
      const top=[c[0],y+.543,c[2]]
      rod(top,[top[0],cabinFloor+2.266,top[2]],.025,bronze)
      rod([top[0],c[1],c[2]],top,.026,iron)
      rod(a,b,.069,shirt)
      rod(b,c,.057,skin)
      rod(c,[c[0],c[1]+.105,c[2]],.066,skin)
    }
    rod([x,y-.23,t-.19],[x+.271*sign,y-.543,t-.117],.065,shirt)
    rod([x+.271*sign,y-.543,t-.117],[x+.412*sign,y-.424,t-.113],.055,skin)
  }
}

export function cabin(w,grade,index){
  runningGear(w,grade)
  const {q,box,top,rod,side,end}=w
  const f=cabinFloor,h=f+2.305
  const dark=index?burgundy:navy,accent=index?red:teal
  box(0,f-.076,0,2.063,.15,2.337,iron)
  top(0,f+.004,0,1.988,2.293,oak,'timber')
  box(0,h,0,2.251,.107,2.506,cream)
  const r=.996,a=1.138
  for(const s of [-1,1]){
    const x=s*r,t=s*a
    // Painted tongue-and-groove sides, with an open row of windows.
    box(x,f+.431,0,.076,.874,2*a,dark)
    box(0,f+.431,t,2.032,.874,.075,dark)
    side(x+s*.043,f+.433,0,2.228,.683,accent,'timber')
    end(0,f+.433,t+s*.043,1.969,.684,accent,'timber')
    for(const y of [.064,.809,.913,2.031,2.206]){
      const col=y<.1?bronze:y===.809?cream:gold
      box(x,f+y,0,.126,.082,2.387,col)
      box(0,f+y,t,2.113,.082,.127,col)
    }
    for(const z of [-a,0,a]){
      box(x,f+1.39,z,.118,1.766,.114,gold)
      box(x+s*.061,f+1.48,z,.022,1.147,.054,cream)
      box(x,f+.432,z,.131,.705,.052,dark)
    }
    for(const X of [-.339,.339])box(X,f+1.473,t,.064,1.222,.105,gold)
    // Brass rails, a glass transom and inward-facing wooden benches.
    rod([x+s*.065,f+1.169,-a],[x+s*.065,f+1.169,a],.028,bronze)
    rod([-r,f+1.182,t+s*.057],[r,f+1.182,t+s*.057],.028,bronze)
    side(x,f+2.121,0,2.251,.134,sky,'glass')
    end(0,f+2.121,t,2.003,.134,sky,'glass')
    box(s*.739,f+.415,0,.34,.101,1.805,oak)
    box(s*.882,f+.622,0,.086,.446,1.782,oak)
    box(0,f+.44,t+s*.059,.552,.587,.048,bronze)
    end(0,f+.44,t+s*.085,.503*s,.538,white,'number'+index)
    side(x+s*.083,f+.417,0,1.899*s,.283,white,'plaque')
    // Twin door leaves and brass latches on the platform side.
    if(s===(index?-1:1)){
      const X=x+s*.099
      box(X,f+.974,0,.016,1.987,.017,iron)
      box(X,f+.027,0,.126,.046,1.881,bronze)
      for(const d of [-1,1]){
        box(X,f+.953,d*.078,.053,.267,.035,bronze)
        for(const y of [.147,.673])box(X,f+y,d*1.014,.052,.119,.063,bronze)
      }
    }
    for(const X of [-.784,.784]){
      rod([X,f+.308,t],[X,f+.308,t+s*.088],.113,iron,8,true)
      rod([X,f+.308,t+s*.09],[X,f+.308,t+s*.109],.081,s>0?cream:red,8,true)
    }
    const roof=[s*1.156,h+.08]
    q([...roof,-1.287],[...roof,1.287],[0,h+.239,1.287],[0,h+.239,-1.287],0xa6a59e,'sheet')
    rod([roof[0],roof[1],-1.292],[roof[0],roof[1],1.292],.042,dark)
    q([-1.147,h,1.265*s],[-1.147,h+.08,1.265*s],[1.147,h+.08,1.265*s],[1.147,h,1.265*s],dark)
    w.tri([-1.147,h+.08,1.265*s],[0,h+.239,1.265*s],[1.147,h+.08,1.265*s],dark)
  }
  box(0,h+.204,0,.3,.079,2.601,dark)
  box(0,h+.294,-.08,.667,.14,1.522,iron)
  box(0,h+.376,-.08,.721,.075,1.553,cream)
  travellers(w,index)
}
