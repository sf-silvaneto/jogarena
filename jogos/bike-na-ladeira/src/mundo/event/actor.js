import * as T from 'three'

// Reworked from the inherited event modeller. Each component can be
// articulated in a local frame and carries a colour slot plus pose offsets
// for animated instancing. Positive colours are fixed sRGB values.
export const SHIRT=-1,PANTS=-2,SKIN=-3,CAP=-4,HAIR=-5,SHOE=-6,SHIN=-7,SLEEVE=-8
export const WRIST=-9,LENS=-10
export const HEAD=1,VISOR=2,SHADES=3,LOCK=4,TAIL=5,BEARD=6,FLY=8
export const FACE=9,TEE=10,NOTE=11,CUE=12
const vec=new T.Vector3(),spin=new T.Euler(),scratch=new T.Matrix4()
const palette=new Map()
const turn=Math.PI*2

export class Actor {
  constructor(tiles){
    this.positions=[]
    this.colors=[]
    this.indices=[]
    this.uv=[]
    this.motion=[]
    this.part=0
    this.tiles=tiles
    this.transform=new T.Matrix4()
    this.stack=[]
  }

  push([x,y,z],yaw=0,pitch=0,roll=0){
    this.stack.push(this.transform)
    scratch.makeRotationFromEuler(spin.set(pitch,yaw,roll,'YXZ'))
    scratch.setPosition(x,y,z)
    this.transform=this.transform.clone().multiply(scratch)
  }

  pop(){this.transform=this.stack.pop()}

  get count(){return this.positions.length/3}

  vert(c,x,y,z,light=1,u=.999,v=.001){
    vec.set(x,y,z).applyMatrix4(this.transform)
    this.positions.push(vec.x,vec.y,vec.z)
    if(c<0)this.colors.push(light,light,light)
    else{
      if(!palette.has(c))palette.set(c,new T.Color(c))
      const col=palette.get(c)
      this.colors.push(col.r*light,col.g*light,col.b*light)
    }
    this.uv.push(u,v)
    this.motion.push(0,0,0,16*this.part+Math.max(0,-c))
  }

  quad(c,a,b,d,e,tile='blank',bottom=1,top=1){
    const [u,v,s,t]=typeof tile==='string'?this.tiles[tile]:tile
    const i=this.count
    this.vert(c,...a,bottom,u,v)
    this.vert(c,...b,bottom,s,v)
    this.vert(c,...d,top,s,t)
    this.vert(c,...e,top,u,t)
    this.indices.push(i,i+1,i+2,i,i+2,i+3)
  }

  box(c,[x,y,z],w,h,d,texture,ao=.85){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,n=z+d/2,f=z-d/2
    this.quad(c,[l,b,n],[r,b,n],[r,t,n],[l,t,n],texture,ao)
    this.quad(c,[r,b,f],[l,b,f],[l,t,f],[r,t,f],texture,ao)
    this.quad(c,[r,b,n],[r,b,f],[r,t,f],[r,t,n],'blank',ao)
    this.quad(c,[l,b,f],[l,b,n],[l,t,n],[l,t,f],'blank',ao)
    this.quad(c,[l,t,n],[r,t,n],[r,t,f],[l,t,f])
    this.quad(c,[l,b,f],[r,b,f],[r,b,n],[l,b,n],'blank',ao,ao)
  }

  rod(c,a,b,r,end=r,n=7,caps=true){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const len=Math.hypot(dx,dy,dz)
    this.push(a,Math.atan2(dx,dz),Math.atan2(Math.hypot(dx,dz),dy))
    this.loft(c,[[0,r],[len,end]],n,caps)
    this.pop()
  }

  // Sweep a sleeve or bare arm in the elbow's plane. Two intersecting
  // cylinders left an opening on the outside of a bent arm, especially
  // when clapping. Even the furthest LOD now shares one elbow ring.
  arm(c,a,b,d,n,band){
    const upper=new T.Vector3().fromArray(a),joint=new T.Vector3().fromArray(b)
    const hand=new T.Vector3().fromArray(d)
    const u=joint.clone().sub(upper).normalize(),v=hand.clone().sub(joint).normalize()
    const side=u.clone().cross(v).normalize()
    const point=new T.Vector3()
    let prev
    const ring=(color,at,bend,r,light=1,join=true,round=false)=>{
      const axis=side.clone().cross(u.clone().lerp(v,bend).normalize())
      const start=this.count
      for(let j=0;j<n;j++){
        const t=turn*j/n,s=Math.cos(t)
        // On the outside of a tight bend the skin follows an arc
        // centred on the elbow tip. Keep the inner crease further back.
        point.copy(at)
        if(round&&s<0)point.lerp(joint,-s)
        point.addScaledVector(side,Math.sin(t)*r).addScaledVector(axis,s*r)
        this.vert(color,point.x,point.y,point.z,light)
        if(prev!==undefined&&join){
          const k=(j+1)%n
          this.indices.push(prev+j,prev+k,start+k,prev+j,start+k,start+j)
        }
      }
      prev=start
    }
    if(band){
      ring(SKIN,upper,0,.064,.78)
      ring(SKIN,joint.clone().addScaledVector(u,-.054),.21,.059,1,true,true)
      ring(SKIN,joint,.5,.058,.93)
      ring(SKIN,joint.clone().addScaledVector(v,.061),.79,.061,1,true,true)
      // Cut a band into the arm itself. Independent sleeve cylinders
      // poked through the forearm when a wrist rolled over a stair rail.
      const l=joint.clone().lerp(hand,.67),r=joint.clone().lerp(hand,.829)
      ring(SKIN,l,1,.052,.87)
      ring(band,l,1,.052,1,false)
      ring(band,r,1,.046)
      ring(SKIN,r,1,.046,.88,false)
    }else{
      const start=this.count
      ring(c,upper,0,.101)
      if(n>3)for(let j=2;j<n;j++)this.indices.push(start,start+j,start+j-1)
      ring(c,joint,.5,.068,.88)
      ring(SKIN,joint,.5,.068,.84,false)
    }
    ring(SKIN,hand,1,band?.036:.042)
    if(band)for(let j=2;j<n;j++)this.indices.push(prev,prev+j-1,prev+j)
  }

  // Rounded horizontal cross sections, in metres.
  // Rows are [height, x radius, z radius, x, z, occlusion].
  loft(c,rows,n=8,caps=true){
    let i=this.count
    for(let row=0;row<rows.length;row++){
      const [y,rx,rz=rx,x=0,z=0,light=1]=rows[row]
      for(let j=0;j<n;j++){
        const a=turn*j/n
        this.vert(c,x+rx*Math.sin(a),y,z+rz*Math.cos(a),light)
        if(row){
          const k=i+j,l=i+(j+1)%n
          this.indices.push(k-n,l-n,l,k-n,l,k)
        }
      }
      if(caps&&(row===0||row===rows.length-1)){
        for(let j=2;j<n;j++){
          if(row)this.indices.push(i,i+j-1,i+j)
          else this.indices.push(i,i+j,i+j-1)
        }
      }
      i+=n
    }
  }

  // A continuous set of UVs across the face or jersey. The portrait
  // occupies the forward half of the head. Tees wrap all the way around.
  wrap(c,rows,n,region){
    this.part=region
    const face=region===FACE
    for(let i=0;i<rows.length;i++){
      const [y,rx,rz,x,z,light=1]=rows[i]
      const v=face?(y-.07)/.21:(y-.814)/.68
      for(let j=0;j<=n;j++){
        const a=(j/n-.5)*turn
        const u=face?Math.max(0,Math.min(1,j*2/n-.5)):j/n
        const k=this.count
        this.vert(c,x+rx*Math.sin(a),y,z+rz*Math.cos(a),light,u,v)
        if(i&&j)this.indices.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
      }
    }
    this.part=0
  }

  oval(c,[x,y,z],rx,ry,rz,n=8){
    this.loft(c,[[y-ry,rx*.4,rz*.4,x,z,.65],[y,rx,rz,x,z],[y+ry,rx*.4,rz*.4,x,z]],n)
  }

  // Set local per-vertex offsets for a limb or accessory. The shader
  // applies these on top of the common hip movement and head rotation.
  offset(start,fn){
    for(let i=start;i<this.count;i++){
      const p=3*i
      const m=fn(this.positions[p],this.positions[p+1],this.positions[p+2])
      for(let j=0;j<3;j++)this.motion[i*4+j]=m[j]
    }
  }

  geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    g.setAttribute('motion',new T.Float32BufferAttribute(this.motion,4))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
}

