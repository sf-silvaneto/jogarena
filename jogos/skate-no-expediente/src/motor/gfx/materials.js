import * as THREE from 'three';

/** how many units one repeat of each texture covers (1 unit = 5 cm of bathroom) */
export const TILE = { terrazzo: 7, zellige: 12, hex: 8, plaster: 14, porcelain: 9, terry: 2.4, oak: 5, walnut: 7, steel: 3,
  ash: 9, carpet: 10, tweed: 2.2, cork: 6, marble: 16, metro: 12, lino: 20, gingham: 6.4, inox: 4, cheese: 5, crust: 3, tray: 6, seat: 2.2, cabinet: 14, dough: 5 };

// planar reflection shared by every polished horizontal surface
export const flat = { uRefl: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uReflY: { value: 0 }, uReflOn: { value: 0 } };
const NOISE = /* glsl */`
float wh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float wn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y); }
float wf(vec2 p){ return .5*wn(p)+.25*wn(p*2.07+3.1)+.125*wn(p*4.3+7.7)+.125*wn(p*8.7+1.3); }`;

/** Large-scale variation, planar reflections, splashed water where `wet` (GLSL, 0..1) says so, soap and wax on edges that get skated. */
export function polish(mat, { macro = 0.1, refl = 0, wet = '', box = null, wax = 0 } = {}) {
  const B = { uBoxMin: { value: box ? box[0] : new THREE.Vector3() }, uBoxMax: { value: box ? box[1] : new THREE.Vector3() } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, flat, B);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn;').replace('#include <fog_vertex>', '#include <fog_vertex>\n vWp=(modelMatrix*vec4(transformed,1.)).xyz; vWn=normalize(mat3(modelMatrix)*objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp; varying vec3 vWn; uniform sampler2D uRefl; uniform vec2 uRes; uniform float uReflY,uReflOn; uniform vec3 uBoxMin,uBoxMax; float gWet=0.,gRim=0.; vec2 gSl=vec2(0.); ${NOISE}
      // beads and small pools of water: height above the stone, and its slope
      float drops(vec2 p,float s,float dens,out vec2 g){ vec2 q=p*s,i=floor(q); g=vec2(0.); float h=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 c=i+vec2(x,y); float a=wh(c+3.7); if(a>dens) continue; vec2 o=c+.3+.4*vec2(wh(c+1.3),wh(c+8.1)); vec2 d=q-o; d+=.10*vec2(sin(d.y*9.+a*40.),cos(d.x*8.+a*70.)); float r=.12+.26*wh(c+5.5), k=length(d)/r; if(k<1.){ h=1.-k*k; g=d/r*(k*k*1.2+.15); } } return h; }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        { float m=wf(vWp.xz*.11+vWp.y*.17), m2=wf(vWp.zx*.9+vWp.y); diffuseColor.rgb*=1.+${macro.toFixed(2)}*((m-.47)*2.6+(m2-.47)*.7);
          ${wet ? `float up=smoothstep(.985,.999,vWn.y), nearW=${wet}; float f=wf(vWp.xz*.45+20.); float dn=nearW*smoothstep(.30,.62,f); vec2 g1,g2; float h=drops(vWp.xz,2.1,dn*.62,g1); float h2=drops(vWp.xz+7.,5.2,dn*.75,g2); if(h>0.){ gWet=smoothstep(0.,.10,h); gSl=g1; } else if(h2>0.){ gWet=smoothstep(0.,.16,h2); gSl=g2; } float pl=smoothstep(.60,.625,wf(vWp.xz*.33+31.)+.18*nearW-.12); if(pl>gWet){ gWet=pl*step(.001,nearW); gSl=vec2(0.); } gWet*=up; gRim=gWet*(1.-gWet)*4.; diffuseColor.rgb*=mix(1.,.80,gWet)*(1.-.35*gRim);` : ''}
          ${wax ? `vec3 e0=vWp-uBoxMin,e1=uBoxMax-vWp; float ed=min(min(e0.x,e1.x),min(e0.z,e1.z)); float wx=smoothstep(.10,.0,ed+(m2-.5)*.05)*smoothstep(.10,.0,e1.y+(m2-.5)*.03)*(.4+.6*wf(vec2(vWp.x+vWp.z,1.)*3.)); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.40,.38),wx*${wax.toFixed(2)});` : ''} }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.03,gWet);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if(gWet>0.) normal=normalize(mix(normal,normalize((viewMatrix*vec4(gSl.x,1.,gSl.y,0.)).xyz),gWet));')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        ${refl ? `if(uReflOn>.5){ float pm=(1.-smoothstep(.01,.05,abs(vWp.y-uReflY)))*smoothstep(.97,.995,vWn.y); if(pm>.001){ vec3 nW=inverseTransformDirection(normal,viewMatrix); vec2 suv=gl_FragCoord.xy/uRes; suv.x=1.-suv.x; suv+=nW.xz*vec2(.05,.09); float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.); float F=.036+.964*pow(1.-nv,5.);
          vec3 R=min(textureLod(uRefl,clamp(suv,.002,.998),mix(${(2.6).toFixed(1)},.4,gWet)).rgb,vec3(7.)); reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,R*F*${refl.toFixed(2)},pm); } }` : ''}`)
      .replace('#include <opaque_fragment>', 'outgoingLight=min(outgoingLight,vec3(40.));\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => ['p', macro, refl, wet, wax].join('|'); return mat;
}

const WET = {
  bathroom: 'max(smoothstep(8.5,4.2,length((vWp.xz-vec2(.8,-12.))*vec2(1.,.82))), smoothstep(6.5,2.,length((vWp.xz-vec2(-3.2,20.))*vec2(1.,.7)))*.9)',
  kitchen: 'smoothstep(7.4,3.4,length((vWp.xz-vec2(.9,-6.8))*vec2(1.,.62)))',
};
/** textures each room bakes for itself, on top of BASE */
export const BASE = ['porcelain', 'terry', 'oak', 'walnut', 'poplin', 'wool', 'leather', 'skin', 'steel', 'grip', 'plaster'];
export const OWN = { bathroom: ['terrazzo', 'zellige', 'hex'], desk: ['ash', 'carpet', 'tweed', 'cork'], kitchen: ['cork', 'marble', 'metro', 'lino', 'gingham', 'inox', 'cheese', 'crust'] };

export function makeMaterials(tex, id) {
  const std = (t, o = {}) => new THREE.MeshStandardMaterial({ map: tex[t].map, normalMap: tex[t].normalMap, roughnessMap: tex[t].ormMap, aoMap: tex[t].ormMap, roughness: 1, ...o });
  const metal = (color, roughness = 0.24, o = {}) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, roughnessMap: tex.porcelain.ormMap, normalMap: tex.steel.normalMap, normalScale: new THREE.Vector2(0.12, 0.12), ...o });
  const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, ...o });
  const M = {
    tex, std, metal, phys,
    porcelain: polish(std('porcelain'), { macro: 0.03 }), plaster: polish(std('plaster'), { macro: 0.08 }),
    oak: polish(std('oak'), { macro: 0.1 }), walnut: polish(std('walnut'), { macro: 0.12 }), dark: new THREE.MeshStandardMaterial({ color: 0x14110e, roughness: 0.9 }),
    brass: metal(0xc49e62, 1.9, {}), chrome: metal(0xe6e6e8, 1.0), blackSteel: phys(0x17191a, { roughness: 0.42 }), steel: new THREE.MeshStandardMaterial({ map: tex.steel.map, normalMap: tex.steel.normalMap, roughnessMap: tex.steel.ormMap, metalness: 1 }),
    paint: phys(0xe9e2d2, { roughness: 0.42 }), glass: phys(0xffffff, { roughness: 0.03, transparent: true, opacity: 0.14, depthWrite: false }),
  };
  M.front = M.walnut; M.knob = M.brass;
  if (id === 'bathroom') Object.assign(M, { terrazzo: polish(std('terrazzo'), { macro: 0.07, refl: 1, wet: WET.bathroom }), tile: polish(std('zellige'), { macro: 0.16 }), floor: polish(std('hex'), { macro: 0.12 }) });
  if (id === 'desk') { const cloth = (t, c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, map: tex[t].map, normalMap: tex[t].normalMap, roughnessMap: tex[t].ormMap, aoMap: tex[t].ormMap, roughness: 1, sheen: 0.6, sheenRoughness: 0.6, sheenColor: new THREE.Color(c).multiplyScalar(0.3), ...o });
    Object.assign(M, { ash: polish(std('ash'), { macro: 0.06, refl: 0.8 }), floor: polish(std('carpet'), { macro: 0.1 }), seat: cloth('tweed', 0xe08a5a), tray: polish(phys(0x8fc7b0, { roughness: 0.3, clearcoat: 0.25, clearcoatRoughness: 0.25, normalMap: tex.porcelain.normalMap }), { macro: 0.04 }), panel: polish(phys(0x3b4146, { roughness: 0.6 }), { macro: 0.1 }), duct: phys(0xd9d6cc, { roughness: 0.42 }), cork: std('cork'), wall: polish(std('plaster', { color: 0xe6ddcb }), { macro: 0.06 }), back: phys(0x222528, { roughness: 0.6 }) }); M.front = M.ash; }
  if (id === 'kitchen') Object.assign(M, { marble: polish(std('marble'), { macro: 0.05, refl: 1, wet: WET.kitchen }), hob: polish(phys(0x0b0c0e, { roughness: 0.09, clearcoat: 1, clearcoatRoughness: 0.03 }), { macro: 0.0, refl: 1.1 }), inox: polish(new THREE.MeshStandardMaterial({ map: tex.inox.map, normalMap: tex.inox.normalMap, roughnessMap: tex.inox.ormMap, metalness: 1 }), { macro: 0.05 }), wok: new THREE.MeshStandardMaterial({ map: tex.inox.map, color: 0x7d746e, normalMap: tex.inox.normalMap, roughnessMap: tex.inox.ormMap, roughness: 1.5, metalness: 0.9 }), cabinet: polish(phys(0x2f5d6b, { roughness: 0.5, normalMap: tex.oak.normalMap, normalScale: new THREE.Vector2(0.25, 0.25) }), { macro: 0.07 }), tile: polish(std('metro'), { macro: 0.05 }), floor: polish(std('lino'), { macro: 0.06 }), gingham: polish(std('gingham'), { macro: 0.05 }), wall: polish(std('plaster', { color: 0xfff0c2 }), { macro: 0.06 }) }), M.front = M.cabinet;
  M.ledge = (base, box, color = 0xffffff) => polish(std(base, { color }), { macro: 0.05, box, wax: 0.7 });
  M.terry = (color) => new THREE.MeshPhysicalMaterial({ color, map: tex.terry.map, normalMap: tex.terry.normalMap, roughnessMap: tex.terry.ormMap, aoMap: tex.terry.ormMap, roughness: 1, sheen: 0.9, sheenRoughness: 0.6, sheenColor: new THREE.Color(color).multiplyScalar(0.35), side: THREE.DoubleSide });
  return M;
}

/** Projects UVs from the dominant axis of each face, so no surface is ever stretched. */
export function boxUV(geo, tile, off = [0, 0]) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i); const [u, v] = ay >= ax && ay >= az ? [x, z] : ax >= az ? [z, y] : [x, y]; uv[i * 2] = u / tile + off[0]; uv[i * 2 + 1] = v / tile + off[1]; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}

/** Triplanar detail for sculpted meshes that have no UVs. `tint` is GLSL: a = texture, ao, cv = edge wear, vTag.z = part, vOp = object position. */
export function triplanar(mat, tex, scale, { bump = 1, tint = '', rough = '' } = {}) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.tA = { value: tex.map }; s.uniforms.tN = { value: tex.normalMap }; s.uniforms.tO = { value: tex.ormMap };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tag; varying vec4 vTag; varying vec3 vOp; varying vec3 vOn;').replace('#include <beginnormal_vertex>', 'vTag=tag; vOp=position; vOn=normal; vec3 objectNormal=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vTag; varying vec3 vOp; varying vec3 vOn; uniform sampler2D tA,tN,tO; ${NOISE} vec3 tpW(){ vec3 w=pow(abs(normalize(vOn)),vec3(5.)); return w/(w.x+w.y+w.z); }
      vec3 tp(sampler2D t){ vec3 w=tpW(), p=vOp*${scale.toFixed(3)}; return texture2D(t,p.zy).rgb*w.x+texture2D(t,p.xz+.37).rgb*w.y+texture2D(t,p.xy+.71).rgb*w.z; }`)
      .replace('#include <map_fragment>', `vec3 tO3=tp(tO); { vec3 a=tp(tA); float ao=vTag.x, cv=vTag.y; ${tint || 'diffuseColor.rgb*=a*mix(.45,1.,ao);'} }`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=roughness*tO3.g; ${rough}`)
      .replace('#include <normal_fragment_maps>', `{ vec3 w=tpW(), p=vOp*${scale.toFixed(3)}; vec3 a=texture2D(tN,p.zy).xyz*2.-1., b=texture2D(tN,p.xz+.37).xyz*2.-1., c=texture2D(tN,p.xy+.71).xyz*2.-1.;
        vec3 d=(vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z)*${bump.toFixed(2)};
        vec3 T=dFdx(vOp),B=dFdy(vOp),P=dFdx(-vViewPosition),Q=dFdy(-vViewPosition); vec3 N=normal; // object to view through screen derivatives
        vec3 r1=cross(B,vOn),r2=cross(vOn,T); float det=dot(T,r1); vec3 g=(det<0.?-1.:1.)*(P*dot(d,r1)+Q*dot(d,r2))/max(abs(det),1e-12); float gl=length(g); if(gl>1e-9) g*=min(1.,length(d)/gl); normal=normalize(N+g*step(1e-14,abs(det))); }`);
  };
  mat.customProgramCacheKey = () => 'tp' + scale + bump + tint + rough; return mat;
}
