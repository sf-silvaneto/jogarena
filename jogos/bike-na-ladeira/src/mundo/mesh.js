import * as T from 'three'
import {point} from './route.js'

// World positions are triples. A building's local axes point right, up,
// and back toward the start. All rotations use the route's bearing convention.
export function at(line,s,x=0,h=0){
  const p=point(line,s,x)
  return [p.x,p.y+h,p.z]
}
export function local(origin,angle=0){
  const c=Math.cos(angle),s=Math.sin(angle)
  return (x,y,z)=>[origin[0]+x*c-z*s,origin[1]+y,origin[2]+x*s+z*c]
}
export const tint=(hex,k)=>Math.min(255,(hex>>16)*k|0)<<16|Math.min(255,(hex>>8&255)*k|0)<<8|Math.min(255,(hex&255)*k|0)
const byte=new T.Color()
const lut=Array.from({length:256},(_,i)=>Math.round(byte.setRGB(i/255,0,0,T.SRGBColorSpace).r*65535))
const uv1=[0,0,1,0,1,1,0,1]
export class Batch {
  constructor(){
    this.positions=[]; this.normals=[]; this.colors=[]; this.ids=[]; this.uvs=[]
  }
  get count(){return this.positions.length/3}
  vertex(p,x,y,z,c,u,v){
    this.positions.push(p[0],p[1],p[2])
    this.normals.push(x,y,z)
    this.colors.push(lut[c>>16&255],lut[c>>8&255],lut[c&255])
    this.uvs.push(u,v)
  }
  // CCW from outside. First corner is (0,0) in texture space.
  quad(a,b,c,d,color,uv=uv1){
    const i=this.count
    const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],r=c[0]-a[0],s=c[1]-a[1],t=c[2]-a[2]
    const x=v*t-w*s,y=w*r-u*t,z=u*s-v*r,n=1/(Math.sqrt(x*x+y*y+z*z)||1)
    const mult=typeof color!=='number'
    this.vertex(a,x*n,y*n,z*n,mult?color[0]:color,uv[0],uv[1])
    this.vertex(b,x*n,y*n,z*n,mult?color[1]:color,uv[2],uv[3])
    this.vertex(c,x*n,y*n,z*n,mult?color[2]:color,uv[4],uv[5])
    this.ids.push(i,i+1,i+2)
    if(d){
      this.vertex(d,x*n,y*n,z*n,mult?color[3]:color,uv[6],uv[7])
      this.ids.push(i,i+2,i+3)
    }
  }
  tri(a,b,c,color,uv){this.quad(a,b,c,null,color,uv)}
  box(origin,w,h,d,color,angle=0){
    const p=local(origin,angle),x=w*.5,y=h*.5,z=d*.5
    const a=p(-x,-y,z),b=p(x,-y,z),c=p(x,y,z),e=p(-x,y,z)
    const f=p(-x,-y,-z),g=p(x,-y,-z),j=p(x,y,-z),k=p(-x,y,-z)
    this.quad(a,b,c,e,color)
    this.quad(b,g,j,c,color)
    this.quad(g,f,k,j,color)
    this.quad(f,a,e,k,color)
    this.quad(e,c,j,k,color)
    this.quad(f,g,b,a,color)
  }
  rod(a,b,radius,color,steps=5,cap=false,r2=radius){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
    const len=Math.hypot(x,y,z)
    if(len<1e-5)return
    const h=Math.hypot(x,z),u=h<1e-6?1:z/h,w=h<1e-6?0:-x/h
    const p=y*w/len,q=(z*u-x*w)/len,r=-y*u/len
    let l,m
    for(let j=0;j<=steps;j++){
      const c=Math.cos(j*2*Math.PI/steps),s=Math.sin(j*2*Math.PI/steps)
      const i=u*c+p*s,k=q*s,n=w*c+r*s
      const f=[a[0]+radius*i,a[1]+radius*k,a[2]+radius*n]
      const t=[b[0]+r2*i,b[1]+r2*k,b[2]+r2*n]
      if(j){
        this.quad(l,f,t,m,color)
        if(cap){this.tri(a,f,l,color);this.tri(b,m,t,color)}
      }
      l=f;m=t
    }
  }
  geometry(){
    const g=new T.BufferGeometry()
    // Four signed bytes give a well-aligned normal. Keep 16 bit linear
    // colours so dark painted shutters and steel retain their low tones.
    const dir=new Int8Array(this.count*4)
    for(let i=0,j=0;i<this.normals.length;i+=3,j+=4){
      dir[j]=Math.round(127*this.normals[i])
      dir[j+1]=Math.round(127*this.normals[i+1])
      dir[j+2]=Math.round(127*this.normals[i+2])
    }
    g.setAttribute('normal',new T.BufferAttribute(dir,4,true))
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('color',new T.Uint16BufferAttribute(this.colors,3,true))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uvs,2))
    g.setIndex(this.ids)
    g.computeBoundingSphere()
    return g
  }
  mesh(parent,material,name='Street',cast=true,receive=true){
    if(!this.count)return null
    const m=new T.Mesh(this.geometry(),material)
    m.name=name
    m.castShadow=cast
    m.receiveShadow=receive
    parent.add(m)
    return m
  }
}
