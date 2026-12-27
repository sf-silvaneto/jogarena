import {iron,navy,gold,cream,bronze,black,oak,white,teal} from './construction.js'
import {gauge,lane} from './cabin.js'

function stairs(w,{top,bottom,length,rail}){
  const {box,beam,rod,top:surface}=w
  const x=-3.284
  const start=2.803,end=length-1.438
  const run=(end-start-2.08)/3,rise=(top-bottom)/3
  const count=Math.ceil(rise/.212)
  const step=run/count,h=rise/count
  // The stair stringers sit above the transverse beams of the trestle.
  const span=(length-2.7)/10
  for(let i=1;i<=10;i++){
    const t=.42+i*span
    const n=Math.floor((t-start)/(run+1.04)),d=t-start-n*(run+1.04)
    const y=top-n*rise-Math.min(1,d/run)*rise-.274
    const low=rail(t)-.661
    for(const sign of [-1,1]){
      const u=x+.638*sign
      box(u,(y+low)*.5,t,.127,y-low,.145,navy)
      rod([u,y-.089,t],[x-.641*sign,low,t],.049,iron,4)
      if(i<10)rod([u,y-.089,t],[u,rail(t+span)-.661,t+span],.062,0x85432d,4)
    }
    box(x,y,t,1.485,.126,.153,iron)
  }
  for(let i=0;i<3;i++){
    const a=start+i*(run+1.04),y=top-rise*i
    for(let n=0;n<count;n++){
      const t=a+step*n+step*.5,Y=y-n*h
      box(x,Y-h*.57,t,1.439,h*1.156,step+.005,n%7?0xad9e8b:0xccb493)
      surface(x,Y+.01,t+.41*step,1.411,.047,n%6===0?gold:cream)
    }
    if(i<2)box(x,y-rise-.143,a+run+.52,1.461,.283,1.047,0x999087)
    for(const side of [-1,1]){
      const u=x+.659*side
      beam(u,a,y-.36,a+run,y-rise-.36,.142,.203,navy)
      for(let n=0;n<count;n+=4){
        const t=a+step*n,Y=y-n*h
        rod([u,Y-.22,t],[u,Y+.98,t],.036,teal)
      }
      rod([u,y-rise-.22,a+run],[u,y-rise+.98,a+run],.036,teal)
      for(const d of [.41,.985]){
        rod([u,y+d,a],[u,y-rise+d,a+run],.051,teal)
        if(i<2)rod([u,y-rise+d,a+run],[u,y-rise+d,a+run+1.04],.051,teal)
      }
    }
  }
}

function masonry({q,end,top,box},rail){
  // A stepped masonry retaining wall carries a riveted steel trestle.
  // Narrow ledges and buttresses break up the end-on silhouette.
  for(let i=0;i<5;i++){
    const a=i*4,b=a+4,y=rail(b)*.68-2.14
    const x=-.463,r=2.477
    for(const s of [-1,1]){
      const X=x+s*r
      q([X,-1,a],[X,-1,b],[X,y,b],[X,y,a],[0x867261,0xa0928a,white,white],'wall')
      end(x,(y-1)*.5,s<0?a:b,4.95,y+1,0xdbd3bf,'wall')
      box(X,(y-1)*.5,a+.23,.248,y+1,.532,0x847467)
    }
    top(x,y,(a+b)*.5,2*r,4,0x948970,'wall')
    box(x,y+.044,(a+b)*.5,2*r+.23,.104,4.022,0x9e9787)
  }
}

function truss(w,{length,rail}){
  const {box,rod,beam}=w
  const span=(length-2.7)/10,base=t=>t<20?.68*rail((Math.floor(t/4)+1)*4)-2.2:-.4
  for(let i=0;i<=10;i++){
    const a=.42+i*span,b=a+span,y=rail(a)-.662,z=rail(b)-.662,f=Math.min(y-.04,base(a)),g=Math.min(z-.04,base(b))
    box(-.79,y,a,6.725,.21,.221,iron)
    for(const side of [-1,1]){
      const x=side*2.05
      box(x,(y+f)*.5,a,.244,y-f,.253,iron)
      box(x,f+.156,a,.417,.349,.442,0x705742)
      box(x,y-.132,a,.354,.303,.369,0x974a33)
      if(i<10){
        rod([x,y,a],[x,g,b],.071,0x775648,4)
        rod([x,f,a],[x,z,b],.069,iron,4)
        beam(x,a,y-.156,b,z-.156,.176,.311,0x85432d)
        beam(x,a,y-.163,b,z-.163,.242,.046,iron)
      }
      if(i%2===1)rod([x,y,a],[-x,f,a],.067,0x51423c)
    }
    rod([-2.05,y-2.103,a],[-4.052,y,a],.086,iron,4)
  }
}

export function incline(w,c){
  const {rod,box,beam}=w
  const {rail,length}=c
  masonry(w,rail)
  truss(w,c)
  stairs(w,c)
  const n=63
  for(let i=0;i<=n;i++){
    const t=i*length/n,y=rail(t)
    box(0,y-.303,t,4.553,.174,.196,i%4?0x62412e:oak)
    if(i%4===2)for(const s of [-1,1]){
      const x=s*lane
      rod([x-.118,y-.122,t],[x+.118,y-.122,t],.141,bronze,7,true)
    }
  }
  for(const s of [-1,1]){
    const x=s*lane
    rod([x,rail(0)+.016,0],[x,rail(length)+.016,length],.028,black,7)
    for(const v of [-1,1]){
      const a=x+v*gauge
      beam(a,0,rail(0)-.587,length,rail(length)-.587,.167,.236,0x482e25)
      beam(a,0,rail(0)-.236,length,rail(length)-.236,.071,.189,0x744b35)
      beam(a,0,rail(0)-.076,length,rail(length)-.076,.119,.076,0xb9bab1)
    }
    // Timber bump stops and the sheaves in the upper station.
    box(x,rail(length)+.069,length,1.771,.285,.208,0xd49229)
    box(x,rail(0)+.041,0,1.727,.328,.284,0xa8702e)
  }
  const y=rail(0)-.126
  rod([0,y-.234,-.182],[0,y+.138,-.182],lane,iron,22,true)
  rod([0,y+.139,-.182],[0,y+.16,-.182],lane*.774,0x93472b,18,true)
}
