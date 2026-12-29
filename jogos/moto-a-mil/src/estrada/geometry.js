import * as T from 'three'
import {peso} from './arquivos.js'

export const TAU = Math.PI*2
export const vec = (a) => new T.Vector3(...a)
export const color = c => new T.Color(c)
// Depois que a imagem sobe para a placa, a copia da pagina nao serve mais. So para imagem que ninguem clona nem pinta de novo.
export function soltarImagem(t){
  if(peso.leve)t.onUpdate=()=>{
    t.onUpdate=null
    if(t.isDataTexture)t.image.data=null
    else t.image.width=t.image.height=0
  }
}
// No celular a imagem pintada no canvas sobe para a placa com metade da largura e da altura: sao dezenas de mapas de 1024 a 2560 pixels.
export function resumir(t) {
  if(!peso.leve)return t
  const c=t.image,d=document.createElement('canvas')
  d.width=Math.max(1,c.width>>1); d.height=Math.max(1,c.height>>1)
  d.getContext('2d').drawImage(c,0,0,d.width,d.height)
  // O Safari so devolve a memoria do canvas grande quando ele encolhe.
  c.width=c.height=0
  t.image=d
  soltarImagem(t)
  return t
}
export function canvasMap(w,h,paint,options) {
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  paint(c.getContext('2d',options),w,h)
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=peso.leve?4:8
  // Com `manter`, quem chamou ainda pinta no canvas original e chama `resumir` no fim.
  if(!options?.manter&&!options?.willReadFrequently)resumir(t)
  return t
}
// No celular a copia na memoria sai assim que o buffer sobe para a placa: sao centenas de megabytes sem uso.
// So serve para o que nunca muda e que mais ninguem le depois de desenhado.
export function soltar(attr){
  if(attr&&peso.leve&&attr.usage===T.StaticDrawUsage)attr.onUpload(()=>{attr.array=null})
}
// Keep transforms and draw ranges independent, but upload repeated static
// data only once. The key finds candidates. An exact comparison protects
// subtle differences such as paint seams and baked light on each bike.
export function shareStaticBuffers(...roots){
  const cache=new Map()
  function shared(attr){
    if(attr.usage!==T.StaticDrawUsage||attr.isInterleavedBufferAttribute)return attr
    const a=attr.array
    const key=[a.constructor.name,attr.itemSize,attr.normalized,a.length,a[0],a[a.length>>1],a[a.length-1]].join('/')
    const match=cache.get(key)
    if(!match){cache.set(key,attr);return attr}
    if(match===attr||match.constructor!==attr.constructor||match.gpuType!==attr.gpuType)return attr
    // De quatro em quatro bytes, quando da: a comparacao continua exata.
    const Palavra=(a.byteLength|a.byteOffset|match.array.byteOffset)&3?Uint8Array:Uint32Array,palavras=a.byteLength/Palavra.BYTES_PER_ELEMENT
    const bytes=new Palavra(a.buffer,a.byteOffset,palavras)
    const other=new Palavra(match.array.buffer,match.array.byteOffset,palavras)
    for(let i=0;i<bytes.length;i++)if(bytes[i]!==other[i])return attr
    return match
  }
  for(const root of roots)root.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry
    if(g.index)g.setIndex(shared(g.index))
    for(const name in g.attributes)g.setAttribute(name,shared(g.attributes[name]))
  })
}

// O mesmo que `computeVertexNormals` do three.js, conta por conta e com os mesmos arredondamentos, mas direto nas listas.
export function normais(g){
  const pos=g.attributes.position,index=g.index?.array
  if(!index||pos.isInterleavedBufferAttribute)return g.computeVertexNormals()
  const p=pos.array
  let normal=g.attributes.normal
  if(!normal||normal.count!==pos.count)g.setAttribute('normal',normal=new T.BufferAttribute(new Float32Array(p.length),3))
  const n=normal.array
  n.fill(0)
  for(let i=0;i<index.length;i+=3){
    const a=3*index[i],b=3*index[i+1],c=3*index[i+2]
    const bx=p[b],by=p[b+1],bz=p[b+2]
    const cx=p[c]-bx,cy=p[c+1]-by,cz=p[c+2]-bz
    const ax=p[a]-bx,ay=p[a+1]-by,az=p[a+2]-bz
    const x=cy*az-cz*ay,y=cz*ax-cx*az,z=cx*ay-cy*ax
    // As tres somas saem dos valores de antes: um triangulo pode repetir um vertice.
    const a0=n[a]+x,a1=n[a+1]+y,a2=n[a+2]+z
    const b0=n[b]+x,b1=n[b+1]+y,b2=n[b+2]+z
    const c0=n[c]+x,c1=n[c+1]+y,c2=n[c+2]+z
    n[a]=a0;n[a+1]=a1;n[a+2]=a2
    n[b]=b0;n[b+1]=b1;n[b+2]=b2
    n[c]=c0;n[c+1]=c1;n[c+2]=c2
  }
  for(let i=0;i<n.length;i+=3){
    const x=n[i],y=n[i+1],z=n[i+2],k=1/(Math.sqrt(x*x+y*y+z*z)||1)
    n[i]=x*k;n[i+1]=y*k;n[i+2]=z*k
  }
  normal.needsUpdate=true
}

export function surface(colors,uvs,vertices,indices,normals) {
  const g=new T.BufferGeometry()
  g.setIndex(indices)
  const attr=(n,k,v)=>g.setAttribute(n,new T.Float32BufferAttribute(v,k))
  attr('position',3,vertices)
  if(uvs.length) attr('uv',2,uvs)
  if(colors.length) attr('color',3,colors)
  if(normals?.length) attr('normal',3,normals)
  else normais(g)
  return g
}

// Spatially batch static triangles so the frustum can reject a stretch of
// roadside in one go. UVs are in real metres unless overridden by the caller.
export class Batch {
  constructor(){
    this.vertices=[]; this.colors=[]; this.uv=[]; this.index=[]
  }
  vertex(p,c,u,v) {
    if(p.length===3)this.vertices.push(p[0],p[1],p[2])
    else this.vertices.push(...p)
    if(c.isColor)this.colors.push(c.r,c.g,c.b)
    else if(c.length===3)this.colors.push(c[0],c[1],c[2])
    else this.colors.push(...c)
    this.uv.push(u,v)
  }
  quad(a,b,c,d,tint,w=1,h=1,u=0,v=0,bottom=tint) {
    const i=this.vertices.length/3
    this.vertex(a,bottom,u,v); this.vertex(b,bottom,u+w,v)
    this.vertex(c,tint,u+w,v+h); this.vertex(d,tint,u,v+h)
    this.index.push(i,i+1,i+2,i,i+2,i+3)
  }
  // Oriented cuboid, with baked occlusion at its foot.
  box(pos,w,h,d,a,tint,base=tint) {
    const [x,y,z]=pos, co=Math.cos(a),si=Math.sin(a)
    const pts=[]
    for(let k=0;k<8;k++) {
      const dx=k&1?w*.5:-w*.5, dz=k&2?d*.5:-d*.5
      pts.push([x+co*dx-si*dz,y+(k&4?h:0),z+si*dx+co*dz])
    }
    for(const [l,r] of [[0,2],[2,3],[3,1],[1,0]])
      this.quad(pts[l],pts[r],pts[r+4],pts[l+4],tint,(l^r)===1?w:d,h,0,0,base)
    this.quad(pts[6],pts[7],pts[5],pts[4],tint,w,d)
    this.quad(pts[0],pts[1],pts[3],pts[2],base,w,d)
  }
  line(a,b,r,tint,end=r,segments=6){
    const dir=vec(b).sub(vec(a)).normalize()
    const x=new T.Vector3().crossVectors(dir,Math.abs(dir.y)>.99?new T.Vector3(0,0,1):new T.Vector3(0,1,0)).normalize()
    const z=new T.Vector3().crossVectors(dir,x)
    let pa,pb
    for(let j=0;j<=segments;j++){
      const angle=j*TAU/segments
      const shift=x.clone().multiplyScalar(Math.cos(angle)).addScaledVector(z,Math.sin(angle))
      const p=vec(a).addScaledVector(shift,r).toArray()
      const q=vec(b).addScaledVector(shift,end).toArray()
      if(j)this.quad(pa,p,q,pb,tint,1/segments,vec(a).distanceTo(vec(b)),(j-1)/segments)
      pa=p;pb=q
    }
  }
  // A shorter draw can leave out the finest details without cutting
  // into the permanent geometry at the front of the batch.
  appendBands(bands){
    const counts=new Uint32Array(bands.length)
    for(let i=bands.length-1;i>=0;i--){
      for(const index of bands[i])this.index.push(index)
      counts[i]=this.index.length
    }
    return counts
  }
  geometry(){
    if(this.index.length)return surface(this.colors,this.uv,this.vertices,this.index,this.normals)
  }
  add(group,material,cast=true,receive=true) {
    const geometry=this.geometry()
    if(!geometry)return
    const mesh=new T.Mesh(geometry,material)
    mesh.castShadow=cast
    mesh.receiveShadow=receive
    group.add(mesh)
    return mesh
  }
}

export function grid(slices,rows,vertex) {
  const batch=new Batch()
  for(let i=0;i<=rows;i++)for(let j=0;j<=slices;j++){
    vertex(batch,j/slices,i/rows,j,i)
    if(j===slices||i===rows)continue
    const a=i*(slices+1)+j
    batch.index.push(a,a+1,a+slices+2,a,a+slices+2,a+slices+1)
  }
  return surface(batch.colors,batch.uv,batch.vertices,batch.index)
}
