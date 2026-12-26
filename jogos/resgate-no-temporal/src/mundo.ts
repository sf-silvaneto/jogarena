// O que e so do Resgate no Temporal: farol, botes com pescadores, o caramelo e as luzes que se veem de longe.
import { AdditiveBlending, BufferAttribute, BufferGeometry, ConeGeometry, DoubleSide, DynamicDrawUsage, Group, IcosahedronGeometry, Mesh, Points, ShaderMaterial } from 'three';
import common from './nucleo/render/common.glsl?raw';
import { iron, rope, Yard, type Finish, type Pt } from './nucleo/boat/yard.ts';
import { randomStream } from './nucleo/simulation/math.ts';
import type { World } from './nucleo/render/world.ts';
import type { Sea } from './nucleo/ocean/spectrum.ts';
import type { Resgate } from './resgate.ts';
import { criarLitoral } from './litoral.ts';

const pele: Finish[] = [[0x8a5230, .8, 0], [0xc98d5f, .8, 0], [0x5c3420, .8, 0], [0xdba57a, .8, 0]];
const colete: Finish = [0xff7a1a, .7, 0, .22], branco: Finish = [0xf2ecdc, .6, .05], vermelho: Finish = [0xd4303a, .55, .05], cal: Finish = [0x3d5a6b, .8, 0], pedra: Finish = [0x4b463f, .9, 0], areia: Finish = [0x8d8068, .9, 0], amarelo: Finish = [0xffc933, .5, .05];

/** Pescador sentado, de colete laranja. O braco sobe para acenar. */
export function pessoa(y: Yard, [px, py, pz]: Pt, i: number, acena = true) {
  const p = pele[i % 4], q = (x: number, h: number, z: number): Pt => [px + x, py + h, pz + z];
  y.sphere(q(0, .5, 0), [.27, .36, .22], colete); y.sphere(q(0, 1.02, 0), [.19, .22, .19], p); y.sphere(q(0, 1.14, .01), [.21, .13, .21], i % 2 ? amarelo : branco); y.box(q(0, 1.12, -.2), [.26, .04, .2], i % 2 ? amarelo : branco);
  for (const s of [-1, 1]) y.rod(q(s * .12, .2, -.05), q(s * .16, .16, -.52), .1, cal);
  y.rod(q(-.25, .68, 0), q(-.36, .32, -.16), .075, p); if (acena) y.rod(q(.25, .7, 0), q(.46, 1.38, -.04), .075, p); else y.rod(q(.25, .68, 0), q(.34, .32, -.2), .075, p);
}
/** O vira-lata da Jogarena, de lenco vermelho e uma orelha caida. */
export function caramelo(y: Yard, [px, py, pz]: Pt) {
  const c: Finish = [0xc9803a, .8, 0], claro: Finish = [0xe6b277, .8, 0], preto: Finish = [0x16110e, .4, .1], q = (x: number, h: number, z: number): Pt => [px + x, py + h, pz + z];
  y.sphere(q(0, .42, .1), [.27, .4, .33], c); y.sphere(q(0, .55, -.14), [.2, .3, .17], claro);
  for (const s of [-1, 1]) { y.rod(q(s * .13, .5, -.2), q(s * .14, .03, -.28), .075, c); y.sphere(q(s * .25, .16, .16), [.13, .17, .25], c); y.sphere(q(s * .085, 1.09, -.29), [.032, .036, .03], preto); }
  y.sphere(q(0, 1.03, -.1), [.23, .22, .24], c); y.sphere(q(0, .96, -.33), [.12, .1, .17], claro); y.sphere(q(0, 1, -.49), [.05, .042, .04], preto);
  y.rod(q(-.15, 1.15, -.04), q(-.21, 1.47, -.02), .09, c, .02); y.sphere(q(.23, 1.05, -.04), [.06, .18, .1], c); y.ring(q(0, .8, -.08), .2, .06, vermelho, [Math.PI / 2 + .2, 0, 0]);
  y.wire([q(0, .2, .38), q(.05, .4, .6), q(.1, .72, .62)], .055, c);
}

/** nevoa: quanto da distancia conta para sumir no ar. */
function materia(mundo: World, nevoa = '.8') {
  return new ShaderMaterial({
    uniforms: mundo,
    vertexShader: `attribute vec3 albedo, surface; varying vec3 vCor, vN, vP; varying float vLuz;
      void main() { vCor = albedo; vLuz = surface.z; vN = mat3(modelMatrix)*normal; vP = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: common + `varying vec3 vCor, vN, vP; varying float vLuz;
      void main() {
        vec3 n = normalize(vN), v = cameraPosition-vP; float d = length(v); v /= d;
        vec3 c = vCor*(vec3(.17,.225,.30)*(.45+.55*sat(n.y*.5+.5)) + vec3(.80,.95,1.2)*sat(dot(n,uLight)) + uFlash*whiteFlash*.8);
        c += vec3(.10,.14,.19)*pow(1.-sat(dot(n,v)),4.);
        c += vCor*searchColor*3.2*searchlight(vP)*sat(dot(n,normalize(uSearch-vP))*.7+.3);
        c += incandescent*vCor*1.6*sat(dot(n,normalize(uCabin-vP)))/(1.+.05*dot(uCabin-vP,uCabin-vP));
        gl_FragColor = vec4(air(c+vCor*max(0.,vLuz),-v,d*${nevoa}),1.);
      }`,
  });
}

const VAGAS = 6;
export function criarMundo(mundo: World) {
  const grupo = new Group(), mat = materia(mundo), litoral = criarLitoral(mat, materia(mundo, '.4')), FIXAS = litoral.luzes.length; grupo.add(litoral.grupo);

  // --- farol sobre as pedras, listrado de vermelho e branco
  const f = new Yard(), sorte = randomStream(41);
  for (let i = 0; i < 34; i++) {
    const a = sorte() * 6.283, r = i < 9 ? sorte() * 9 : 8 + sorte() * 14, t = 5 + sorte() * 6 - r * .1, g = new IcosahedronGeometry(1, 1), p = g.getAttribute('position');
    for (let k = 0; k < p.count; k++) { const h = Math.abs(Math.sin(p.getX(k) * 12.9 + p.getY(k) * 78.2 + p.getZ(k) * 37.7 + i) * 43758.5) % 1, e = .78 + .42 * h; p.setXYZ(k, p.getX(k) * e, p.getY(k) * e, p.getZ(k) * e); }
    g.computeVertexNormals(); f.solid(g, sorte() < .3 ? areia : pedra, [Math.sin(a) * r, 5.2 - r * .42, Math.cos(a) * r], [t, t * .85, t]);
  }
  f.rod([0, 6, 0], [0, 10.4, 0], 6.2, pedra, 5.4, 18);
  for (let i = 0; i < 6; i++) f.rod([0, 10 + i * 3.6, 0], [0, 13.6 + i * 3.6, 0], 3.3 - i * .23, i % 2 ? vermelho : branco, 3.07 - i * .23, 24);
  f.rod([0, 31.5, 0], [0, 32.1, 0], 2.9, iron, 2.9, 24); f.ring([0, 33.1, 0], 2.75, .07, branco, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 12; i++) f.rod([Math.sin(i * .5236) * 2.75, 32, Math.cos(i * .5236) * 2.75], [Math.sin(i * .5236) * 2.75, 33.1, Math.cos(i * .5236) * 2.75], .05, branco);
  f.rod([0, 32.1, 0], [0, 34.9, 0], 1.45, [0xffe2a0, .3, 0, 3.4], 1.45, 16); f.rod([0, 34.9, 0], [0, 36.6, 0], 2.1, vermelho, .2, 24); f.rod([0, 36.5, 0], [0, 37.8, 0], .07, iron);
  f.box([0, 11.3, 5.2], [7.2, 3, 4.6], branco, .1); f.box([0, 13.1, 5.2], [7.8, .7, 5.2], vermelho, .1); for (const x of [-2.1, 2.1]) f.box([x, 11.5, 7.55], [1.1, 1.2, .1], [0xffc46b, .4, 0, 2.2]);
  grupo.add(new Mesh(f.finish(), mat));

  // --- facho: dois cones largos e bem fracos, uma volta a cada 14 segundos
  const luz = new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    vertexShader: 'varying float vD; varying vec3 vN, vV; void main(){ vD = -position.y/230.; vec4 p = modelViewMatrix*vec4(position,1.); vN = normalMatrix*normal; vV = -p.xyz; gl_Position = projectionMatrix*p; }',
    fragmentShader: 'varying float vD; varying vec3 vN, vV; void main(){ float b = pow(abs(dot(normalize(vN),normalize(vV))),2.); gl_FragColor = vec4(vec3(1.,.80,.46)*b*.11*exp(-3.2*vD)*(1.-smoothstep(.7,1.,vD)),1.); }' });
  const facho = new Group();
  for (const s of [0, Math.PI]) { const g = new ConeGeometry(15, 230, 24, 1, true); g.translate(0, -115, 0); g.rotateX(Math.PI / 2 - .03); g.rotateY(s); const m = new Mesh(g, luz); m.renderOrder = 5; facho.add(m); }
  // O cone foi girado: a distancia passa a ser medida por este atributo, e nao pela altura.
  luz.vertexShader = luz.vertexShader.replace('-position.y/230.', 'length(position)/230.');
  facho.position.y = 33.5; grupo.add(facho);

  // --- botes: um desenho com uma pessoa e outro com duas
  const formas = [1, 2].map(n => {
    const y = new Yard(), cor: Finish = [0xff9d1f, .6, 0, .1];
    y.ring([0, .28, 0], 1.55, .42, cor, [Math.PI / 2, 0, 0]); y.rod([0, .02, 0], [0, .12, 0], 1.5, [0x2a3a48, .8, 0], 1.5, 20); y.ring([0, .42, 0], 1.95, .035, rope, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < n; i++) pessoa(y, [n === 1 ? 0 : i ? .6 : -.6, .1, n === 1 ? .2 : 0], i + n);
    y.rod([n === 1 ? .46 : 1.06, 1.42, .1], [n === 1 ? .5 : 1.1, 1.95, .06], .05, vermelho); return y.finish();
  });
  const botes = Array.from({ length: VAGAS }, () => { const m = new Mesh(formas[0], mat); m.visible = false; m.rotation.order = 'YXZ'; grupo.add(m); return m; });

  // --- luzes vistas de longe, atraves da nevoa
  const pos = new Float32Array((VAGAS + 1 + FIXAS) * 3), cor = new Float32Array((VAGAS + 1 + FIXAS) * 4), g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage)); g.setAttribute('cor', new BufferAttribute(cor, 4).setUsage(DynamicDrawUsage));
  const brilho = new Points(g, new ShaderMaterial({ uniforms: mundo, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: 'uniform vec2 uSize; attribute vec4 cor; varying vec3 vCor; void main(){ vec4 p = viewMatrix*vec4(position,1.); vCor = cor.rgb*mix(1.,.45,smoothstep(60.,500.,-p.z)); gl_Position = projectionMatrix*p; gl_PointSize = cor.a*uSize.y*(.022+2.4/max(16.,-p.z)); }',
    fragmentShader: 'varying vec3 vCor; void main(){ float d = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(vCor*(exp(-22.*d*d)*2.4+exp(-4.5*d)*.32)*(1.-smoothstep(.7,1.,d)),1.); }' }));
  litoral.luzes.forEach(([p, forca], i) => { pos.set(p, (VAGAS + 1 + i) * 3); cor.set([2.4 * forca, 1.5 * forca, .6 * forca, .34], (VAGAS + 1 + i) * 4); });
  brilho.frustumCulled = false; brilho.renderOrder = 6; grupo.add(brilho);

  return {
    grupo,
    atualizar(r: Resgate | null, mar: Sea, t: number) {
      facho.rotation.y = t * .449; cor.fill(0, 0, (VAGAS + 1) * 4); litoral.atualizar(mar, t);
      pos.set([0, 33.5, 0], 0); cor.set([1.5, 1.1, .55, 2.6], 0);
      botes.forEach((m, i) => {
        const b = r?.botes[i]; m.visible = !!b; if (!b) return;
        const h = mar.height(b.x, b.z), e = 1.6; m.geometry = formas[b.gente - 1];
        m.position.set(b.x, h - .12, b.z); m.rotation.set(Math.atan((mar.height(b.x, b.z - e) - mar.height(b.x, b.z + e)) / (2 * e)) * .8, b.id * 2.1 + Math.sin(t * .3 + b.id) * .4, Math.atan((mar.height(b.x + e, b.z) - mar.height(b.x - e, b.z)) / (2 * e)) * .8 + Math.sin(t * 2.4 + b.id) * .05);
        const pulsa = .72 + .28 * Math.sin(t * 2.6 + b.id), forte = Math.min(1, b.idade * 2);
        pos.set([b.x, h + 3.2, b.z], (i + 1) * 3); cor.set([2.6 * pulsa * forte, .3 * pulsa * forte, .16 * pulsa * forte, 1.5], (i + 1) * 4);
      });
      g.attributes.position.needsUpdate = true; g.attributes.cor.needsUpdate = true;
    },
  };
}
