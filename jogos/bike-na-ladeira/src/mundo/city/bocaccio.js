import {tint} from '../mesh.js'

// The first staircase passes a row of low houses. The rear windows and
// roof terrace are level with the rider coming off the optional kicker.
export function bocaccio(ctx,{sash,drying,landing,flowers,umbrella,agave,wallRail}){
  const ivory=0xf8e3ba,blue=0x155481
  function casita(F){
    const {w,H,face,art,block,rod}=F
    const ochre=w<9,wall=ochre?0xf5b637:0xda4c34
    face(ochre?'boards':'sheet',.006,-1.36,w-.012,H+1.36,.019,wall)
    face('block',.011,-1.04,w-.024,1.58,.032,0x91816f)
    for(const x of [.13,w-.19]){
      block(x,-.38,.068,H+.38,.088,ivory)
      rod([x+.09,-.03,.09],[x+.09,H,.09],.038,0x645752)
    }
    block(0,H-.17,w,.17,.27,ivory)
    block(0,H-.21,w,.044,.24,tint(wall,.69))
    for(const x of [.19,w-.42])rod([x,H-.52,.06],[x,H-.14,.23],.033,0x8a5232)
    if(ochre){
      for(const x of [1.41,4.99])sash(F,x,H-1.36,1.5,1.01,6,ivory,true)
      flowers(F,3.84,H-1.78,.34,2.16,0xe1224a)
      washing(F,H-2)
    }else{
      const low=1.07
      landing(F,.046,low,4.78,1.35)
      block(4.82,-1,1,low+1.07,1.35,0xc5b697)
      landing(F,5.78,low+.16,w-5.81,1.37)
      wallRail(F,.09,low,1.29,4.43,blue)
      wallRail(F,5.83,low+.16,1.29,4.29,blue)
      art('shop1',3.03,low,1.41,H-low-.24,.054)
      sash(F,1.63,H-1.61,1.58,1.21,3,ivory,true)
      for(const x of [6.63,8.9])sash(F,x,H-1.39,1.35,.99,x<8?1:6,ivory,true)
      flowers(F,.51,low,1.04,2.06,0xee466f)
      flowers(F,7.54,low+.16,1.03,2.21,0xc84593)
      drying(F,.27,H-.28,2.57,.96,3)
    }
  }
  function washing(F,y){
    const {w,rod}=F
    for(const x of [.5,w-.78])rod([x,y,1.42],[x,y+2.1,1.42],.033)
    drying(F,.5,y+2.04,w-1.28,1.42,2)
  }
  function mirador(){
    const m=ctx.walls(204),d=ctx.detail(204)
    for(const {s,p,depth} of m.patios||[]){
      if(s<201||s>207)continue
      const a=p(1,0),b=p(0,0)
      const w=Math.hypot(a[0]-b[0],a[2]-b[2])
      const yaw=Math.atan2(b[2]-a[2],b[0]-a[0])
      const at=(x,y,z)=>p(1-x/w,z/depth,y)
      const rod=(l,r,t,c=ivory)=>d.rod(at(...l),at(...r),t,c,5)
      const F={d,p:at,rod,yaw}
      umbrella(F,1.57,0,depth*.61,1.24,0x0f92ab)
      d.rod(at(1.57,2.4,depth*.61),at(1.57,2.51,depth*.61),.067,ivory,8,true,.04)
      for(let i=0;i<2;i++){
        const c=i?0xe94831:0xf4bc38
        const x=2.31-i*1.48,z=depth*.61+.43
        for(let a of [-.2,.2])for(let b of [-.19,.19])
          rod([x+a,0,z+b],[x+a,.44,z+b],.021,blue)
        rod([x-.19,.11,z-.19],[x+.19,.11,z+.19],.018,blue)
        rod([x+.19,.11,z-.19],[x-.19,.11,z+.19],.018,blue)
        for(let j=0;j<4;j++)d.box(at(x,.44,z-.174+.115*j),.48,.042,.102,c,yaw)
        for(let a of [-.19,.19])rod([x+a,.43,z+.19],[x+a,.9,z+.256],.02,blue)
        for(let j=0;j<3;j++)d.box(at(x,.602+.119*j,z+.228+.017*j),.49,.103,.046,c,yaw)
        const by=depth*.61+.13
        rod([1.32+.48*i,.76,by],[1.32+.48*i,.937,by],.058,0xd35124)
        rod([1.32+.48*i,.85,by],[1.32+.48*i,.897,by],.06,ivory)
        rod([1.32+.48*i,.935,by],[1.35+.48*i,1.04,by],.012,0xf7d249)
      }
      flowers(F,.23,0,depth-.42,2.91,0xdb3d55)
      flowers(F,3.83,0,depth-.42,1.68,0xee286e)
      const x=4.9,z=depth*.55
      d.rod(at(x,0,z),at(x,.54,z),.29,0xb95129,9,true,.4)
      agave(F,x,.53,z,.96)
    }
    delete m.patios
  }
  mirador()
  return [[-3284,[[216,2,casita]]],[-5133,[[211,1,casita]]]]
}
