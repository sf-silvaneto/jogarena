import {peso} from './arquivos.js'
import * as T from 'three'

// Integrate skylight visibility once, on the assembled bike. A point per
// vertex writes the cosine-weighted shadow test into its own atlas texel.
// Even the far side of a fork or the underside of a fairing can occlude it.
export async function bakeOcclusion(renderer,object) {
  if(peso.semCena)return
  // Sem placa de video, assar a luz de cada moto leva dezenas de segundos. Fica o ceu inteiro, igual para todos os vertices.
  if(peso.semPlaca){
    object.updateWorldMatrix(true,true)
    object.traverse(o=>{
      const g=o.isMesh&&o.geometry,n=g&&g.attributes.position
      if(!n||g.attributes.skyAccess)return
      g.setAttribute('skyAccess',new T.BufferAttribute(new Uint8Array(n.count).fill(255),1,true))
    })
    return
  }
  const parts=[]
  let count=0,tri=0
  object.updateWorldMatrix(true,true)
  object.traverse(o=>{
    if(!o.isMesh||o.material.transparent)return
    const g=o.geometry,n=g.attributes.position.count
    parts.push({o,g,n,offset:count})
    count+=n
    tri+=g.index?.count??n
  })

  const g=new T.BufferGeometry()
  const positions=new T.BufferAttribute(new Float32Array(count*3),3)
  const normals=new T.BufferAttribute(new Float32Array(count*3),3)
  const indices=new Uint32Array(tri)
  const world=new T.Matrix4().copy(object.matrixWorld).invert()
  const m=new T.Matrix4(),rotation=new T.Matrix3(),p=new T.Vector3()
  let k=0
  for(const {o,g,n,offset} of parts){
    m.multiplyMatrices(world,o.matrixWorld)
    rotation.getNormalMatrix(m)
    for(let i=0;i<n;i++){
      p.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m)
      positions.setXYZ(offset+i,p.x,p.y,p.z)
      p.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(rotation)
      normals.setXYZ(offset+i,p.x,p.y,p.z)
    }
    if(g.index)for(const i of g.index.array)indices[k++]=offset+i
    else for(let i=0;i<n;i++)indices[k++]=offset+i
  }
  g.setAttribute('position',positions)
  g.setIndex(new T.BufferAttribute(indices,1))
  g.computeBoundingSphere()
  const {center,radius}=g.boundingSphere
  // No celular a luz de cada moto sai em menos pixels e menos amostras: a abertura fica bem mais curta.
  const lado=peso.leve?768:1536
  const depth=new T.WebGLRenderTarget(lado,lado,{depthTexture:new T.DepthTexture(lado,lado)})
  const shadow=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false}))
  const camera=new T.OrthographicCamera(-radius,radius,radius,-radius,0,4*radius)
  const w=1024,h=Math.ceil(count/w)
  const atlas=new T.WebGLRenderTarget(w,h,{depthBuffer:false})
  const samples=peso.leve?24:64
  const dir=new T.Vector3()
  const points=new T.BufferGeometry()
  points.setAttribute('position',positions)
  points.setAttribute('normal',normals)
  const pass=new T.Points(points,new T.ShaderMaterial({
    uniforms:{toLight:{value:dir},shadow:{value:depth.depthTexture},span:{value:radius}},
    transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform sampler2D shadow;
      uniform vec3 toLight;
      uniform float span;
      varying vec2 light;
      void main(){
        float weight=max(0.,dot(normal,toLight));
        vec3 q=(projectionMatrix*viewMatrix*vec4(position+normal*(span*.00144),1.)).xyz*.5+.5;
        float gap=q.z-textureLod(shadow,q.xy,0.).r;
        float visible=1.-smoothstep(.00016,.00043,gap);
        light=vec2(visible,1.)*weight*(13./255.);
        vec2 cell=vec2(gl_VertexID % ${w},gl_VertexID / ${w})+.5;
        gl_PointSize=1.;
        gl_Position=vec4(cell/vec2(${w}.,${h}.)*2.-1.,0.,1.);
      }`,
    fragmentShader:'varying vec2 light; void main(){gl_FragColor=vec4(light,0.,1.);}'
  }))
  pass.frustumCulled=false
  renderer.setRenderTarget(atlas)
  renderer.clear()
  renderer.autoClear=false
  for(let i=0;i<samples;i++){
    const y=(i+.5)*2/samples-1,r=Math.sqrt(1-y*y)
    dir.set(r*Math.cos(i*2.399963),y,r*Math.sin(i*2.399963))
    camera.position.copy(center).addScaledVector(dir,radius*2)
    camera.lookAt(center)
    renderer.setRenderTarget(depth)
    renderer.clear()
    renderer.render(shadow,camera)
    renderer.setRenderTarget(atlas)
    renderer.render(pass,camera)
  }
  renderer.autoClear=true
  renderer.setRenderTarget(null)
  const result=new Uint8Array(w*h*4)
  await renderer.readRenderTargetPixelsAsync(atlas,0,0,w,h,result)
  for(const {g,n,offset} of parts){
    const ao=new Uint8Array(n)
    for(let j=0;j<n;j++){
      const i=4*(offset+j)
      ao[j]=Math.round(255*result[i]/Math.max(1,result[i+1]))
    }
    // The tyre turns under a stationary hugger. Integrate the occluders
    // around the axle so the shadow doesn't spin with the rubber.
    const stride=g.userData.spinProfile
    if(stride){
      for(let i=0;i<stride;i++){
        let light=0
        for(let j=i;j<n;j+=stride)light+=ao[j]
        const average=Math.round(light*stride/n)
        for(let j=i;j<n;j+=stride)ao[j]=average
      }
    }
    g.setAttribute('skyAccess',new T.BufferAttribute(ao,1,true))
  }
  for(const resource of [pass.material,shadow.material,g,points,atlas,depth])resource.dispose()
}
