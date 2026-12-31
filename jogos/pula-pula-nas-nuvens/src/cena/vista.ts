// O que aparece: o ceu, a pista, os monstrinhos, a vitrine da abertura e a camera. Desenhos e cores do original.
import type { Corredor, Partida } from '../partida.ts';
import { sobre, type Placa } from '../regras/pistas.ts';
import type { Desenhista } from './gl.ts';

const { sin, cos, abs, max, min, hypot, PI } = Math, T = PI * 2;
const ROSA = 0xff2976, OURO = 0xffce16, MENTA = 0x16e7a5, AZUL = 0x159aff, TINTA = 0x211337, ROXO = 0x7538db, BRANCO = 0xfffaff, LARANJA = 0xff6725, AGUA = 0x13dbee;
export const CORES = [ROSA, MENTA, 0x985aff, LARANJA, AZUL, OURO];
export const BICHOS = ['Jujuba', 'Pudim', 'Amora', 'Paçoca', 'Anil', 'Quindim'];

export function criarVista(d: Desenhista) {
  const { bola, conta, aro, tubo, caixa, almofada, por, grupo } = d;
  let agora = 0, semente = 18;
  const camera = { x: 0, y: 0, s: 0 };
  const acaso = () => { semente = semente * 16807 % 2147483647; return semente / 2147483647; };

  function bicho(cor: number, x: number, y: number, z: number, rumo: number, corre: number, ar: boolean, pirueta: number, amassado = 0, festa = false) {
    const pele = CORES[cor]!, outra = [OURO, 0x085d91, MENTA, OURO, ROSA, LARANJA][cor]!, t = agora * 12 + cor, passo = sin(t) * corre;
    grupo(x, y + 1 + abs(passo) * .115 - amassado, z, rumo, pirueta, passo * .09, () => {
      por(bola, pele, 0, 0, 0, .78 + amassado * .35, .92 - amassado * .4, .66);
      por(bola, 0xffe6bf, 0, -.26, .42, .51, .51, .26);
      for (const k of [-1, 1]) {
        por(bola, outra, k * .35, -.84 + amassado * .8 + (ar ? .15 : max(0, k * passo) * .32), .11 + (ar ? k * .27 : k * passo * .32), .29, .19, .38, 0, ar ? k * .42 : passo * k * .5);
        por(bola, pele, k * .76, ar || festa ? .24 : -.16, -k * passo * .3, .215, .44, .22, 0, -passo * k * .6, k * (ar || festa ? -.77 + sin(t) * .18 : .53));
        por(conta, outra, k * .53, -.01, .5, .136, .075, .08);
        const h = k === 1 ? .37 : .32, py = .42 + k * .055;
        por(bola, BRANCO, k * .322, py, .54, h, h, .31);
        por(bola, TINTA, k * .315 + .062 * sin(t * .4 + k), py + .043 * cos(t * .62 + k), .823, h * .5, h * .56, .09);
        por(conta, BRANCO, k * .315 + .062 * sin(t * .4 + k) - .05, py + .043 * cos(t * .62 + k) + .064, .904, .052);
        if (cor % 3 === 0) { por(bola, outra, k * .46, .84, -.07, .145, .36, .15, 0, 0, -k * .43); por(conta, BRANCO, k * .57, 1.1, -.07, .091); }
        if (cor % 3 === 1) por(bola, pele, k * .39, .92, -.1, .19, .49, .18, 0, .18, -k * (.4 + sin(t * .3) * .1));
        if (cor % 3 === 2) { por(bola, outra, k * .74, .35, 0, .26, .26, .2); por(bola, pele, k * .86, .35, 0, .18, .18, .17); }
      }
      por(bola, TINTA, 0, -.028, .667, .223, .15, .046);
      por(conta, ROSA, .02, -.099, .71, .116, .061, .024);
      por(almofada, BRANCO, -.074, .042, .72, .095, .102, .045);
      for (let j = 0; j < 4; j++) por(conta, outra, 0, .87 - j * .195, -.16 - j * .17, .14, .205, .15);
      if (cor % 3 === 2) por(bola, outra, 0, 1.09, 0, .24, .21, .23);
    });
  }
  function ceu(s: number, vitrine: boolean) {
    semente = 51;
    for (let i = 0; i < 34; i++) {
      const k = i % 2 ? 1 : -1; let x = k * (13 + acaso() * 42), y = -11 + acaso() * 24, z = 14 - acaso() * 100 - s;
      if (vitrine) { x *= .69; y *= .72; z = z * .45 - 7; }
      for (let j = -2; j <= 2; j++) por(conta, BRANCO, x + j * 1.6, y - abs(j) * .42, z, 2.4, 2.25 - abs(j) * .42, 2.2);
    }
    for (let i = 0; i < 12; i++) {
      let x = (i % 2 ? 1 : -1) * (12 + acaso() * 18), y = 2 + acaso() * 12 + sin(agora + i) * .6, z = -(i * 13 + 7) + s * -.18;
      if (vitrine) { x *= .58; z *= .38; y *= .53; }
      por(bola, CORES[i % 6]!, x, y, z, 1.7, 2.05, 1.7);
      for (let j = 0; j < 6; j++) por(conta, BRANCO, x + cos(j * T / 6) * .94, y, z + sin(j * T / 6) * .94, .823, 1.92, .823);
      por(tubo, OURO, x, y - 2.06, z, .62, .48, .62);
      por(almofada, LARANJA, x, y - 2.94, z, .88, .68, .88);
      for (const k of [-1, 1]) por(caixa, TINTA, x + k * .36, y - 2.48, z, .04, .64, .04);
    }
  }
  function confete(x: number, y: number, z: number, n: number, largura: number) {
    semente = 38;
    for (let i = 0; i < n; i++) {
      const a = acaso() * T + agora * 2;
      por(caixa, CORES[i % 6]!, x + (acaso() - .5) * largura + sin(a) * .35, y + (acaso() * 12 + 1200 - agora * (1 + acaso()) % 12) % 12, z - acaso() * 6, .11, .25, .04, a, a * .7, a * 1.4);
    }
  }
  function arco(p: Placa, z: number, chegada: boolean) {
    const w = p.w * .45, y = p.y, cor = chegada ? ROSA : MENTA;
    for (const k of [-1, 1]) {
      por(tubo, BRANCO, k * w, y + 2.55, z, .135, 5.1, .135); por(bola, OURO, k * w, y + 5.23, z, .255);
      por(tubo, cor, k * w, y + .6, z, .34, 1.2, .34); por(almofada, cor, k * (w + .55), y + 4.62, z, 1.22, .75, .14);
    }
    if (chegada) { por(almofada, ROSA, 0, y + 5, z, w * 2, .98, .46); for (let i = -12; i < 12; i++) for (let j = 0; j < 2; j++) por(caixa, (i + j) % 2 ? TINTA : BRANCO, (i + .5) * w / 12, y + 4.8 + j * .4, z + .24, w / 12, .4, .05); }
  }
  function pista(partida: Partida, s: number) {
    const { placas, perigos, chegada, n } = partida.pista;
    ceu(s, false);
    for (const p of placas) {
      if (p.b < s - 12 || p.a > s + 88) continue;
      const { x, y, w, kind, i } = p, z = -(p.a + p.b) / 2, l = p.b - p.a, cor = kind === 'boost' ? OURO : kind === 'flag' ? MENTA : kind === 'spin' ? LARANJA : [AGUA, AZUL, 0xa05aff, ROSA][(i + n) % 4]!;
      por(almofada, ROXO, x, y - .81, z, w, 1.38, l);
      por(almofada, BRANCO, x, y - .44, z, w + .04, .44, l + .05);
      por(almofada, cor, x, y - .205, z, w + .12, .41, l + .13);
      for (const k of [-1, 1]) {
        for (let j = .49; j < l - 1.6; j += 1.65) por(caixa, BRANCO, x + k * (w / 2 - .38), y + .009, -p.a - j - .72, .27, .021, .84, k * .26);
        if (kind === 'start' || kind === 'flag' || kind === 'finish') for (let j = 0; j < 4; j++) por(almofada, j % 2 ? BRANCO : ROSA, x + k * w * .5, y + .2, -p.a - (j + .5) * l / 4, .46, .54, l / 4);
      }
      if (kind === 'spin') for (let j = 0; j < 20; j++) por(caixa, OURO, x + cos(T * j / 20) * w * .388, y + .02, z + sin(T * j / 20) * w * .388, .17, .027, .88, -T * j / 20);
      if (kind === 'flag') arco(p, -p.a - 1, false);
      if (kind === 'finish' || kind === 'start') {
        const linha = kind === 'finish' ? chegada : 4;
        for (let j = 0; j < 2; j++) for (let a = -10; a < 10; a++) por(caixa, (a + j) % 2 ? BRANCO : TINTA, (a + .5) * w / 20, y + .013, -linha - j * w / 20, w / 20, .025, w / 20);
        if (kind === 'finish') { arco(p, -chegada, true); confete(0, 0, -chegada, 85, 14); }
      }
      if (!['spin', 'finish', 'lane'].includes(kind)) for (let j = 0; j < (kind === 'boost' ? 3 : 1); j++) for (const k of [-1, 1]) por(caixa, kind === 'boost' ? ROSA : BRANCO, x + k * .61, y + .024, z - j * 1.25, 1.65, .035, .43, -k * .57);
      if (kind === 'slide') por(tubo, TINTA, 0, y - 1.08, z, .19, 14, .19, 0, 0, PI / 2);
    }
    for (const h of perigos) {
      if (h.s < s - 12 || h.s > s + 80) continue;
      const y = h.p.y;
      if (h.type) {
        por(bola, ROSA, h.x, y + 1, -h.s, 1.1, 1.14, 1.1); por(aro, OURO, h.x, y + 1, -h.s, 1.04);
        for (const k of [-1, 1]) { por(conta, BRANCO, h.x + k * .34, y + 1.43, -h.s + .92, .265); por(conta, TINTA, h.x + k * .34, y + 1.44, -h.s + 1.13, .124); }
      } else grupo(h.x, y, -h.s, h.a, 0, 0, () => {
        const r = h.reach;
        por(tubo, ROXO, 0, .81, 0, .62, 1.62, .62); por(bola, OURO, 0, 1.61, 0, .65, .36, .65);
        por(tubo, ROSA, 0, .71, 0, .36, 2 * r, .36, 0, 0, PI / 2);
        for (const k of [-1, 1]) { por(bola, ROSA, k * r, .71, 0, .365); for (let j = 1; j < r; j += 1.22) por(tubo, BRANCO, k * j, .71, 0, .369, .47, .369, 0, 0, PI / 2); }
      });
    }
  }
  return {
    /** A abertura: tres monstrinhos pulando no podio. deitada: o texto fica a esquerda e eles a direita. */
    vitrine(t: number, cor: number, largura: number, altura: number, centro = false, desvio = 1.33, sobe = 0) {
      agora = t;
      const emPe = largura < altura, razao = largura / altura;
      ceu(0, true);
      grupo(emPe || centro ? 0 : razao * desvio, emPe ? 1.45 : -.78 + sobe, 0, 0, 0, 0, () => {
        for (const i of [-1, 1, 0]) {
          const x = i * 1.95, y = i ? -.56 : 0, z = i ? -1.35 : 0;
          por(tubo, ROXO, x, y - .54, z, 1.32, .93, 1.32); por(tubo, i ? AGUA : OURO, x, y - .18, z, 1.36, .32, 1.36);
          por(tubo, BRANCO, x, y - .37, z, 1.34, .1, 1.34); por(bola, 0x514392, x, y - .015, z, .64, .023, .47);
          const h = max(0, sin(agora * 3 + i * 1.6)) * (i ? .47 : .79);
          bicho((cor + i + 6) % 6, x, y + h, z, -i * .34 + sin(agora * 1.65) * .22, 0, h > .12, 0, 0, true);
        }
        confete(0, -3, 1, 80, 11);
      });
      d.pintar(0, 2.65, 7, 0, emPe ? -2.3 : .24, 0, emPe ? min(.82, razao * 1.6) : min(1.98, razao * 1.48));
    },
    /** A corrida, com a camera atras de quem joga. calmo: a camera acompanha mais devagar e o monstrinho nao gira. */
    corrida(t: number, dt: number, partida: Partida, largura: number, altura: number, calmo: boolean) {
      agora = t;
      const eu = partida.eu;
      camera.x += (eu.x - camera.x) * (1 - Math.exp(-dt * 6)); camera.s += (eu.s - camera.s) * (1 - Math.exp(-dt * 13));
      camera.y += (max(0, eu.y) * .65 - camera.y) * (1 - Math.exp(-dt * (calmo ? 2.5 : 5)));
      pista(partida, camera.s);
      const tempo = partida.tempo;
      for (const r of partida.corredores) {
        if (abs(r.s - camera.s) > 80) continue;
        const p = partida.pista.placas.find(p => sobre(p, r.x, r.s) && p.y <= r.y + .14);
        if (p) { por(bola, 0x443480, r.x, p.y + .052, -r.s, .58, .021, .47); if (r === eu) por(aro, BRANCO, r.x, p.y + .065, -r.s, .68, .22, .68); }
        poeira(r, tempo);
        const corre = r.chao ? min(1, hypot(r.vx, r.vs) / 8) : 0;
        bicho(r.cor, r.x, r.y, -r.s, r.yaw, corre, !r.chao, calmo ? 0 : r.flip, r.chao ? max(0, .15 - (tempo - r.pousou)) : 0, !!r.chegou);
        if (r === eu) {
          por(conta, OURO, r.x, r.y + 2.68 + sin(agora * 6) * .06, -r.s, .18, .18, .18);
          if (r.impulso > 0 || r.flip) for (let i = 0; i < 8; i++) por(conta, CORES[i % 6]!, r.x + sin(agora * 10 + i) * .45, r.y + .42 + cos(i) * .28, -r.s + .5 + i * .32, .114);
        }
      }
      const razao = largura / altura;
      d.pintar(camera.x, camera.y + 5.7, 7.15 - camera.s, camera.x, camera.y + .85, -camera.s - 3.85, min(1.63, max(1.03, razao * 1.44)));
    },
    /** Poe a camera em quem joga, sem passeio: no comeco da corrida. */
    mirar(partida: Partida) { camera.x = partida.eu.x; camera.y = 0; camera.s = partida.eu.s; },
  };
  function poeira(r: Corredor, tempo: number) {
    if (!r.poeira || tempo - r.pousou >= .29) return;
    const f = (tempo - r.pousou) / .29, [x, y, s] = r.poeira;
    for (let j = 0; j < 9; j++) por(conta, r.pulo === 3 ? OURO : BRANCO, x + cos(T * j / 9) * (.5 + f * .7), y + .08 + sin(PI * f) * .18, -s + sin(T * j / 9) * (.5 + f * .7), .135 * (1 - f) + .001);
  }
}
export type Vista = ReturnType<typeof criarVista>;
