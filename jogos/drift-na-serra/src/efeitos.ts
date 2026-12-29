// Poeira das rodas e marcas no chao.
import * as T from 'three';
import { type Car, slip } from './nucleo/driving.ts';
import { meters, moisture, surface } from './nucleo/map.ts';

export function criarEfeitos(cena: T.Scene, celular: boolean) {
  const N = celular ? 150 : 320, pos = new Float32Array(N * 3), dado = new Float32Array(N * 2), vel = new Float32Array(N * 3), vida = new Float32Array(N), dura = new Float32Array(N).fill(1), corpo = new Float32Array(N), tom = new Float32Array(N * 3);
  const g = new T.BufferGeometry(), aP = new T.BufferAttribute(pos, 3), aD = new T.BufferAttribute(dado, 2), aC = new T.BufferAttribute(tom, 3);
  g.setAttribute('position', aP); g.setAttribute('dado', aD); g.setAttribute('tom', aC);
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { altura: { value: 800 } },
    vertexShader: 'attribute vec2 dado;attribute vec3 tom;uniform float altura;varying float a;varying vec3 c;void main(){vec4 v=modelViewMatrix*vec4(position,1.);a=dado.y*smoothstep(1.2,4.,-v.z);c=tom;gl_PointSize=min(dado.x*altura/max(.1,-v.z),420.);gl_Position=projectionMatrix*v;vec4 p=projectionMatrix*(v+vec4(0.,0.,min(dado.x*.7,-v.z*.4),0.));gl_Position.z=p.z/p.w*gl_Position.w;}', // a nuvem se compara com o chao um pouco mais perto, para ele nao a cortar em linha reta
    fragmentShader: 'varying float a;varying vec3 c;void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.;float k=a*smoothstep(1.,.15,r);if(k<.004)discard;gl_FragColor=vec4(c*(.98-.42*q.y+.12*q.x),k);\n#include <colorspace_fragment>\n}',
  });
  const nuvem = new T.Points(g, m); nuvem.frustumCulled = false; cena.add(nuvem);
  const po = new T.Color(0xf0bb8c), barro = new T.Color(0xb06a45), cinza = new T.Color(0xded6cc), c = new T.Color();
  let vez = 0, sobra = 0;

  const M = celular ? 260 : 520, mp = new Float32Array(M * 12), ma = new Float32Array(M * 16), mg = new T.BufferGeometry(), mi: number[] = [];
  for (let i = 0; i < M; i++) mi.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  mg.setAttribute('position', new T.BufferAttribute(mp, 3)); mg.setAttribute('color', new T.BufferAttribute(ma, 4)); mg.setIndex(mi);
  const marcas = new T.Mesh(mg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); marcas.frustumCulled = false; cena.add(marcas);
  // Riscos de ar que passam pela camera em alta velocidade e no nitro. A placa de video move tudo: aqui so muda a forca.
  const R = 26, rp = new Float32Array(R * 12), rd = new Float32Array(R * 12), ri: number[] = [], rg = new T.BufferGeometry();
  for (let i = 0; i < R; i++) { for (let q = 0; q < 4; q++) { rp.set([q >> 1, q & 1 ? 1 : -1, 0], (i * 4 + q) * 3); rd.set([i * 2.39996, i * .618 % 1, .75 + i * .37 % .5], (i * 4 + q) * 3); } ri.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); }
  rg.setAttribute('position', new T.BufferAttribute(rp, 3)); rg.setAttribute('d', new T.BufferAttribute(rd, 3)); rg.setIndex(ri);
  const ar = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: { value: 0 }, forca: { value: 0 } },
    vertexShader: 'attribute vec3 d;uniform float t,forca;varying float a;void main(){float z=-26.+fract(d.y+t*d.z*1.6)*25.;vec3 l=vec3(cos(d.x),sin(d.x)*.62,0.);vec3 p=l*(3.4+3.*fract(d.y*7.3))+vec3(0.,.3,z-position.x*(1.6+2.6*forca))+vec3(-l.y,l.x,0.)*position.y*.017;a=forca*smoothstep(-26.,-14.,z)*smoothstep(-1.,-4.,z)*(1.-position.x);gl_Position=projectionMatrix*vec4(p,1.);}',
    fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(1.,.97,.9,a*.75);}',
  });
  const riscos = new T.Mesh(rg, ar); riscos.frustumCulled = false; riscos.renderOrder = 5; riscos.visible = false; cena.add(riscos);
  let mv = 0; const antes: (T.Vector3 | null)[] = [null, null], v = new T.Vector3();
  const pontas = [new T.Vector3(), new T.Vector3()];

  return {
    /** Riscos de velocidade: forca de 0 a 1. Some de todo quando nao ha nada para mostrar. */
    vento(forca: number, dt: number) { const u = ar.uniforms; u.forca.value += (forca - u.forca.value) * Math.min(1, dt * 4); u.t.value += dt; riscos.visible = u.forca.value > .02; },
    altura(px: number, fov: number) { m.uniforms.altura.value = px / (2 * Math.tan(fov * Math.PI / 360)); },
    limpar() { vida.fill(0); mp.fill(0); mg.getAttribute('position').needsUpdate = true; antes[0] = antes[1] = null; },
    atualizar(car: Car, rodas: { g: T.Object3D }[], dt: number) {
      const veloz = Math.hypot(car.forward, car.sideways), lado = Math.min(1, Math.abs(slip(car)) / .5) * Math.min(1, veloz / 8), terra = surface(car.s) === 'Gravel', umido = moisture(car.x, car.z);
      sobra += dt * (terra ? veloz * 1.5 + lado * 95 : lado > .3 || car.lock > .5 ? 45 * Math.min(1, veloz / 8) : 0) * (celular ? .5 : 1);
      if (veloz < 2) sobra = 0;
      c.copy(terra ? po : cinza); if (terra) c.lerp(barro, umido * .8);
      const vx = (Math.sin(car.yaw) * car.forward + Math.cos(car.yaw) * car.sideways) / meters, vz = (Math.sin(car.yaw) * car.sideways - Math.cos(car.yaw) * car.forward) / meters;
      for (; sobra >= 1; sobra--) {
        const i = vez = (vez + 1) % N; rodas[2 + (i & 1)].g.getWorldPosition(v);
        pos.set([v.x + (Math.random() - .5) * .5, v.y - .15, v.z + (Math.random() - .5) * .5], i * 3);
        vel.set([vx * .22 + (Math.random() - .5) * 2.4, .7 + Math.random() * (1 + lado * 1.4), vz * .22 + (Math.random() - .5) * 2.4], i * 3);
        vida[i] = dura[i] = .7 + Math.random() * (terra ? 1.3 : .7); corpo[i] = .5 + Math.random() * .5 + lado * .7; tom.set([c.r, c.g, c.b], i * 3);
      }
      for (let i = 0; i < N; i++) {
        if (vida[i] <= 0) { dado[i * 2 + 1] = 0; continue; }
        vida[i] -= dt; const t = 1 - vida[i] / dura[i];
        for (let k = 0; k < 3; k++) { pos[i * 3 + k] += vel[i * 3 + k] * dt; vel[i * 3 + k] *= 1 - 1.5 * dt; }
        dado[i * 2] = corpo[i] * (1 + 3.4 * t); dado[i * 2 + 1] = .5 * Math.min(1, t * 9) * (1 - t);
      }
      aP.needsUpdate = aD.needsUpdate = aC.needsUpdate = true;
      const marcar = veloz > 3 && (lado > .25 || car.lock > .4);
      for (const k of [0, 1]) {
        rodas[2 + k].g.getWorldPosition(pontas[k]); pontas[k].y -= .345; const p = pontas[k], a = antes[k];
        if (!marcar) { antes[k] = null; continue; }
        if (!a) { antes[k] = p.clone(); continue; }
        const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz); if (d < .5) continue;
        if (d < 6) {
          const nx = -dz / d * .15, nz = dx / d * .15, i = mv = (mv + 1) % M, op = terra ? .3 : .42;
          mp.set([a.x - nx, a.y, a.z - nz, a.x + nx, a.y, a.z + nz, p.x - nx, p.y, p.z - nz, p.x + nx, p.y, p.z + nz], i * 12);
          for (let q = 0; q < 4; q++) ma.set([.11, .035, .02, op], i * 16 + q * 4);
          mg.getAttribute('position').needsUpdate = mg.getAttribute('color').needsUpdate = true;
        }
        a.copy(p);
      }
    },
  };
}
