// Da Jogarena: a silhueta de uma moto, para a folha de sombras das motos, sai em um desenho so.
// Eram 43 pecas em 25 grupos que giram e deslizam, desenhadas uma a uma, ate quatro vezes por quadro. Aqui todas dividem um buffer,
// cada vertice diz de que grupo e, e a placa aplica a posicao do grupo. Os triangulos sao os mesmos.
// O macacao, que se dobra, e o pneu, que se amassa, continuam com o desenho deles.
import * as T from 'three'

/** Muda uma vez por quadro, antes das sombras: as posicoes dos grupos sao lidas so na primeira das passagens. */
export const quadroDaSombra={n:0}

const inverso=new T.Matrix4(),junto=new T.Matrix4()

/** `reduzida(geometria)`: a versao de longe da peca, ou ela mesma. Devolve quem escolhe entre as duas. */
export function silhueta(root,reduzida=g=>g){
  const pecas=[]
  root.updateWorldMatrix(true,true)
  root.traverse(o=>{
    if(!o.isMesh||!o.layers.isEnabled(5)||o.customDepthMaterial||!o.geometry.index)return
    if(o.geometry.attributes.position.usage!==T.StaticDrawUsage||o.children.length||o.material.alphaTest)return
    pecas.push(o)
  })
  if(pecas.length<2)return
  const grupos=[...new Set(pecas.map(o=>o.parent))]
  const longe=pecas.map(o=>reduzida(o.geometry))
  // As duas versoes dividem os vertices: so a lista de triangulos muda.
  const vertices=pecas.reduce((n,o)=>n+o.geometry.attributes.position.count,0)
  const perto=pecas.reduce((n,o)=>n+o.geometry.index.count,0),afastado=longe.reduce((n,g)=>n+g.index.count,0)
  const ponto=new Float32Array(vertices*4),indice=new Uint32Array(perto+afastado),v=new T.Vector3()
  let base=0,a=0,b=perto
  pecas.forEach((o,k)=>{
    const p=o.geometry.attributes.position,g=grupos.indexOf(o.parent)
    o.updateMatrix()
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(o.matrix)
      const j=(base+i)*4
      ponto[j]=v.x;ponto[j+1]=v.y;ponto[j+2]=v.z;ponto[j+3]=g
    }
    for(const i of o.geometry.index.array)indice[a++]=base+i
    for(const i of longe[k].index.array)indice[b++]=base+i
    base+=p.count
    o.layers.disable(5)
    // O contorno feito so para a sombra nao serve mais para nada.
    if(!o.layers.mask)o.removeFromParent()
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(ponto,4)).setIndex(new T.BufferAttribute(indice,1))
  g.boundingSphere=new T.Sphere(new T.Vector3(0,.72,0),1.9)
  g.boundingBox=new T.Box3().setFromCenterAndSize(g.boundingSphere.center,new T.Vector3(3.8,3.8,3.8))
  g.setDrawRange(0,perto)
  const ossos=new Float32Array(grupos.length*12)
  const material=new T.RawShaderMaterial({
    glslVersion:T.GLSL3,side:T.DoubleSide,colorWrite:false,uniforms:{ossos:{value:ossos}},
    vertexShader:`precision highp float;
      uniform mat4 projectionMatrix,modelViewMatrix;
      uniform vec4 ossos[${grupos.length*3}];
      in vec4 position;
      void main(){
        int i=int(position.w)*3;
        vec4 p=vec4(position.xyz,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(dot(ossos[i],p),dot(ossos[i+1],p),dot(ossos[i+2],p),1.);
      }`,
    fragmentShader:'precision highp float;out vec4 cor;void main(){cor=vec4(1.);}'
  })
  // A passagem das sombras troca o material de tudo por um so. Este fica.
  material.allowOverride=false
  const mesh=new T.Mesh(g,material)
  mesh.layers.set(5)
  let feito=-1
  mesh.onBeforeRender=()=>{
    if(feito===quadroDaSombra.n)return
    feito=quadroDaSombra.n
    inverso.copy(root.matrixWorld).invert()
    grupos.forEach((grupo,k)=>{
      const m=junto.multiplyMatrices(inverso,grupo.matrixWorld).elements
      // Uma peca escondida nao faz sombra: o grupo dela encolhe ate sumir.
      let vale=1
      for(let o=grupo;o!==root;o=o.parent)if(!o.visible)vale=0
      for(let l=0;l<3;l++)for(let c=0;c<4;c++)ossos[k*12+l*4+c]=vale*m[c*4+l]
    })
    material.uniformsNeedUpdate=true
  }
  root.add(mesh)
  return distante=>g.setDrawRange(distante?perto:0,distante?afastado:perto)
}
