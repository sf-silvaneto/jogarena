import {person,viewer} from '../sides.js'

const ivory=0xffeed1,red=0xc94739,marine=0x225975,iron=0x2c3f46,gold=0xebb543

// The taller house and its lean-to are two surveyed buildings sharing
// an edge. The orange roof of the lower one forms the upper windowsill.
function clerestory(F){
  const {w,H,face,kit,art,block,rod}=F
  face('boards',-.025,-1.8,w+.05,H+1.79,.019,0x4aa99f)
  const h=H-.596
  for(let i=0;i<6;i++){
    const x=w*(i+.5)/6
    kit.sash(F,x,h-1.576,1.195,1.576,6+i,ivory)
    if(i%2===0){
      for(const u of [x-.967,x+.731])art('slats',u,h-1.598,.244,1.609,.106,0x36586d)
    }else{
      block(x-.531,h-1.508,1.063,.238,.321,red,.057)
      art('flowers',x-.509,h-1.536,1.015,.918,.334)
    }
  }
  block(.02,H-.122,w-.04,.137,.204,ivory)
  block(.018,h-1.826,w-.036,.131,.193,ivory)
  kit.drying(F,1.873,H-.331,w*.462,1.269,1)
  rod([w*.761,H,-1.643],[w*.761,H+1.826,-1.643],.028,iron)
  rod([w*.761-.777,H+1.811,-1.643],[w*.761+.777,H+1.811,-1.643],.022,iron)
}

function shed(F){
  const {w,H,face,block,art,rod}=F
  face('sheet',.022,-1.468,w-.044,H+1.458,.023,0xf2ae32)
  block(.01,H-.122,w-.02,.126,.181,marine)
  block(.012,H-.24,w-.024,.119,.121,ivory)
  for(let i=0;i<3;i++){
    const x=w*(i+3.5)/6
    block(x-.86,H-1.499,1.722,1.184,.092,ivory)
    art('w'+(i+4),x-.787,H-1.421,1.577,1.017,.104)
    block(x-.865,H-1.541,1.734,.104,.182,marine)
  }
  for(const x of [.186,w*.482,w-.137])rod([x,-1.219,.132],[x,H,.132],.051,marine)
}

function veranda(F){
  const {kit,w,H,block,face}=F
  face('boards',.051,-.74,w-.102,H+.736,.023,0x2e9a7e)
  for(let i=0;i<3;i++){
    const x=w*(i+.5)/3
    kit.sash(F,x,H-2.234,1.114,1.618,i,ivory)
    kit.sash(F,x,H-5.041,1.114,1.621,i+5,ivory)
  }
  block(.006,H-.144,w-.012,.147,.172,ivory)
  kit.balcony(F,.838,H-2.872,w-1.679,marine,false)
  kit.drying(F,w*.32,H-.248,w*.489,1.384,5)
}

function garden(F){
  const {kit,w,H,block,face}=F
  face('boards',.023,-1.236,w-.046,H+1.224,.018,0x245878)
  block(.021,H-.159,w-.041,.144,.151,ivory)
  kit.landing(F,.064,0,w-.125,1.235)
  for(let i=0;i<2;i++){
    const x=w*(i+.5)/2
    kit.sash(F,x,H-2.572,1.453,1.803,i+3,ivory)
    kit.flowers(F,x-.88,.073,.981,1.762,i?0xe22c43:0xe53588)
  }
}

function table(ctx,kit,{p,s,side},x,z,color,flowers){
  const a=p(.155,z),b=p(.855,z)
  const F=kit.end(ctx,s,[a[0],a[2]],[b[0],b[2]],a[1],3)
  const u=F.w*(x-.155)/.7
  kit.umbrella(F,u,.021,0,1.187,color)
  person(ctx.stands,p(x+.154,z,.026),viewer(ctx.line,s,side),s)
  if(flowers){
    const c=p(.167,.262),d=p(.856,.262)
    const G=kit.end(ctx,s,[c[0],c[2]],[d[0],d[2]],a[1],.7)
    kit.flowers(G,.121,.027,0,G.w*.366,0xf2345e)
    kit.flowers(G,G.w*.579,.027,0,G.w*.32,0xf94436)
  }
}

export function templeman(ctx,rows,kit,on){
  on(135870318,2,207,82.641,clerestory)
  on(135870351,2,207,79.311,shed)
  on([46.79,-241.37],0,257,69.364,veranda)
  on(663632517,0,237,73.819,garden)
  for(const m of rows)for(const t of m.patios||[]){
    if(t.side===1&&t.s>239&&t.s<248)table(ctx,kit,t,.443,.535,red,true)
    if(t.side===1&&t.s>226&&t.s<234)table(ctx,kit,t,.572,.557,gold,false)
  }
}
