// As regras da partida, sem desenho, som nem teclado: tres buracos, os tacos, as capivaras, os pontos e o jogador automatico.
// A mesma semente da os mesmos buracos, bandeiras, vento e capivaras. Uma tacada e calculada inteira na hora em que sai; a tela so a mostra.
import { flyBall } from './bola/aero.js';
import { launchForDistance, struckDistance } from './bola/turf.js';
import { preverRolagem, tacada } from './bola/tacada.js';
import type { Campo, Solido } from './campo.ts';
import campos from './campos.json' with { type: 'json' };

export const PAISAGENS = Object.keys(campos) as (keyof typeof campos)[], BURACOS = 3, GRAMA = { stimp: 9, greenFirmness: 'medium', courseFirmness: 'medium' };
/** Quanto o vento pode soprar, em metros por segundo. */
const VENTO = 6.5;
export function sortear(semente: number) { let s = semente >>> 0; return () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** Os numeros de cada taco sao do original; a rapidez foi acertada para o voo dar a distancia dele. */
export interface Taco { id: string; nome: string; rapidez: number; subida: number; giro: number; alcance: number }
export const TACOS: Taco[] = [
  { id: 'driver', nome: 'Driver', rapidez: 68.095, subida: 12.5, giro: 2700, alcance: 229 }, { id: 'madeira3', nome: 'Madeira 3', rapidez: 62.248, subida: 14, giro: 3500, alcance: 201 },
  { id: 'ferro5', nome: 'Ferro 5', rapidez: 56.292, subida: 17, giro: 4800, alcance: 169 }, { id: 'ferro7', nome: 'Ferro 7', rapidez: 50.664, subida: 20, giro: 6500, alcance: 142 },
  { id: 'ferro9', nome: 'Ferro 9', rapidez: 43.527, subida: 25, giro: 8000, alcance: 114 }, { id: 'cunha', nome: 'Cunha', rapidez: 37.159, subida: 30, giro: 9000, alcance: 91 },
  { id: 'areia', nome: 'Cunha de areia', rapidez: 27.651, subida: 35, giro: 8500, alcance: 59 }, { id: 'putter', nome: 'Putter', rapidez: 0, subida: 0, giro: 0, alcance: 0 },
];
export const PUTTER = TACOS.length - 1;
/** Meia tacada gira menos: a conta do original para o quanto o giro cai com a forca. */
const giroCom = (p: number) => { const t = Math.max(0, Math.min(1, (p - .3) / .4)), b = t * t * (3 - 2 * t); return p + (Math.sqrt(p) - p) * b; };
/** Para cada taco, que parte da rapidez da cada parte do alcance: a barra de forca anda em metros, e nao em velocidade. */
const curvas = new Map<string, [number, number][]>();
function curva(t: Taco) {
  let c = curvas.get(t.id); if (!c) { c = [[0, 0]]; for (let p = .12; p < 1.001; p += .08) c.push([flyBall({ speed: t.rapidez * p, vla: t.subida, hla: 0, spin: t.giro * giroCom(p), spinAxis: 0 }, { temperature: 24, dt: 1 / 120 }).carry / t.alcance, p]); curvas.set(t.id, c); } return c;
}
export function rapidezPara(t: Taco, parte: number) { const c = curva(t); for (let i = 1; i < c.length; i++) if (parte <= c[i]![0] || i === c.length - 1) { const [a, p] = c[i - 1]!, [b, q] = c[i]!; return Math.max(.03, p + (q - p) * (parte - a) / (b - a)); } return 1; }
/** Quanto cada chao tira da forca, e quanto aumenta o erro. */
export const LUGARES: Record<string, { nome: string; forca: number; erro: number }> = {
  tee: { nome: 'Saída', forca: 1, erro: 1 }, fairway: { nome: 'Grama baixa', forca: 1, erro: 1 }, fringe: { nome: 'Beira do green', forca: 1, erro: 1 }, green: { nome: 'Green', forca: 1, erro: 1 }, semi: { nome: 'Grama média', forca: .96, erro: 1.1 }, rough: { nome: 'Grama alta', forca: .88, erro: 1.3 }, native: { nome: 'Mato', forca: .82, erro: 1.5 },
  sand: { nome: 'Areia', forca: .8, erro: 1.4 }, waste: { nome: 'Areia', forca: .86, erro: 1.3 }, hardpan: { nome: 'Terra dura', forca: .93, erro: 1.1 }, rock: { nome: 'Pedra', forca: .85, erro: 1.4 }, scree: { nome: 'Cascalho', forca: .82, erro: 1.5 }, pinestraw: { nome: 'Folhas secas', forca: .88, erro: 1.3 },
};
export const lugar = (chao: string) => LUGARES[chao] ?? LUGARES.rough!;

export interface Capivara { x: number; z: number; rumo: number; tamanho: number; jeito: 'pasta' | 'senta' | 'olha' }
export type Resultado = ReturnType<typeof tacada>;
export interface Feito { buraco: number; par: number; tacadas: number; pontos: number; desistiu: boolean }
export type Aviso = { tipo: 'tacada'; r: Resultado; taco: Taco } | { tipo: 'agua' | 'fora' | 'parou' | 'limite' } | { tipo: 'buraco'; feito: Feito; premios: string[] };

/** Que campo, que buracos, que bandeira e que vento saem de uma semente. */
export function roteiro(semente: number, dia = 0) {
  const s = sortear(Math.imul(semente, 2654435761) ^ 0x51f15e), paisagem = PAISAGENS[dia ? dia % PAISAGENS.length : Math.floor(s() * PAISAGENS.length)]!, troca = s() < .5 ? 1 : 0, quatro = 2 + (s() < .5 ? 1 : 0);
  return { paisagem, nome: campos[paisagem].nome, buracos: [troca, quatro, 1 - troca].map(n => { const forca = VENTO * Math.pow(s(), 1.3), rumo = s() * Math.PI * 2; return { n, bandeira: Math.floor(s() * 4), vento: [Math.sin(rumo) * forca, 0, Math.cos(rumo) * forca] as [number, number, number], semente: Math.floor(s() * 1e9) }; }) };
}
export const NOMES: Record<number, string> = { [-3]: 'Albatroz', [-2]: 'Eagle', [-1]: 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Bogey duplo', 3: 'Bogey triplo' };
const PONTOS: Record<number, number> = { [-3]: 320, [-2]: 240, [-1]: 160, 0: 100, 1: 60, 2: 30, 3: 10 };

export class Partida {
  readonly campos: Campo[]; readonly roteiro: ReturnType<typeof roteiro>;
  buraco = 0; campo: Campo; bola = { x: 0, z: 0 }; mira = 0; taco = 0; tacadas = 0; capivaras: Capivara[] = [];
  cartao: Feito[] = []; acabou = false;
  /** Os feitos que as conquistas, as estrelas e as missoes medem. */
  feitos = { pares: 0, birdies: 0, umaSo: 0, putt: 0, longe: 0, perto: 0, green: 0, secos: 0, capivaras: 0, areia: 0, mosca: 0, buracos: 0 };
  private bonus = 0; private molhou = false; private daAreia = false; private noGreenEm = 0; private moscas = 0; private aposta = 0;
  constructor(semente: number, campos: Campo[], dia = 0) { this.campos = campos; this.roteiro = roteiro(semente, dia); this.campo = campos[0]!; this.abrir(); }

  get atual() { return this.roteiro.buracos[this.buraco]!; }
  get vento() { return this.atual.vento; }
  get pontos() { return this.cartao.reduce((s, c) => s + c.pontos, 0); }
  get saldo() { return this.cartao.reduce((s, c) => s + c.tacadas - c.par, 0); }
  get distancia() { const { bandeira: b } = this.campo; return Math.hypot(b.x - this.bola.x, b.z - this.bola.z); }
  get chao() { return this.campo.chao(this.bola.x, this.bola.z); }
  get noGreen() { return this.chao === 'green' || (this.chao === 'fringe' && this.distancia < 14); }
  private abrir() {
    this.campo = this.campos[this.buraco]!; this.campo.usarBandeira(this.atual.bandeira); const [x, z] = this.campo.dados.tee; this.bola = { x, z }; this.tacadas = 0; this.bonus = 0; this.molhou = this.daAreia = false; this.noGreenEm = 0; this.capivaras = []; this.passear(); this.preparar();
  }
  /** Depois de cada buraco, a tela chama isto quando a pessoa ja viu o resultado. */
  proximo() { if (this.acabou || this.cartao.length <= this.buraco) return; if (this.buraco + 1 >= BURACOS) { this.acabou = true; return; } this.buraco++; this.abrir(); }

  // --- capivaras: ficam na beira da agua e na grama, e andam um pouco entre uma tacada e outra
  private passear() {
    const s = sortear(this.atual.semente + this.tacadas * 7919), c = this.campo, [gx, gz] = c.dados.green, livre = (x: number, z: number) => {
      const chao = c.chao(x, z), bola = Math.hypot(x - this.bola.x, z - this.bola.z); if (!['fairway', 'semi', 'rough', 'native', 'hardpan', 'pinestraw'].includes(chao) || bola < 14 || z < 20 || Math.hypot(x - gx, z - gz) < 12 || Math.abs(x) > 70) return false;
      // Nenhuma na frente da bola, bem na linha da bandeira: atrapalhar ali seria azar, e nao jogo.
      const dx = c.bandeira.x - this.bola.x, dz = c.bandeira.z - this.bola.z, l = Math.hypot(dx, dz) || 1, frente = ((x - this.bola.x) * dx + (z - this.bola.z) * dz) / l, lado = Math.abs((x - this.bola.x) * dz - (z - this.bola.z) * dx) / l; if (frente > 0 && frente < 40 && lado < 5) return false;
      return !c.solidosPerto(x, z).some(o => Math.hypot(o.x - x, o.z - z) < o.raio + 1) && Math.abs(c.terreno(x + 1, z) - c.terreno(x - 1, z)) < .7;
    };
    const jeito = () => (['pasta', 'pasta', 'senta', 'olha'] as const)[Math.floor(s() * 4)]!;
    if (!this.capivaras.length) {
      const quantas = 5 + Math.floor(s() * 4); let x = 0, z = 0, bando = 0;
      for (let t = 0; t < 900 && this.capivaras.length < quantas; t++) {
        if (!bando) { z = 30 + s() * (c.comprimento - 40); x = c.meio(z) + (s() - .5) * 64; const agua = c.dados.lagos[0]; if (agua && s() < .5) { const a = s() * 7; x = agua[0] + Math.sin(a) * agua[3]; z = agua[1] + Math.cos(a) * agua[3]; } }
        const px = x + (s() - .5) * 9, pz = z + (s() - .5) * 9; if (!livre(px, pz) || this.capivaras.some(k => Math.hypot(k.x - px, k.z - pz) < 1.8)) { bando = 0; continue; }
        this.capivaras.push({ x: px, z: pz, rumo: s() * 6.28, tamanho: .8 + s() * .35, jeito: jeito() }); bando = (bando + 1) % 3;
      }
      return;
    }
    for (const k of this.capivaras) { const perto = Math.hypot(k.x - this.bola.x, k.z - this.bola.z) < 14; if (!perto && s() < .5) { k.jeito = jeito(); continue; } for (let t = 0; t < 40; t++) { const a = s() * 6.28, d = 3 + s() * (perto ? 22 : 8), x = k.x + Math.sin(a) * d, z = k.z + Math.cos(a) * d; if (livre(x, z)) { k.rumo = a; k.x = x; k.z = z; k.jeito = 'pasta'; break; } } }
  }

  // --- o que o jogo sugere antes de cada tacada
  /** A distancia que conta: subida pede mais forca, descida pede menos. */
  private valeComo(d: number, x = this.campo.bandeira.x, z = this.campo.bandeira.z) { return Math.max(1, d + (this.campo.terreno(x, z) - this.campo.terreno(this.bola.x, this.bola.z)) * .9); }
  /** Quanto o taco leva daqui, no ar, com a forca toda. */
  alcance(n = this.taco) { return TACOS[n]!.alcance * lugar(this.chao).forca ** 1.7; }
  /** O maior putt que a barra alcanca: muda em degraus, para a forca ficar facil de acertar. */
  get escala() { const d = this.distancia * 1.25; return [3, 6, 12, 20, 35, 60].find(e => e >= d) ?? 60; }
  get ePutt() { return this.taco === PUTTER; }
  preparar() {
    const { bandeira: b } = this.campo, d = this.distancia; this.mira = Math.atan2(b.x - this.bola.x, b.z - this.bola.z);
    if (this.noGreen) { this.taco = PUTTER; return; }
    const chao = this.chao, vale = this.valeComo(d) * .95, menor = chao === 'tee' ? 0 : 1; let n = PUTTER - 1; while (n > menor && this.alcance(n) < vale) n--;
    if (chao === 'sand' && d < 70) n = 6; this.taco = n;
    // Longe demais para chegar: mira o meio da grama baixa, onde a bola deve cair.
    const vai = this.alcance(n) * 1.06; if (vai < d - 12) { let melhor = Infinity; for (let z = 0; z < this.campo.comprimento; z += 4) { const x = this.campo.meio(z), e = Math.abs(Math.hypot(x - this.bola.x, z - this.bola.z) - vai); if (z > this.bola.z && e < melhor) { melhor = e; this.mira = Math.atan2(x - this.bola.x, z - this.bola.z); } } }
  }
  trocar(passo: number) { this.taco = Math.max(0, Math.min(PUTTER, this.taco + passo)); }
  /** A parte da barra que leva ate a bandeira, sem contar o vento. Acima de 1, o taco nao chega. */
  get marca() {
    if (this.ePutt) return this.marcaDoPutt().parte;
    const d = this.valeComo(this.distancia), t = TACOS[this.taco]!, rola = t.subida < 15 ? .1 : t.subida < 21 ? .06 : .035; return (d * (1 - rola)) / this.alcance();
  }
  /** Procura a forca que faz a bola chegar um pouco alem do buraco, e o caminho que ela faz. */
  marcaDoPutt() {
    const d = this.distancia, quer = d + Math.min(.45, .12 + d * .03), max = launchForDistance(this.escala, GRAMA); let a = .02, b = 1.35, pontos = [{ x: this.bola.x, z: this.bola.z, v: 0 }];
    const anda = (parte: number) => { pontos = preverRolagem(this.campo, this.bola, this.mira, this.rapidezDoPutt(parte, max), GRAMA) as typeof pontos; const f = pontos.at(-1)!; return (f.x - this.bola.x) * Math.sin(this.mira) + (f.z - this.bola.z) * Math.cos(this.mira); };
    for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (anda(m) < quer) a = m; else b = m; } anda((a + b) / 2); return { parte: (a + b) / 2, pontos };
  }
  /** A barra do putt anda em metros: metade da barra e metade da distancia. */
  private rapidezDoPutt(parte: number, max = launchForDistance(this.escala, GRAMA)) { return struckDistance(max, GRAMA) > 0 ? launchForDistance(this.escala * Math.max(.01, parte), GRAMA) : max; }

  /** parte: 0 a 1 da barra. erro: -1 (adiantou, sai para a esquerda) a 1 (atrasou, direita); zero e na mosca. */
  bater(parte: number, erro: number, valendo = true): Aviso[] {
    const t = TACOS[this.taco]!, l = lugar(this.chao), e = erro * l.erro, putt = this.ePutt, c = this.campo, de = { ...this.bola }, chaoAntes = this.chao, antes = this.distancia;
    const p = putt ? 0 : rapidezPara(t, Math.min(1, parte)), tiro = putt ? { ...de, mira: this.mira, desvio: e * 1.7, rapidez: this.rapidezDoPutt(parte), subida: 0, giro: 0, eixo: 0 }
      : { ...de, mira: this.mira, desvio: e * 3.4, rapidez: t.rapidez * p * l.forca * (1 - Math.abs(e) * .05), subida: t.subida, giro: t.giro * giroCom(p) * (l.forca < .95 ? .7 : 1), eixo: e * 11 };
    const r = this.calcular(tiro, putt); if (!valendo) return [{ tipo: 'tacada', r, taco: t }];
    this.tacadas++; if (!putt) { this.moscas = erro ? 0 : this.moscas + 1; this.feitos.mosca = Math.max(this.feitos.mosca, this.moscas); }
    this.feitos.capivaras += r.toques.some(q => q.oque === 'capivara') ? 1 : 0; if (chaoAntes === 'sand') this.daAreia = true;
    const avisos: Aviso[] = [{ tipo: 'tacada', r, taco: t }]; this.bola = { x: r.fim.x, z: r.fim.z };
    if (r.naCova) {
      if (putt) this.feitos.putt = Math.max(this.feitos.putt, Math.floor(antes)); this.bonus += Math.min(40, Math.floor(antes) * 2); this.fechar(avisos, false, Math.floor(antes)); return avisos;
    }
    if (r.perigo) {
      this.molhou ||= r.perigo === 'agua'; this.tacadas++; avisos.push({ tipo: r.perigo as 'agua' | 'fora' }); this.bola = r.perigo === 'agua' ? this.beira(r) ?? de : de;
    } else {
      if (!putt && this.noGreen && !this.noGreenEm) { this.noGreenEm = this.tacadas; if (this.tacadas <= c.par - 2) { this.feitos.green++; this.aposta = Math.max(0, 30 - Math.floor(this.distancia) * 2); this.bonus += this.aposta; if (this.distancia < 3) this.feitos.perto++; } }
      if (!putt) { const reta = Math.hypot(this.bola.x - de.x, this.bola.z - de.z); if (this.chao === 'fairway' && reta > this.feitos.longe) this.feitos.longe = Math.floor(reta); }
      // Encostada no buraco, a ultima e dada: ninguem espera um putt de um palmo.
      if (this.distancia < .4) { this.tacadas++; this.bola = { ...c.bandeira }; this.fechar(avisos, false, 0); return avisos; }
      avisos.push({ tipo: 'parou' });
    }
    if (this.tacadas >= c.par + 4) { avisos.push({ tipo: 'limite' }); this.fechar(avisos, true, 0); return avisos; }
    this.passear(); this.preparar(); return avisos;
  }
  private calcular(tiro: Parameters<typeof tacada>[0], putt: boolean) {
    const c = this.campo, bandeira = c.bandeira, y = c.terreno(bandeira.x, bandeira.z), haste: Solido = { ...bandeira, y: y - .1, h: 2.5, raio: .0095, tipo: 'haste' }, bichos: Solido[] = this.capivaras.map(k => ({ x: k.x, z: k.z, y: c.terreno(k.x, k.z), h: .62 * k.tamanho, raio: .42 * k.tamanho, tipo: 'capivara' }));
    return tacada(tiro, { bandeira, altura: (x: number, z: number) => c.altura(x, z), chao: (x: number, z: number) => c.chao(x, z), dentro: (x: number, z: number) => c.dentro(x, z), solidosPerto: (x: number, z: number) => { const l = c.solidosPerto(x, z), b = bichos.filter(k => Math.abs(k.x - x) < 2 && Math.abs(k.z - z) < 2), h = !putt && Math.abs(bandeira.x - x) < 2 && Math.abs(bandeira.z - z) < 2; return b.length || h ? [...l, ...b, ...(h ? [haste] : [])] : l; } }, { grama: GRAMA, vento: putt ? undefined : this.vento, mastro: !putt });
  }
  /** Caiu na agua: a bola volta para a beira por onde entrou, no lado de quem bateu. */
  private beira(r: Resultado) { const c = this.campo; for (let i = r.pontos.length - 1; i >= 0; i--) { const p = r.pontos[i]!; if (c.dentro(p.x, p.z) && ![0, 1.5, 3].some(a => [0, 2, 4].some(k => c.chao(p.x + a * Math.sin(k * .8), p.z + a * Math.cos(k * .8)) === 'water')) && Math.hypot(c.terreno(p.x + .5, p.z) - c.terreno(p.x - .5, p.z), c.terreno(p.x, p.z + .5) - c.terreno(p.x, p.z - .5)) < .45 && !c.solidosPerto(p.x, p.z).some(s => Math.hypot(s.x - p.x, s.z - p.z) < s.raio + .6)) return { x: p.x, z: p.z }; } return null; }
  private fechar(avisos: Aviso[], desistiu: boolean, metros: number) {
    const { par } = this.campo, saldo = this.tacadas - par, f = this.feitos, premios: string[] = []; let pontos = desistiu ? 0 : this.tacadas === 1 ? 400 : PONTOS[saldo] ?? 0;
    if (!desistiu) {
      f.buracos++; pontos += this.bonus; if (saldo <= 0) f.pares++; if (saldo < 0) f.birdies++; if (this.tacadas === 1) f.umaSo++; if (!this.molhou) f.secos++; if (this.daAreia && saldo <= 0) f.areia++;
      if (this.aposta && this.noGreenEm) premios.push(`Bola perto: +${this.aposta}`); if (metros) premios.push(`${metros} m até o buraco: +${Math.min(40, metros * 2)}`);
    }
    this.aposta = 0; const feito = { buraco: this.buraco, par, tacadas: this.tacadas, pontos, desistiu }; this.cartao.push(feito); avisos.push({ tipo: 'buraco', feito, premios });
  }

  /** Escolhe taco, mira e forca experimentando. `mao`: 0 joga certo; 1 erra como quem esta comecando. */
  piloto(mao = 0, sorte: () => number = () => .5) {
    const erro = () => (sorte() + sorte() - 1) * mao;
    if (this.noGreen || this.ePutt) { this.taco = PUTTER; const direto = this.mira; let melhor = { nota: Infinity, mira: direto, parte: .5 }; for (let k = -10; k <= 10; k++) { this.mira = direto + k * .02; const { parte, pontos } = this.marcaDoPutt(), b = this.campo.bandeira, nota = Math.min(...pontos.map(p => Math.hypot(p.x - b.x, p.z - b.z) + (p.v > 1.4 ? .05 : 0))); if (nota < melhor.nota) melhor = { nota, mira: this.mira, parte }; } this.mira = melhor.mira; return { parte: Math.max(.02, melhor.parte * (1 + erro() * .22)), erro: Math.abs(erro()) < .06 ? 0 : erro() * .8 }; }
    const base = this.mira, deu = this.taco, b = this.campo.bandeira; let melhor = { nota: Infinity, mira: base, parte: 1, taco: deu };
    for (const taco of new Set([deu, Math.max(0, deu - 1)])) { this.taco = taco; const m = Math.min(1, this.marca); for (const parte of m > .98 ? [1, .92] : [m, m * .92, Math.min(1, m * 1.08)]) for (let k = -3; k <= 3; k++) { this.mira = base + k * .035; const [a] = this.bater(parte, 0, false); if (a?.tipo !== 'tacada') continue; const { r } = a, chao = this.campo.chao(r.fim.x, r.fim.z), nota = Math.hypot(r.fim.x - b.x, r.fim.z - b.z) + (r.perigo ? 90 : 0) + (chao === 'sand' ? 14 : ['rough', 'native', 'rock', 'scree'].includes(chao) ? 9 : 0); if (nota < melhor.nota) melhor = { nota, mira: this.mira, parte, taco }; } }
    this.taco = melhor.taco; this.mira = melhor.mira; return { parte: Math.min(1, Math.max(.05, melhor.parte * (1 + erro() * .1))), erro: Math.abs(erro()) < .06 ? 0 : erro() };
  }
}
