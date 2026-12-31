// Renderer, light, planar reflections and the film stock.
import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, SMAAEffect, SMAAPreset, Effect, DepthOfFieldEffect, BlendFunction, ToneMappingEffect, ToneMappingMode } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { SUN } from './atmosphere.js';
import { flat } from './materials.js';
import { patchShaders, useRoom, ROOM } from './gi.js';

class FilmEffect extends Effect { constructor() { super('Film', /* glsl */`
  uniform float uT,uFish,uFade,uBlur; uniform vec2 uDir;
  float hs(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  void mainUv(inout vec2 uv){ if(uFish>.001){ vec2 c=(uv-.5)*vec2(aspect,1.); float r=length(c)/.5; float k=uFish*.5; vec2 d=c*(1.-k*.42+k*.26*r*r)/(1.-k*.42+k*.26*(aspect*aspect+1.)); // normalised: the corners stay on the picture
 uv=d/vec2(aspect,1.)+.5; } }
  void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){ vec3 c=i.rgb; vec2 q=uv-.5; float l=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(l),c,1.07); c=mix(c,c*vec3(.955,1.0,1.045),1.-smoothstep(.0,.42,l)); c=mix(c,c*vec3(1.035,1.0,.955),smoothstep(.45,1.,l)); c=c*1.035-.010; c=mix(c,c*c*(3.-2.*c),.28);
    float v=dot(q*vec2(1.,.92),q*vec2(1.,.92)); c*=1.-.55*smoothstep(.12,.62,v)-uFish*.55*smoothstep(.17,.42,v);
    c+=(hs(uv*resolution+fract(uT*7.13)*913.)-.5)*(.007+.030*sqrt(max(l,0.))*(1.-.6*l)); c*=uFade; o=vec4(max(c,0.),i.a); }`,
  { blendFunction: BlendFunction.NORMAL, uniforms: new Map([['uT', new THREE.Uniform(0)], ['uFish', new THREE.Uniform(0)], ['uFade', new THREE.Uniform(1)], ['uBlur', new THREE.Uniform(0)], ['uDir', new THREE.Uniform(new THREE.Vector2())]]) }); } }

class GuardEffect extends Effect { constructor() { super('Guard', 'void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){ vec3 c=i.rgb; bvec3 b=equal(c,c); if(!all(b)||any(isinf(c))||any(isnan(c))) c=vec3(.02); o=vec4(clamp(c,0.,40.),1.); }', { blendFunction: BlendFunction.NORMAL }); } }

export const QUALITY = {
  low: { px: 1.25, shadow: 1024, refl: 0, mirror: 0, ao: false, dof: false, tex: 512, span: 20 },
  high: { px: 1.5, shadow: 4096, refl: 0.5, mirror: 0.6, ao: 'Medium', dof: true, tex: 2048, span: 24 },
  ultra: { px: 2, shadow: 8192, refl: 0.75, mirror: 0.85, ao: 'High', dof: true, tex: 2048, span: 26 },
};
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class Stage {
  constructor(canvas, qname) {
    const q = this.q = QUALITY[qname] || QUALITY.high; patchShaders();
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: true }); r.setPixelRatio(Math.min(devicePixelRatio, q.px)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0.5, 0.5, 0.45);
    this.cam = new THREE.PerspectiveCamera(52, 1, 0.06, 420);
    const sun = this.sun = new THREE.DirectionalLight(new THREE.Color(1.0, 0.80, 0.58), 15); sun.castShadow = true; const c = sun.shadow.camera; sun.shadow.mapSize.setScalar(q.shadow); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.011; sun.shadow.radius = 2.4; c.near = 1; c.far = 190; s.add(sun, sun.target); this.span(q.span);
    const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.refl = q.refl ? rt() : null; this.glass = q.mirror ? rt() : null; this.rcam = new THREE.PerspectiveCamera(); this.pm = new THREE.PMREMGenerator(r); this.fr = new THREE.Frustum();
  }
  span(S) { const c = this.sun.shadow.camera; this.shadowSpan = S; c.left = -S; c.right = S; c.top = S; c.bottom = -S; c.updateProjectionMatrix(); this.sun.shadow.needsUpdate = true; }
  /** one shadow box follows the skater and is snapped to texels */
  follow(p, ahead) { const t = this.sun.target.position, px = 2 * this.shadowSpan / this.q.shadow * 8; t.set(Math.round((p.x + ahead.x) / px) * px, Math.round(p.y / px) * px, Math.round((p.z + ahead.z) / px) * px); this.sun.position.copy(t).addScaledVector(SUN, 90); this.sun.target.updateMatrixWorld(); }
  /** light the room with what it actually sees: one probe over the counter, corrected for the walls in the shader */
  room(level, room, hide = []) {
    const l = level.light; useRoom(level); this.mirror = room.mirror; if (room.mirror) room.mirror.uniforms.uRes.value.copy(flat.uRes.value); this.sun.color.setRGB(...l.color); this.sun.intensity = l.power * 1.304; this.scene.updateMatrixWorld(true); this.env(hide); room.outside.userData.dim(); this.sun.intensity = l.power; // the eye squints at the window, the walls do not
  }
  /** Deixa os programas de imagem prontos antes do primeiro desenho, sem parar a tela. Com o mesmo tipo de alvo e um ambiente de mentira, que mudam o programa. */
  async preparar() {
    if (!this.scene.environment) { const s = new THREE.Scene(); s.background = new THREE.Color(0.4, 0.38, 0.34); this.envRT = this.pm.fromScene(s); this.scene.environment = this.envRT.texture; }
    const alvo = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); this.r.setRenderTarget(alvo); const pronto = this.r.compileAsync(this.scene, this.cam); this.r.setRenderTarget(null); await pronto; alvo.dispose();
  }
  env(hide = []) {
    this.scene.environment = null;
    const set = (t) => { this.envRT?.dispose(); this.envRT = t; this.scene.environment = t.texture; }; if (!this.scene.environment) { const s = new THREE.Scene(); s.background = new THREE.Color(0.4, 0.38, 0.34); set(this.pm.fromScene(s)); }
    const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(0.1, 400, rt), v = hide.map(o => o.visible), S = this.shadowSpan; hide.forEach(o => (o.visible = false)); cc.position.copy(ROOM.probe); this.span(52); this.follow(V(-20, 0, 5), V());
    for (let i = 0; i < 2; i++) { cc.update(this.r, this.scene); set(this.pm.fromCubemap(rt.texture)); } hide.forEach((o, i) => (o.visible = v[i])); this.span(S); rt.dispose();
  }
  post() {
    const c = this.comp = new EffectComposer(this.r, { frameBufferType: THREE.HalfFloatType, multisampling: 0 }); c.addPass(new RenderPass(this.scene, this.cam));
    if (this.q.ao) { const ao = this.ao = new N8AOPostPass(this.scene, this.cam, 4, 4); ao.configuration.aoRadius = 1.1; ao.configuration.distanceFalloff = 0.7; ao.configuration.intensity = 2.4; ao.configuration.color = new THREE.Color(0.03, 0.022, 0.016); ao.configuration.gammaCorrection = false; ao.setQualityMode(this.q.ao); ao.configuration.halfRes = this.q.ao !== 'High'; c.addPass(ao); }
    this.film = new FilmEffect(); this.bloom = new BloomEffect({ intensity: 0.32, luminanceThreshold: 2.2, luminanceSmoothing: 0.5, mipmapBlur: true, radius: 0.8 }); const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    c.addPass(new EffectPass(this.cam, new GuardEffect())); // one bad pixel must never reach the bloom
    if (this.q.dof) { this.dof = new DepthOfFieldEffect(this.cam, { worldFocusDistance: 4, worldFocusRange: 26, bokehScale: 1.8, resolutionScale: 0.5 }); c.addPass(new EffectPass(this.cam, this.dof)); }
    c.addPass(new EffectPass(this.cam, this.bloom, tone, new SMAAEffect({ preset: SMAAPreset.HIGH }))); c.addPass(new EffectPass(this.cam, this.film));
  }
  focus(d, wide) { const m = this.dof.cocMaterial; m.focusDistance = d; m.focusRange = wide ? 60 : 10 + d * 4; }
  scale(k) { const p = this.r.getPixelRatio() * k; if (p < 0.7) return false; this.r.setPixelRatio(p); this.size(innerWidth, innerHeight); return true; }
  size(w, h) { this.r.setSize(w, h, false); this.comp?.setSize(w, h); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); const d = this.r.getDrawingBufferSize(new THREE.Vector2()); flat.uRes.value.copy(d); this.mirror?.uniforms.uRes.value.copy(d); this.refl?.setSize(Math.round(d.x * this.q.refl), Math.round(d.y * this.q.refl)); this.glass?.setSize(Math.round(d.x * this.q.mirror), Math.round(d.y * this.q.mirror)); }
  /** draws the scene as seen in the plane dot(n,p)=d, read back in the shader at 1-u */
  reflect(n, d, target) {
    const c = this.cam, m = this.rcam, F = new THREE.Matrix4().set(1 - 2 * n.x * n.x, 0, 0, 2 * d * n.x, 0, 1 - 2 * n.y * n.y, 0, 2 * d * n.y, 0, 0, 1 - 2 * n.z * n.z, 2 * d * n.z, 0, 0, 0, 1); // axis-aligned planes only
    m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.projectionMatrix.copy(c.projectionMatrix); m.matrixWorld.multiplyMatrices(F, c.matrixWorld).multiply(new THREE.Matrix4().makeScale(-1, 1, 1)); m.matrixWorldInverse.copy(m.matrixWorld).invert();
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, n.clone().multiplyScalar(d - 0.004)).applyMatrix4(m.matrixWorldInverse), P = m.projectionMatrix.elements, cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), Q = new THREE.Vector4((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cp.multiplyScalar(2 / cp.dot(Q)); P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w; m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
    const r = this.r, auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(target); r.clear(); r.render(this.scene, m); r.setRenderTarget(null); r.shadowMap.autoUpdate = auto;
  }
  render(dt, t, y) {
    const c = this.cam, M = this.mirror; this.r.info.reset(); this.r.shadowMap.autoUpdate = true; c.updateMatrixWorld(); flat.uReflOn.value = 0;
    if (M && this.glass) { const see = c.position.x < M.x - 0.03 && this.fr.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)).intersectsBox(M.box); M.uniforms.uOn.value = 0; M.uniforms.t.value = null; if (see) { M.mesh.visible = false; this.reflect(V(-1, 0, 0), -M.x, this.glass); M.mesh.visible = true; M.uniforms.t.value = this.glass.texture; } M.see = see; }
    if (this.refl && c.position.y > y + 0.05) { flat.uRefl.value = null; flat.uReflY.value = y; this.reflect(V(0, 1, 0), y, this.refl); flat.uRefl.value = this.refl.texture; flat.uReflOn.value = 1; }
    if (M) M.uniforms.uOn.value = M.see ? 1 : 0; this.film.uniforms.get('uT').value = t % 97; this.comp.render(dt);
  }
}
