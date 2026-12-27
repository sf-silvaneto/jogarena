import {Batch} from '../mesh.js'
import {mix} from '../math.js'

const plain=[.995,.005,.995,.005,.995,.005,.995,.005]
class Builder extends Batch{
  quad(a,b,c,d,col,uv=plain){super.quad(a,b,c,d,col,uv)}
}

// Local X points right when looking down the incline. T measures horizontal
// distance from the head of the line. Y is vertical, even on the carriages.
export function workshop(p,tiles){
  const m=new Builder()
  const q=(a,b,c,d,col,key)=>m.quad(p(...a),p(...b),p(...c),p(...d),col,tiles[key])
  const tri=(a,b,c,col)=>m.tri(p(...a),p(...b),p(...c),col)
  const rod=(a,b,r,col,n=5,cap=false)=>m.rod(p(...a),p(...b),r,col,n,cap)
  function side(x,y,t,w,h,col,key){
    const a=w*.5,b=h*.5
    q([x,y-b,t-a],[x,y-b,t+a],[x,y+b,t+a],[x,y+b,t-a],col,key)
  }
  function end(x,y,t,w,h,col,key){
    const a=w*.5,b=h*.5
    q([x+a,y-b,t],[x-a,y-b,t],[x-a,y+b,t],[x+a,y+b,t],col,key)
  }
  function top(x,y,t,w,d,col,key){
    const a=w*.5,b=d*.5
    q([x-a,y,t-b],[x+a,y,t-b],[x+a,y,t+b],[x-a,y,t+b],col,key)
  }
  function box(x,y,t,w,h,d,col,key){
    side(x-w*.5,y,t,d,h,col,key);side(x+w*.5,y,t,d,h,col,key)
    end(x,y,t-d*.5,w,h,col,key);end(x,y,t+d*.5,w,h,col,key)
    top(x,y+h*.5,t,w,d,col,key);top(x,y-h*.5,t,w,d,col,key)
  }
  function beam(x,t1,y1,t2,y2,w,h,col){
    const a=[x-w*.5,y1,t1],b=[x+w*.5,y1,t1],c=[x+w*.5,y2,t2],d=[x-w*.5,y2,t2]
    const up=v=>[v[0],v[1]+h,v[2]]
    q(a,b,c,d,col);q(up(a),up(b),up(c),up(d),col)
    q(a,up(a),up(d),d,col);q(b,up(b),up(c),c,col)
    q(a,up(a),up(b),b,col);q(c,up(c),up(d),d,col)
  }
  function fence(a,b,n,color,base=0){
    const at=(s,h=0)=>[mix(a[0],b[0],s),mix(a[1],b[1],s)+h,mix(a[2],b[2],s)]
    for(let i=0;i<=n;i++)rod(at(i/n,base),at(i/n,1.01),.034,color,4)
    for(const y of [.29,.604,1.01])rod(at(0,y),at(1,y),y>1?.052:.025,color)
  }
  return {m,p,q,rod,side,end,top,box,tri,beam,fence}
}

export const gold=0xf5af26,navy=0x1a3045,iron=0x353a43,cream=0xffeed0,burgundy=0x9d3030
export const bronze=0xd58f39,oak=0x8b5432,green=0x247064,white=0xffffff
export const sky=0x7497ad,black=0x212228,red=0xdf3c24,teal=0x138c8c
