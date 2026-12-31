import * as THREE from 'three';
/** Sparks and dust in one tiny pooled system; sparks are stretched along their velocity. */
export class Particles {
  constructor(scene, n = 700) {
    this.n = n; this.i = 0; this.p = Array.from({ length: n }, () => ({ l: 0 })); const mk = (add) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('a', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('v', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.instanceCount = 0;
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: `attribute vec4 a,v; varying vec2 q; varying float L; void main(){ q=position.xy; L=v.w; vec4 c=viewMatrix*vec4(a.xyz,1.); vec3 d=(viewMatrix*vec4(v.xyz,0.)).xyz; ${add ? 'vec2 t=normalize(d.xy+1e-4); vec2 o=t*position.y*(a.w*2.+length(d)*.011)+vec2(-t.y,t.x)*position.x*a.w;' : 'vec2 o=position.xy*a.w;'} c.xy+=o; gl_Position=projectionMatrix*c; }`, fragmentShader: add ? 'varying vec2 q; varying float L; void main(){ float f=exp(-dot(q,q)*3.); gl_FragColor=vec4(mix(vec3(9.,2.2,.4),vec3(18.,11.,5.),L)*f*L,1.); }' : 'varying vec2 q; varying float L; void main(){ float f=smoothstep(1.,.0,length(q)); gl_FragColor=vec4(vec3(.62,.54,.46),f*f*L*.16); }' });
      const o = new THREE.Mesh(g, m); o.frustumCulled = false; scene.add(o); return o; }; this.sp = mk(true); this.du = mk(false);
  }
  emit(k, p, v, spread, size, life) { const q = this.p[this.i = (this.i + 1) % this.n], r = () => (Math.random() - 0.5) * 2 * spread; Object.assign(q, { k, x: p.x, y: p.y, z: p.z, vx: v.x + r(), vy: v.y + Math.abs(r()) * 0.8, vz: v.z + r(), s: size * (0.6 + Math.random() * 0.8), l: life * (0.5 + Math.random()), m: life }); q.m = q.l; }
  update(dt, floor) { const c = [0, 0], M = [this.sp, this.du]; for (const q of this.p) { if (q.l <= 0) continue; q.l -= dt; if (q.k === 0) { q.vy -= 9.8 * dt; if (q.y < floor + 0.01 && q.vy < 0) { q.vy *= -0.35; q.vx *= 0.7; q.vz *= 0.7; } } else { q.vx *= 1 - 2.5 * dt; q.vy *= 1 - 2 * dt; q.vz *= 1 - 2.5 * dt; q.s += dt * 0.35; } q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.l <= 0) continue; const g = M[q.k].geometry, i = c[q.k]++; g.attributes.a.setXYZW(i, q.x, q.y, q.z, q.s); g.attributes.v.setXYZW(i, q.vx, q.vy, q.vz, q.l / q.m); } M.forEach((m, k) => { m.geometry.instanceCount = c[k]; m.visible = c[k] > 0; m.geometry.attributes.a.needsUpdate = m.geometry.attributes.v.needsUpdate = true; }); }
}

/** Where the wheels went sideways: a thin film pushed aside, gone in a few seconds. One strip per truck, cut whenever he lifts off. */
export class Smear {
  constructor(scene, n = 260) {
    this.n = n; this.i = 0; this.last = [null, null]; const g = this.g = new THREE.BufferGeometry(), ix = []; for (let i = 0; i < n; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setIndex(ix);
    for (const [k, c] of [['position', 3], ['a', 3]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 4 * c), c).setUsage(THREE.DynamicDrawUsage)); this.t = 0; this.u = { uT: { value: 0 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: this.u, vertexShader: 'attribute vec3 a; varying vec3 q; uniform float uT; void main(){ q=vec3(a.x,a.y*exp(-(uT-a.z)*.9)*step(uT-a.z,5.),position.x*31.+position.z*47.); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 q; void main(){ float e=abs(q.x), w=smoothstep(1.,.35,e)*(.65+.35*sin(q.x*17.+sin(q.z)*2.)); float o=q.y*w*.34; if(o<.004) discard; gl_FragColor=vec4(vec3(.055,.05,.045),o); }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh);
  }
  lift() { this.last = [null, null]; }
  put(k, p, u, v, on) {
    const l = this.last[k]; if (!on) { this.last[k] = null; return; } const s = new THREE.Vector3().crossVectors(u, v).normalize().multiplyScalar(0.03 + 0.035 * on), c = { a: p.clone().add(s), b: p.clone().sub(s), p: p.clone(), on }; if (!l) { c.on = 0; this.last[k] = c; return; } if (l.p.distanceToSquared(p) < 0.0036) return; this.last[k] = c; if (l.p.distanceToSquared(p) > 1) return;
    const i = this.i = (this.i + 1) % this.n, P = this.g.attributes.position, A = this.g.attributes.a, t = this.t; [[l.a, 1, l.on], [l.b, -1, l.on], [c.a, 1, on], [c.b, -1, on]].forEach(([q, x, o], j) => { P.setXYZ(i * 4 + j, q.x, q.y, q.z); A.setXYZ(i * 4 + j, x, o, t); }); P.needsUpdate = A.needsUpdate = true; this.till = t + 5; this.mesh.visible = true;
  }
  update(dt) { this.t += dt; this.u.uT.value = this.t; if (this.mesh.visible && this.t > this.till) this.mesh.visible = false; }
}

/** What was in the briefcase. Sheets fall like sheets: they slide on the air sideways to their own face. */
export class Papers {
  constructor(scene, n = 44) {
    const g = new THREE.PlaneGeometry(0.21, 0.297, 4, 6).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.9 * p.getX(i) ** 2 + 0.25 * p.getZ(i) ** 2); g.computeVertexNormals();
    const c = document.createElement('canvas'); c.width = 512; c.height = 724; const x = c.getContext('2d'); x.fillStyle = '#f5f2ea'; x.fillRect(0, 0, 512, 724); x.fillStyle = '#23303a'; x.font = '700 34px "Avenir Next","Helvetica Neue",Arial'; x.fillText('Previsão do trimestre (v7)', 44, 80); x.fillStyle = '#9a9c9c'; for (let i = 0; i < 9; i++) x.fillRect(44, 112 + i * 21, 424 - (i * 97) % 170, 7); [70, 110, 96, 150, 128, 60, 30].forEach((h, i) => { x.fillStyle = i > 4 ? '#c8342b' : '#2c6e78'; x.fillRect(60 + i * 58, 520 - h, 38, h); }); x.fillStyle = '#23303a'; x.fillRect(44, 520, 424, 3); x.fillStyle = '#9a9c9c'; for (let i = 0; i < 6; i++) x.fillRect(44, 556 + i * 21, 424 - (i * 61) % 200, 7);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.n = n; this.mesh = new THREE.InstancedMesh(g, new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide }), n); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.visible = false; scene.add(this.mesh); this.s = [];
  }
  clear() { this.s = []; this.mesh.visible = false; }
  burst(p, v) { const r = (k) => (Math.random() - 0.5) * 2 * k; this.s = Array.from({ length: this.n }, (_, i) => ({ t: i * 0.012, p: new THREE.Vector3(p.x + r(0.12), p.y + r(0.12), p.z + r(0.12)), v: new THREE.Vector3(v.x * (0.4 + Math.random() * 0.6) + r(1.6), Math.max(0, v.y) * 0.4 + 1.6 + Math.random() * 2.6, v.z * (0.4 + Math.random() * 0.6) + r(1.6)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(r(3), r(3), r(3))), w: new THREE.Vector3(r(9), r(5), r(9)), f: null, rest: 0 })); this.mesh.visible = true; }
  update(dt, cast) {
    if (!this.s.length) return; const n = new THREE.Vector3(), m = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), nil = new THREE.Vector3(0, 0, 0), dq = new THREE.Quaternion(), ax = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    this.s.forEach((s, i) => {
      if (s.t > 0) { s.t -= dt; this.mesh.setMatrixAt(i, m.compose(s.p, s.q, nil)); return; }
      if (!s.rest) {
        n.copy(Y).applyQuaternion(s.q); const vn = s.v.dot(n), d = Math.exp(-dt * 0.35), k = 1 - Math.exp(-dt * 7.5); s.v.addScaledVector(n, -vn * k); s.v.multiplyScalar(d); s.v.y -= 9.81 * dt; ax.crossVectors(n, s.v).multiplyScalar(1.6 * dt * Math.sign(vn || 1)); s.w.add(ax); s.w.multiplyScalar(Math.exp(-dt * 1.4)); s.p.addScaledVector(s.v, dt); const w = s.w.length(); if (w > 1e-4) s.q.premultiply(dq.setFromAxisAngle(ax.copy(s.w).divideScalar(w), w * dt));
        if (s.f === null || (s.c = (s.c || 0) + dt) > 0.15) { const h = cast(s.p); s.f = h; s.c = 0; } if (s.p.y < s.f + 0.012) { s.p.y = s.f + 0.006 + i * 0.0006; s.rest = 1; }
      } else if (s.rest < 1.4) { s.rest += dt; n.copy(Y).applyQuaternion(s.q); dq.setFromUnitVectors(n, n.y < 0 ? ax.set(0, -1, 0) : Y); s.q.premultiply(new THREE.Quaternion().slerp(dq, 1 - Math.exp(-dt * 14))); s.v.multiplyScalar(Math.exp(-dt * 5)); s.p.x += s.v.x * dt; s.p.z += s.v.z * dt; }
      this.mesh.setMatrixAt(i, m.compose(s.p, s.q, one));
    }); this.mesh.instanceMatrix.needsUpdate = true;
  }
}
