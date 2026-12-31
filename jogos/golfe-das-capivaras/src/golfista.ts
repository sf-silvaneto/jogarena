// A capivara que joga: fica de pe ao lado da bola, de camisa e viseira. O taco sobe com a barra da forca, desce com a linha e solta na hora da tacada.
// O desenho so mostra a partida. No espaco dela, +z e para onde a mira aponta, a bola fica em (0, 0, 0) e ela olha para -x.
import * as T from 'three';
import { desenho } from './pintura.ts';

const PELO = new T.Color('#9a7453'), CLARO = new T.Color('#b48c67'), FOCINHO = new T.Color('#7d5d45'), ESCURO = new T.Color('#241a14'), CAMISA = new T.Color('#ffc933'), GOLA = new T.Color('#fffaf0'), CALCA = new T.Color('#3b2a63'), VISEIRA = new T.Color('#fffdf6'), ABA = new T.Color('#5b3fa0'), METAL = new T.Color('#d5dbe0'), CABO = new T.Color('#2b2b33');
type Pinta = T.Color | ((x: number, y: number, z: number) => T.Color);
/** Junta pecas pintadas em uma malha so. */
function montagem() {
  const pos: number[] = [], nor: number[] = [], cor: number[] = [], ind: number[] = [];
  const por = (g: T.BufferGeometry, pinta: Pinta, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
    const b = pos.length / 3; g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz))); const p = g.attributes.position!, n = g.attributes.normal!;
    for (let i = 0; i < p.count; i++) { const c = pinta instanceof T.Color ? pinta : pinta(p.getX(i), p.getY(i), p.getZ(i)); pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); cor.push(c.r, c.g, c.b); }
    if (g.index) for (const i of g.index.array) ind.push(b + i); else for (let i = 0; i < p.count; i++) ind.push(b + i); g.dispose();
  };
  const bola = (...a: [Pinta, number, number, number, number, number, number, number?, number?, number?]) => por(new T.SphereGeometry(1, 12, 8), ...a);
  /** Um tubo entre dois pontos, com as pontas redondas. */
  const tubo = (pinta: Pinta, a: T.Vector3, b: T.Vector3, ra: number, rb: number) => { const d = b.clone().sub(a), l = d.length(), g = new T.CylinderGeometry(rb, ra, l, 12, 1, true); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.divideScalar(l))); por(g, pinta, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); bola(pinta, a.x, a.y, a.z, ra, ra, ra); bola(pinta, b.x, b.y, b.z, rb, rb, rb); };
  const fechar = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3)); g.setIndex(ind); return g; };
  return { por, bola, tubo, fechar };
}
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

/** Pes, pernas e barriga; a cintura fica em y = 0,42. */
function pernas() {
  const m = montagem(); for (const l of [-1, 1]) { m.tubo(CALCA, v(.02, .4, l * .13), v(.01, .2, l * .17), .125, .105); m.tubo(PELO, v(.01, .2, l * .17), v(.01, .07, l * .175), .072, .062); m.bola(GOLA, -.045, .045, l * .18, .125, .05, .07); m.bola(ESCURO, -.045, .018, l * .18, .13, .022, .074); }
  m.bola(CALCA, .03, .42, 0, .2, .15, .235); return m.fechar();
}
/** O tronco, a partir da cintura: camisa com gola. */
function tronco() {
  const m = montagem(), g = new T.LatheGeometry([[.001, -.02], [.18, -.01], [.225, .06], [.238, .16], [.228, .27], [.198, .37], [.15, .45], [.09, .5], [.001, .51]].map(([x, y]) => new T.Vector2(x, y)), 22);
  m.por(g, (_, y) => y < .015 ? CALCA : CAMISA, 0, 0, 0, .92, 1, 1.06); m.por(new T.TorusGeometry(.115, .026, 8, 20), GOLA, -.01, .475, 0, 1, 1, 1, Math.PI / 2); m.bola(CLARO, .225, .06, 0, .045, .045, .045); return m.fechar();
}
/** Cabeca comprida de capivara: a testa em cima do pescoco e o focinho reto para a frente (-x). */
function cabeca() {
  const m = montagem(), suave = (a: number, b: number, k: number) => { const q = Math.max(0, Math.min(1, (k - a) / (b - a))); return q * q * (3 - 2 * q); }, t = new T.Color();
  const aneis = [[.17, .1, .004, .004], [.155, .1, .075, .08], [.11, .1, .125, .135], [.03, .1, .15, .16], [-.06, .095, .15, .158], [-.15, .085, .136, .142], [-.24, .072, .124, .125], [-.32, .064, .118, .116], [-.375, .06, .105, .102], [-.405, .06, .07, .068], [-.412, .06, .004, .004]], G = 20, P: number[] = [], I: number[] = [];
  aneis.forEach(([x, y, l, a], k) => { const quina = 1 - .26 * suave(.05, .32, -x!); for (let i = 0; i <= G; i++) { const g = i / G * 6.28319, c = Math.cos(g), s = Math.sin(g); P.push(x!, y! + Math.sign(s) * Math.abs(s) ** quina * a!, Math.sign(c) * Math.abs(c) ** quina * l!); if (k && i < G) { const q = k * (G + 1) + i, r = q - G - 1; I.push(r, r + 1, q, q, r + 1, q + 1); } } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const n = g.attributes.normal!; let fora = 0; for (let i = 0; i < n.count; i++) fora += n.getY(i) * (P[i * 3 + 1]! - .09); if (fora < 0) { for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); g.setIndex(I.map((_, i) => I[i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i]!)); }
  for (let k = 0; k < aneis.length; k++) { const a = k * (G + 1), b = a + G, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  m.por(g, (x, y) => t.copy(PELO).lerp(CLARO, suave(.04, -.06, y) * .6).lerp(FOCINHO, suave(.2, .36, -x) * .85)); m.tubo(PELO, v(.03, -.1, 0), v(.02, .05, 0), .1, .12);
  for (const l of [-1, 1]) {
    m.bola(GOLA, -.168, .122, l * .121, .028, .036, .024); m.bola(ESCURO, -.181, .121, l * .127, .023, .029, .021); m.bola(GOLA, -.2, .133, l * .137, .007, .008, .007); m.bola(ESCURO, -.402, .098, l * .046, .012, .014, .017);
    m.por(new T.TorusGeometry(.036, .0065, 6, 12, 2.5), ESCURO, -.402, .052, l * .034, 1, 1, 1, 0, Math.PI / 2, Math.PI + .32);
    m.bola(PELO, .085, .225, l * .135, .028, .052, .04, l * .7); m.bola(FOCINHO, .066, .228, l * .139, .018, .036, .026, l * .7);
  }
  // bone: a copa por cima da cabeca, atras dos olhos, e a aba para a frente
  m.por(new T.SphereGeometry(1, 22, 9, 0, 6.2832, 0, 1.62), VISEIRA, -.02, .172, 0, .17, .132, .163, 0, 0, .12); m.por(new T.TorusGeometry(.163, .012, 6, 28), ABA, -.02, .174, 0, 1.04, 1, 1, Math.PI / 2, .1); m.bola(ABA, -.035, .305, 0, .02, .012, .02);
  m.por(new T.SphereGeometry(1, 20, 8), ABA, -.17, .196, 0, .13, .014, .128, 0, 0, .06); return m.fechar();
}
/** Os dois bracos, do ombro as maos juntas. O pivo fica no peito, e as maos em y = -ALCANCE. */
const ALCANCE = .4, HASTE = .66, FOLGA = .1;
function bracos() {
  const m = montagem(), mao = v(0, -ALCANCE, 0); for (const l of [-1, 1]) { const o = v(.1, .035, l * .185), meio = v(.045, -.17, l * .125); m.tubo(CAMISA, o, o.clone().lerp(meio, .62), .078, .07); m.tubo(PELO, o.clone().lerp(meio, .6), meio, .056, .05); m.tubo(PELO, meio, v(0, mao.y + .02, l * .022), .05, .042); m.bola(l < 0 ? VISEIRA : ESCURO, 0, mao.y - .01 - l * .022, l * .012, .047, .044, .047); } return m.fechar();
}
/** O taco, das maos ate a cabeca. */
function taco(tipo: 'madeira' | 'ferro' | 'putter') {
  const m = montagem(); m.tubo(CABO, v(0, .07, 0), v(0, -.16, 0), .015, .013); m.tubo(METAL, v(0, -.16, 0), v(0, -HASTE + .03, 0), .0085, .007);
  if (tipo === 'madeira') m.bola(ABA, -.042, -HASTE + .035, -.012, .068, .038, .055); else if (tipo === 'ferro') m.por(new T.BoxGeometry(.09, .055, .018), METAL, -.036, -HASTE + .035, 0, 1, 1, 1, -.35); else m.por(new T.BoxGeometry(.1, .034, .03), METAL, -.03, -HASTE + .02, 0); return m.fechar();
}

export type Golfista = ReturnType<typeof criarGolfista>;
export function criarGolfista() {
  const mat = desenho({ vertexColors: true, side: T.DoubleSide }), raiz = new T.Group(), corpo = new T.Group(), alto = new T.Group(), cab = new T.Group(), plano = new T.Group(), giro = new T.Group(), punho = new T.Group(), malha = (g: T.BufferGeometry) => { const m = new T.Mesh(g, mat); m.castShadow = false; return m; };
  const TACOS = { madeira: malha(taco('madeira')), ferro: malha(taco('ferro')), putter: malha(taco('putter')) };
  raiz.add(corpo); corpo.add(malha(pernas()), alto); alto.position.y = .42; alto.add(malha(tronco()), cab, plano); cab.position.set(-.05, .56, 0); cab.add(malha(cabeca())); plano.position.set(-.1, .36, 0); plano.add(giro); giro.add(malha(bracos()), punho); punho.position.y = -ALCANCE; punho.add(...Object.values(TACOS));
  let longe = 1, ang = 0, vai = 0, soltou = 9, torce = 0, pulo = 0, olhar = 0; raiz.visible = false;
  return {
    raiz,
    /** Vai para o lado da bola. `declive`: a altura do chao onde ela pisa, em relacao a bola. */
    por(x: number, y: number, z: number, mira: number, tipo: keyof typeof TACOS, escala: number, declive: number) {
      raiz.visible = true; raiz.position.set(x, y, z); raiz.rotation.y = mira; raiz.scale.setScalar(escala); for (const k in TACOS) TACOS[k as keyof typeof TACOS].visible = k === tipo; const s = declive / escala;
      // A altura do peito e o comprimento dos bracos com o taco dizem a que distancia ela fica da bola.
      const peito = .753 + s, L = ALCANCE + HASTE; longe = Math.sqrt(Math.max(.2, L * L - peito * peito)); corpo.position.set(longe + .17 + FOLGA, s, 0); plano.rotation.z = -Math.atan2(longe, peito) - .2;
    },
    esconder() { raiz.visible = false; },
    get longe() { return longe * raiz.scale.x; },
    /** forca: de 0 a 1, quanto o taco esta para tras. putt: o balanco e curto. */
    preparar(forca: number, putt: boolean, respira: number) { soltou = 9; vai = .05 + forca * (putt ? .6 : 2.3); torce = respira; pulo = 0; },
    bater() { soltou = 0; }, festejar() { if (pulo <= 0) pulo = 1.5; }, get batendo() { return soltou < 1.2; },
    /** alvo: para onde olhar depois da tacada, em radianos a partir da frente dela; null olha para a bola no chao. */
    passar(dt: number, putt: boolean, alvo: number | null) {
      if (soltou < 9) { soltou += dt; const k = Math.min(1, soltou / (putt ? .34 : .3)), fim = putt ? -Math.min(.6, .2 + vai) : -2.45, s = 1 - (1 - k) ** 2.4; ang = vai + (fim - vai) * s; } else ang += (vai - ang) * Math.min(1, dt * 16);
      const lado = Math.max(-1, Math.min(1, ang / 2.35)), abre = putt ? 0 : lado * lado * Math.sign(lado); giro.rotation.x = ang; punho.rotation.x = abre * 1.15; alto.rotation.y = -lado * (putt ? .12 : .62); alto.rotation.z = .2 - Math.max(0, -lado) * .16 + Math.sin(torce) * .008; corpo.rotation.y = -lado * .1;
      pulo = Math.max(0, pulo - dt); alto.position.y = .42 + Math.sin(torce) * .004; corpo.scale.y = 1 + (pulo > 0 ? Math.abs(Math.sin(pulo * 8)) * .1 : 0);
      const quer = alvo ?? 0; olhar += (quer - olhar) * Math.min(1, dt * 7); cab.rotation.set(0, olhar + lado * (putt ? .12 : .62), .5 - Math.min(1, Math.abs(olhar)) * .42);
    },
  };
}
