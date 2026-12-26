// O litoral do Resgate no Temporal: a vila de pescadores na ilha do farol e, ao longe, morros de mata, um deles de pedra lisa.
// Tudo gerado em codigo. Nada aqui fica onde os botes aparecem (de 125 a 350 m do farol).
import { BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, type ShaderMaterial } from 'three';
import { iron, rope, Yard, type Finish, type Pt } from './nucleo/boat/yard.ts';
import { randomStream } from './nucleo/simulation/math.ts';
import type { Sea } from './nucleo/ocean/spectrum.ts';

const madeira: Finish = [0x6b4a30, .9, 0], tronco: Finish = [0x7a6148, .9, 0], folha: Finish = [0x3f7a35, .8, 0], telha: Finish = [0xb5552f, .8, 0], janela: Finish = [0xffc46b, .4, 0, 2.4], branco: Finish = [0xf2ecdc, .7, 0];
const paredes: Finish[] = [0x2f9ec2, 0xf2b632, 0xe2607a, 0x5bb07a, 0xf2ecdc, 0xe8804a].map(c => [c, .7, 0, .05]);

/** Lugar na ilha: angulo em volta do farol, distancia, e um ponto ao redor (de lado, para cima, para fora). */
const em = (a: number, r: number) => (lado: number, y: number, fora: number): Pt => [Math.sin(a) * (r + fora) + Math.cos(a) * lado, y, Math.cos(a) * (r + fora) - Math.sin(a) * lado];

/** Casa de pescador sobre estacas, com a varanda para o mar. */
function casa(y: Yard, a: number, r: number, i: number) {
  const q = em(a, r), cor = paredes[i % paredes.length], piso = 6.6 + (i % 3) * .5, l = 4.8 + (i % 2) * .8;
  for (const s of [-1, 1]) for (const f of [-1.7, 3.2]) y.rod(q(s * (l / 2 - .3), -6, f), q(s * (l / 2 - .3), piso, f), .2, madeira, .2, 6);
  y.box(q(0, piso, .8), [l + .5, .25, 6.2], madeira, 0, [0, a, 0]); y.box(q(0, piso + 1.65, -.4), [l, 3.1, 3.8], cor, 0, [0, a, 0]);
  // Duas aguas: cada lado do telhado e uma placa inclinada para fora.
  for (const s of [-1, 1]) y.box(q(0, piso + 3.75, -.4 + s * 1.15), [l + .8, .22, 2.75], telha, 0, [s * .5, a, 0]);
  y.box(q(0, piso + 3.3, -.4), [l - .1, 1, 1.7], cor, 0, [0, a, 0]);
  y.box(q(-l * .24, piso + 1.1, 1.52), [1, 2.1, .1], madeira, 0, [0, a, 0]); y.box(q(l * .2, piso + 1.75, 1.52), [1.3, 1.1, .1], janela, 0, [0, a, 0]); y.box(q(l * .2, piso + 1.75, 1.58), [.1, 1.1, .1], branco, 0, [0, a, 0]);
  for (const s of [-1, 1]) y.rod(q(s * l / 2, piso, 3.7), q(s * l / 2, piso + 1.1, 3.7), .08, branco, .08, 5); y.rod(q(-l / 2, piso + 1.05, 3.7), q(l / 2, piso + 1.05, 3.7), .07, branco, .07, 5);
}
/** Coqueiro inclinado pelo vento do temporal. */
function coqueiro(y: Yard, a: number, r: number, alto: number, giro: number) {
  const q = em(a, r), topo = q(1.6, alto, 1.4); y.wire([q(0, 2, 0), q(.3, alto * .4, .1), q(.9, alto * .75, .6), topo], .27, tronco, 7, false, 5);
  for (let i = 0; i < 8; i++) {
    const g = giro + i * .785, dx = Math.sin(g), dz = Math.cos(g), b1: Pt[] = [], b2: Pt[] = [];
    for (let k = 0; k <= 4; k++) { const d = k * 1.05, h = topo[1] + .85 * k - .36 * k * k, w = [.12, .55, .62, .42, .04][k]; b1.push([topo[0] + dx * d + dz * w + .22 * k, h - w * .35, topo[2] + dz * d - dx * w]); b2.push([topo[0] + dx * d - dz * w + .22 * k, h - w * .35, topo[2] + dz * d + dx * w]); }
    y.panel(b1, b2, folha); y.panel(b1, b2, folha, true);
  }
  for (let i = 0; i < 3; i++) y.box([topo[0] + Math.sin(i * 2.1) * .35, topo[1] - .3, topo[2] + Math.cos(i * 2.1) * .35], [.42, .46, .42], tronco, .12);
}
/** Barquinho de pesca ancorado. A proa aponta para -z. */
function barquinho(cor: Finish, faixa: Finish, cabine: boolean): BufferGeometry {
  const y = new Yard(), a: Pt[][] = [[], [], [], []];
  for (let k = 0; k <= 8; k++) { const t = k / 8, z = 3.3 - t * 7, w = 1.15 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, t - .35) / .65, 2.2))) + .02, h = 1 + .75 * Math.pow(t, 3); a[0].push([-w, h, z]); a[1].push([-w * .55, -.45, z]); a[2].push([w * .55, -.45, z]); a[3].push([w, h, z]); }
  y.panel(a[0], a[1], cor, true); y.panel(a[0], a[1], cor); y.panel(a[2], a[3], cor, true); y.panel(a[2], a[3], cor);
  const c = a.map(l => l.map(([x, h, z]): Pt => [x * .96, Math.min(h, .62 + (h - 1) * .6), z])); y.panel(c[0], c[3], madeira); y.panel(c[0], c[3], madeira, true);
  for (const s of [0, 3]) y.wire(a[s], .09, faixa, 12, false, 5); y.box([0, .3, 3.3], [2.2, 1.4, .12], cor);
  if (cabine) { y.box([0, 1.5, .9], [1.5, 1.7, 1.9], branco, .08); y.box([0, 2.42, .8], [1.8, .16, 2.3], faixa, .05); y.box([0, 1.75, -.08], [1.1, .6, .06], janela); y.rod([0, 2.4, 1.2], [0, 4.3, 1.2], .05, iron, .05, 5); }
  else { y.rod([0, .5, -.6], [0, 4.6, -.4], .08, madeira, .05, 6); y.rod([0, 1.5, -.5], [.3, 2, 3], .05, madeira, .04, 5); y.wire([[0, 4.4, -.4], [.1, 2.8, -2], [0, 1.6, -3.4]], .03, rope, 5, false, 4); }
  return y.finish();
}

type Morro = { a: number; d: number; lx: number; lz: number; alto: number; pedra?: boolean; vila?: number };
/** Os morros ficam a mais de 480 m. A abertura ao sul e a oeste deixa ver o mar aberto. */
const morros: Morro[] = [
  { a: 3.32, d: 640, lx: 98, lz: 70, alto: 128, pedra: true }, { a: 3.12, d: 680, lx: 120, lz: 60, alto: 58, vila: 16 }, { a: 2.72, d: 760, lx: 210, lz: 90, alto: 96 }, { a: 2.3, d: 650, lx: 120, lz: 70, alto: 62, vila: 12 },
  { a: 1.62, d: 590, lx: 90, lz: 56, alto: 54 }, { a: 1.3, d: 740, lx: 170, lz: 80, alto: 92, vila: 14 }, { a: .5, d: 620, lx: 80, lz: 60, alto: 46 }, { a: 4.35, d: 600, lx: 100, lz: 64, alto: 66, vila: 14 }, { a: 5.5, d: 700, lx: 130, lz: 74, alto: 70 },
];
const onda = (x: number, y: number) => Math.sin(x * 1.7 + y * 2.3) * .5 + Math.sin(x * 3.9 - y * 1.9 + 1.3) * .3 + Math.sin(x * 7.3 + y * 6.1 + 4.1) * .2;
function morro(m: Morro, i: number): BufferGeometry {
  const V = 44, R = 15, pos: number[] = [], cor: number[] = [], sup: number[] = [], idx: number[] = [], c = new Color(), mata = new Color(0x24482c), clara = new Color(0x48683a), rocha = new Color(0x4d4844), sorte = randomStream(90 + i);
  const cx = Math.sin(m.a) * m.d, cz = Math.cos(m.a) * m.d, ca = Math.cos(m.a), sa = Math.sin(m.a);
  for (let r = 0; r <= R; r++) for (let v = 0; v < V; v++) {
    const t = r / R, g = v / V * Math.PI * 2, borda = 1 + .16 * onda(Math.cos(g) * 1.4 + i * 3, Math.sin(g) * 1.4), x = Math.cos(g) * t * borda, z = Math.sin(g) * t * borda;
    // Pedra lisa: paredao ingreme e topo redondo. Mata: varios cumes, com a copa das arvores irregular.
    const perfil = m.pedra ? Math.pow(Math.max(0, 1 - Math.pow(t, 2)), .8) * (.93 + .1 * onda(x * 2 + 2, z * 2)) + .16 * Math.max(0, 1 - Math.abs(t - .8) * 5) : Math.pow(Math.max(0, 1 - t * t), 1.15) * (.78 + .38 * onda(x * 1.9 + i * 5, z * 1.9)), copa = m.pedra ? 0 : (sorte() - .5) * 4.5 * (1 - t);
    let px = x * m.lx; const h = m.alto * perfil + copa - 12 * t, pz = z * m.lz; if (m.pedra) px += h * .22; pos.push(cx + px * ca + pz * sa, h, cz - px * sa + pz * ca);
    if (h < 5 || (m.pedra && h > m.alto * .3 && t > .22)) c.copy(rocha).multiplyScalar(.75 + sorte() * .3); else c.copy(mata).lerp(clara, sorte() * .7).multiplyScalar(.75 + sorte() * .5);
    cor.push(c.r, c.g, c.b); sup.push(.9, 0, 0);
    if (r < R) { const p = r * V + v, q = r * V + (v + 1) % V; idx.push(p, q, p + V, q, q + V, p + V); }
  }
  const o = new BufferGeometry(); o.setAttribute('position', new Float32BufferAttribute(pos, 3)); o.setAttribute('albedo', new Float32BufferAttribute(cor, 3)); o.setAttribute('surface', new BufferAttribute(new Float32Array(sup), 3)); o.setIndex(idx); o.computeVertexNormals(); return o;
}

/** perto: material do cenario. longe: o mesmo, com menos nevoa, para os morros aparecerem no horizonte. */
export function criarLitoral(perto: ShaderMaterial, longe: ShaderMaterial) {
  const grupo = new Group(), y = new Yard(), sorte = randomStream(77);
  [-.55, -.22, .11, .44, .77, 1.1, 3.35, 3.68, 4.01].forEach((a, i) => casa(y, a, 26.5 + (i % 2) * 1.6, i));
  [-.78, -.38, .28, .95, 1.4, 1.75, 2.5, 3.1, 4.3, 4.9].forEach(a => coqueiro(y, a, 17 + sorte() * 5, 14.5 + sorte() * 5, sorte() * 6));
  // Cais de madeira, com um lampiao na ponta.
  const cais = em(1.62, 27); for (let i = 0; i < 9; i++) y.box(cais(0, 4.6, i * 1.05), [2.6, .18, .9], madeira, 0, [0, 1.62, 0]);
  for (const s of [-1.1, 1.1]) for (const f of [0, 4, 8.2]) y.rod(cais(s, -7, f), cais(s, 5.5, f), .2, madeira, .2, 6); y.rod(cais(1.1, 5, 8.2), cais(1.1, 8, 8.2), .08, iron, .08, 5); y.box(cais(1.1, 8.1, 8.2), [.5, .6, .5], janela, .1);
  grupo.add(new Mesh(y.finish(), perto));
  morros.forEach((m, i) => grupo.add(new Mesh(morro(m, i), longe)));

  const barcos = ([[-.38, 0, 1], [.28, 2, 0], [.94, 3, 1], [2.1, 1, 0], [3.52, 2, 1]] as const).map(([a, c, cabine], i) => {
    const b = new Mesh(barquinho(paredes[c], [0xffc933, .5, .05], !!cabine), perto), p = em(a, 37)(0, 0, 0); b.position.set(p[0], 0, p[2]); b.rotation.order = 'YXZ'; b.userData = { rumo: a + 1.2 + i * .5 }; grupo.add(b); return b;
  });
  // Luzes das vilas ao pe dos morros, do lado que olha para o farol.
  const luzes: [Pt, number][] = [];
  for (const m of morros) for (let k = 0; k < (m.vila ?? 0); k++) { const l = (sorte() - .5) * m.lx * .9, sobe = sorte(); luzes.push([em(m.a, m.d)(l, 5 + sobe * sobe * m.alto * .3, -m.lz * (1 - sobe * .22) * Math.sqrt(1 - Math.pow(l / m.lx, 2)) - 5), .6 + sorte() * .7]); }
  return {
    grupo, luzes,
    atualizar(mar: Sea, t: number) {
      barcos.forEach((b, i) => {
        const { x, z } = b.position, e = 2.2; b.position.y = mar.height(x, z) - .1;
        b.rotation.set(Math.atan((mar.height(x, z - e) - mar.height(x, z + e)) / (2 * e)) * .6, b.userData.rumo + Math.sin(t * .21 + i) * .2, Math.atan((mar.height(x + e, z) - mar.height(x - e, z)) / (2 * e)) * .6 + Math.sin(t * 1.9 + i * 2) * .06);
      });
    },
  };
}
