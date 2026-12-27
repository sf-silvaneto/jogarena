import * as T from 'three';
import {airShader} from './atmosphere.js';
import {rockLayout} from './outcrops.js';
import {rockShader} from './bedrock.js';

// Small exposed ribs sit in the actual rock bands. Soil and powder stay on
// the metre lattice. The visible rock can project out of it along bedding.
const vertex=/*glsl*/`
#include <common>
#include <shadowmap_pars_vertex>
attribute float shoulder;
varying float vShoulder;
varying vec3 vWorld,vNormal;
void main(){
  vWorld=position;
  vNormal=normal;
  vShoulder=shoulder;
  vec4 worldPosition=vec4(position,1.);
  vec3 transformedNormal=normalMatrix*normal;
  gl_Position=projectionMatrix*viewMatrix*worldPosition;
  #include <shadowmap_vertex>
}`;
const fragment=/*glsl*/`
#include <common>
#include <packing>
#include <shadowmap_pars_fragment>
uniform bool receiveShadow;
#include <shadowmask_pars_fragment>
varying vec3 vWorld,vNormal;
varying float vShoulder;
uniform sampler2D horizon,shelter;
uniform float dawn,storm;
uniform vec3 sunDir;
${airShader}
${rockShader}
void main(){
  vec2 uv=(vec2(vWorld.x,-vWorld.z)+vec2(576.5,192.5))/vec2(1153.,1633.);
  vec4 light=texture2D(horizon,uv);
  float lee=texture2D(shelter,uv).r;
  vec3 N=normalize(vNormal);
  float d=distance(cameraPosition,vWorld);
  float shade=mix(light.b,light.a,dawn)*getShadowMask();
  float lit=pow(max(dot(N,sunDir),0.),.44)*shade;
  vec3 sky=mix(vec3(.382,.483,.61),vec3(.412,.399,.506),dawn);
  vec3 lightCol=mix(vec3(.986,.976,.961),vec3(1.,.803,.65),dawn);
  vec3 snow=mix(sky*(.76+.22*N.y+.18*lee),lightCol,min(.96,lit*1.39));
  vec4 rock=bedrock(vWorld,N,.79,shade,lee,snow);
  float dust=texture(fracture,vWorld*.236).a;
  float rime=smoothstep(.39,.70,.83*N.y+.56*(dust-.56)+.22*(vShoulder-.65));

  vec3 rockCol=rock.rgb*(.78+.26*vShoulder+.11*N.y);
  vec3 c=mix(rockCol,snow,max(1.-rock.a,rime));
  vec3 overcast=mix(.83*rockCol,vec3(.736,.79,.856)*(.79+.21*N.y),rime);
  c=mix(c,overcast,storm*.91);
  c=throughAir(c,d);
  gl_FragColor=sRGBTransferEOTF(vec4(c,1.));
  #include <colorspace_fragment>
}`;

export function createCrags(scene,surface){
  const {chunks,count}=rockLayout();
  const mat=new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:fragment,lights:true,
    uniforms:{
      ...T.UniformsUtils.clone(T.UniformsLib.lights),
      ...Object.fromEntries(['horizon','shelter','dawn','storm','sunDir','fracture','mountainAir'].map(k=>[k,surface[k]]))
    }
  });
  const pieces=[];
  for(const {P,N,H} of chunks){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(P,3));
    geo.setAttribute('normal',new T.BufferAttribute(N,3));
    geo.setAttribute('shoulder',new T.BufferAttribute(H,1));
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,mat);
    mesh.receiveShadow=true;mesh.renderOrder=-4;
    scene.add(mesh);
    pieces.push(mesh);
  }
  function update(camera,rider,quality){
    const scale=Math.min(1,1.65/camera.projectionMatrix.elements[5]);
    for(const mesh of pieces){
      const box=mesh.geometry.boundingBox;
      mesh.visible=box.distanceToPoint(camera.position)*scale<(quality==='low'?375:700);
      mesh.castShadow=mesh.visible&&box.distanceToPoint(rider)<36;
    }
  }
  return {update,count,pieces};
}

