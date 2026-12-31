// Indirect light. A grid of probes (first-order harmonics, two bounces and more) is baked offline by `npm run bake`
// and every standard material reads it instead of a single room-wide ambient. Reflections come from one environment
// map that is corrected for the walls of the room and dimmed by how much light really reaches the spot.
import * as THREE from 'three';
import { baixar } from '../baixar.js';
import { SUN } from './atmosphere.js';

/** all the rooms are the same box; what differs is the window, the sun and what stands in it */
export const ROOM = { min: new THREE.Vector3(-52, -15, -29.5), max: new THREE.Vector3(7.5, 38, 36), probe: new THREE.Vector3(-4.5, 5.2, 6) };
export const GRID = { min: new THREE.Vector3(-51, -14.2, -28.6), step: new THREE.Vector3(1.52, 1.52, 1.52), n: [39, 25, 43] }; // the last row of each axis sits just inside the wall
const N = GRID.n, COUNT = N[0] * N[1] * N[2];
const blank = () => { const t = new THREE.Data3DTexture(new Uint16Array(4), 1, 1, 1); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.needsUpdate = true; return t; };
const U = { giS: { value: SUN }, giWin: { value: new THREE.Vector4() }, giWz: { value: new THREE.Vector4() }, giR: { value: blank() }, giG: { value: blank() }, giB: { value: blank() }, giOn: { value: 0 }, giGain: { value: 2.0 }, giMin: { value: GRID.min }, giInv: { value: new THREE.Vector3(1 / GRID.step.x, 1 / GRID.step.y, 1 / GRID.step.z) }, giN: { value: new THREE.Vector3(...N) }, giB0: { value: ROOM.min }, giB1: { value: ROOM.max }, giP: { value: ROOM.probe }, giAmb: { value: new THREE.Color(0, 0, 0) } };

const FN = /* glsl */`
#ifdef GI
  uniform sampler3D giR,giG,giB; uniform vec3 giMin,giInv,giN,giB0,giB1,giP,giAmb; uniform float giOn,giGain; uniform vec3 giS; uniform vec4 giWin,giWz;
  float giE(vec4 s,vec3 n){ float r0=max(s.x,1e-5); vec3 r1=s.yzw; float l=max(length(r1),1e-6), k=min(l/r0,.98), q=.5*(1.+dot(r1/l,n)), p=1.+2.*k, a=(1.-k)/(1.+k); return r0*(a+(1.-a)*(p+1.)*pow(max(q,1e-4),p)); }
  vec3 giAt(vec3 p,vec3 n){ if(giOn<.5) return giAmb; vec3 c=((p+n*.75-giMin)*giInv+.5)/giN; return vec3(giE(texture(giR,c),n),giE(texture(giG,c),n),giE(texture(giB,c),n))*giGain*vec3(.95,1.,1.10); }
  vec3 giW(){ return cameraPosition-transpose(mat3(viewMatrix))*vViewPosition; }
  float giSun(){ vec3 p=giW(); float t=(giWz.x-p.z)/giS.z; if(t<=0.) return 1.; vec2 q=p.xy+giS.xy*t, a=(q-giWin.xz)/(giWin.yw-giWin.xz)*giWz.yz, c=(giWin.yw-giWin.xz)/giWz.yz; float w=.006*t+.02; vec2 e=min(q-giWin.xz,giWin.yw-q)-giWz.w*1.8, b=abs(fract(a+.5)-.5)*c-giWz.w; vec2 k=smoothstep(-w,w,e)*smoothstep(-w,w,b); return k.x*k.y; }
  float giL(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
  vec3 giBox(vec3 P,vec3 R){ vec3 a=(giB1-P)/R,b=(giB0-P)/R,t=max(a,b); float d=max(min(min(t.x,t.y),t.z),.05); return P+R*d-giP; }
#endif`;
export function patchShaders() {
  let c = THREE.ShaderChunk.envmap_physical_pars_fragment; const must = (a, b) => { if (!(a instanceof RegExp ? a.test(c) : c.includes(a))) throw new Error('three.js changed: ' + a); c = c.replace(a, () => b); };
  must('#ifdef USE_ENVMAP', '#ifdef USE_ENVMAP\n' + FN);
  must('return PI * envMapColor.rgb * envMapIntensity;', '#ifdef GI\n return PI*giAt(giW(),worldNormal);\n #else\n return PI * envMapColor.rgb * envMapIntensity;\n #endif');
  must(/vec4 envMapColor = textureLod\( envMap, envMapRotation \* reflectVec, roughnessToMip\( roughness \) \);\s*return envMapColor\.rgb \* envMapIntensity;/, `
    #ifdef GI
      vec3 gp=giW(); float gk=clamp(giL(giAt(gp,reflectVec))/max(giL(giAt(giP,reflectVec)),1e-3),0.,1.35); vec4 envMapColor=textureLod(envMap,giBox(gp,reflectVec),roughnessToMip(roughness)); return envMapColor.rgb*envMapIntensity*mix(1.,gk,giOn*(.55+.45*smoothstep(.05,.5,roughness)));
    #else
      vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) ); return envMapColor.rgb * envMapIntensity;
    #endif`);
  THREE.ShaderChunk.envmap_physical_pars_fragment = c;
  c = THREE.ShaderChunk.lights_fragment_begin; must('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n#ifdef GI\n directLight.color*=giSun();\n#endif'); THREE.ShaderChunk.lights_fragment_begin = c;
}
/** every lit material in the scene joins in */
export function light(root) {
  root.traverse(o => { for (const m of [].concat(o.material || [])) { if (!m.isMeshStandardMaterial || m.userData.gi) continue; m.userData.gi = true; const f = m.onBeforeCompile, key = m.customProgramCacheKey(); m.defines = { ...m.defines, GI: '' }; m.onBeforeCompile = (s, r) => { f.call(m, s, r); Object.assign(s.uniforms, U); }; m.customProgramCacheKey = () => key + '|gi'; m.needsUpdate = true; } });
}
const tex3 = (d) => { const t = new THREE.Data3DTexture(d, ...N); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const use = (R, G, B) => { for (const [k, d] of [['giR', R], ['giG', G], ['giB', B]]) { U[k].value.dispose(); U[k].value = tex3(d); } U.giOn.value = 1; };

/** the window: opening and glazing bars. The sun only gets in through here, so its shadow is worked out exactly, soft edges and all. */
export function useRoom({ window: w, light: l }) { U.giWin.value.set(...w.x, ...w.y); U.giWz.value.set(w.z, w.cols, w.rows, w.bar); SUN.set(...l.sun).normalize(); ROOM.probe.set(...l.probe); }
export async function loadGI(file) {
  try { const a = new Uint16Array(await baixar(file.replace('.bin', '.luz'))); if (a.length !== COUNT * 12) throw 0; use(a.slice(0, COUNT * 4), a.slice(COUNT * 4, COUNT * 8), a.slice(COUNT * 8)); return true; }
  catch { U.giOn.value = 0; U.giAmb.value.setRGB(0.42, 0.40, 0.37); return false; }
}

/** Renders the room from every probe and integrates on the GPU. solid(p) says which probes are buried in furniture. */
export async function bakeGI(renderer, scene, { bounces = 3, solid, onProgress = () => {} }) {
  const S = 16, rt = new THREE.WebGLCubeRenderTarget(S, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(0.05, 400, rt); scene.add(cc);
  const W = 256, H = Math.ceil(COUNT * 4 / W), out = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { t: { value: rt.texture }, x0: { value: 0 } }, vertexShader: 'in vec3 position; void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `precision highp float; uniform samplerCube t; uniform float x0; out vec4 o;
    void main(){ int c=int(gl_FragCoord.x-x0); vec4 a=vec4(0.), g=vec4(0.), b=vec4(0.); float w=0.; for(int f=0;f<6;f++)for(int y=0;y<${S};y++)for(int x=0;x<${S};x++){ vec2 p=(vec2(x,y)+.5)/${S}.*2.-1.; vec3 d=f==0?vec3(1.,p):f==1?vec3(-1.,p):f==2?vec3(p.x,1.,p.y):f==3?vec3(p.x,-1.,p.y):f==4?vec3(p,1.):vec3(p,-1.); float l2=dot(d,d), k=1./(l2*sqrt(l2)); vec3 L=min(textureLod(t,d,0.).rgb,vec3(60.)); vec3 n=d/sqrt(l2); vec4 h=vec4(1.,n)*k; a+=h*L.r; g+=h*L.g; b+=h*L.b; w+=k; } o=(c==0?a:c==1?g:c==2?b:vec4(0.))/w; }` })); q.frustumCulled = false;
  const qs = new THREE.Scene().add(q), qc = new THREE.Camera(), P = []; for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) P.push(new THREE.Vector3(GRID.min.x + i * GRID.step.x, GRID.min.y + j * GRID.step.y, GRID.min.z + k * GRID.step.z));
  const gain = U.giGain.value; U.giGain.value = 1; /* and the tint is close enough to one */ const bad = P.map(p => solid(p)), auto = renderer.shadowMap.autoUpdate; const tone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; let packed;
  for (let b = 0; b < bounces; b++) {
    if (b === 0) U.giOn.value = 0, U.giAmb.value.setRGB(0, 0, 0); renderer.shadowMap.autoUpdate = true;
    for (let i = 0; i < COUNT; i++) { if (bad[i]) continue; cc.position.copy(P[i]); cc.update(renderer, scene); renderer.shadowMap.autoUpdate = false; const x = (i * 4) % W, y = Math.floor(i * 4 / W); q.material.uniforms.x0.value = x; out.viewport.set(x, y, 4, 1); out.scissor.set(x, y, 4, 1); out.scissorTest = true; renderer.setRenderTarget(out); const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(qs, qc); renderer.autoClear = ac; renderer.setRenderTarget(null); if (i % 400 === 0) { onProgress((b + i / COUNT) / bounces); await new Promise(r => setTimeout(r)); } }
    const f = new Float32Array(W * H * 4); renderer.readRenderTargetPixels(out, 0, 0, W, H, f);
    // probes inside solids borrow from their neighbours, so nothing dark leaks through the surfaces
    const ok = bad.map(v => !v), D = [0, 1, 2].map(() => new Float32Array(COUNT * 4)); for (let i = 0; i < COUNT; i++) for (let c = 0; c < 3; c++) for (let s = 0; s < 4; s++) D[c][i * 4 + s] = f[(i * 4 + c) * 4 + s];
    for (let pass = 0; pass < 6; pass++) { const add = []; for (let i = 0; i < COUNT; i++) { if (ok[i]) continue; const ix = i % N[0], iy = Math.floor(i / N[0]) % N[1], iz = Math.floor(i / (N[0] * N[1])); let w = 0; const v = new Float32Array(12); for (let z = -1; z <= 1; z++) for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const a = ix + x, bb = iy + y, c = iz + z; if (a < 0 || bb < 0 || c < 0 || a >= N[0] || bb >= N[1] || c >= N[2]) continue; const j = a + N[0] * (bb + N[1] * c); if (!ok[j]) continue; const k = 1 / (x * x + y * y + z * z); w += k; for (let s = 0; s < 12; s++) v[s] += k * D[s >> 2][j * 4 + (s & 3)]; } if (w) add.push([i, v, w]); } for (const [i, v, w] of add) { ok[i] = true; for (let s = 0; s < 12; s++) D[s >> 2][i * 4 + (s & 3)] = v[s] / w; } }
    packed = D.map(a => Uint16Array.from(a, v => THREE.DataUtils.toHalfFloat(v))); use(...packed);
  }
  renderer.shadowMap.autoUpdate = auto; renderer.toneMapping = tone; U.giGain.value = gain; scene.remove(cc); rt.dispose(); out.dispose(); const all = new Uint16Array(COUNT * 12); packed.forEach((a, i) => all.set(a, i * COUNT * 4)); return all;
}
