// As regras da partida, sem desenho e sem som, para o teste e os simuladores usarem o mesmo codigo.
// A fisica do voo e a do Lowtrace (mundo/flight.js). Os aros, os rasantes, os giros, a volta ao ar e os pontos sao daqui.
import { ajudar } from './mundo/assist.js';
import { follow } from './mundo/autopilot.js';
import { deploy, stepCanopy } from './mundo/canopy.js';
import { contact, probeObjects } from './mundo/contact.js';
import { DT, launch, newPilot, stepFlight, trick } from './mundo/flight.js';
import { routeHeight } from './mundo/lines.js';
import { clamp, random } from './mundo/math.js';
import { EXIT, groundAt, height, lineX, PULL, zoneAt } from './mundo/terrain.js';

/** Tres caminhos na mesma montanha, do mais largo ao mais apertado. */
export const CAMINHOS = [{ nome: 'Encosta Branca', jeito: 'aberta e larga' }, { nome: 'Vale do Riacho', jeito: 'com curvas e um riacho' }, { nome: 'Passo das Agulhas', jeito: 'estreito, entre rochas' }] as const;
/** Os cinco ceus do mundo, na ordem de mundo/atmosphere.js. */
export const CEUS = ['de manhã', 'no pôr do sol', 'com o céu nublado', 'no fim da tarde', 'no inverno'] as const;
/** O desafio de um dia: o caminho, o ceu e os aros, iguais para todos. */
export const planoDoDia = (dia: number) => ({ caminho: dia % CAMINHOS.length, ceu: Math.floor(dia / 2) % CEUS.length, semente: dia });

export const AROS = 40, POR_ARO = 60, POR_GIRO = 80, TRECHO = 400, LIMPO = 500, BAIXO = 8, RENTE = 4, RAIO_DO_ARO = 4.4, PEGA = 5, RECARGA = 8, LIMITE = 240;
const INICIO = 460, ULTIMA = PULL - 170;
export interface Comando { lado: number; sobe: number; giro: boolean }
export type Aviso = 'aro' | 'giro' | 'bateu' | 'voltou' | 'chegou' | 'tempo' | 'rasante';
export interface Aro { d: number; x: number; y: number; pega: boolean }
export interface Mundo { grid: Map<number, unknown[]> }

const livre = (mundo: Mundo, x: number, y: number, d: number) => { const r = { range: 0, kind: '' }; probeObjects(mundo.grid, x, y, d, r); return r.range > 3.9; };
/** Aros perto do chao, ora de um lado do caminho, ora do outro, e nunca encostados em rocha, arvore ou cabo. */
export function porAros(mundo: Mundo, caminho: number, semente: number): Aro[] {
  const r = random(semente * 7919 + caminho * 101 + 17), passo = (ULTIMA - INICIO) / (AROS - 1), largo = [13, 9, 6][caminho]!, l: Aro[] = []; let lado = r() < .5 ? -1 : 1;
  for (let i = 0; i < AROS; i++) {
    lado = -lado; let melhor: Aro | null = null;
    for (let k = 0; k < 14; k++) {
      const d = INICIO + i * passo + (r() - .5) * passo * .4, fora = k > 11 ? 0 : lado * largo * (.25 + .75 * r()) * (1 - k / 14), x = lineX(caminho, d) + fora, y = Math.max(groundAt(x, d) + 4.8 + 2.2 * r(), k > 11 ? routeHeight(caminho, d) : -9e9);
      melhor = { d, x, y, pega: false }; if (livre(mundo, x, y, d) && livre(mundo, x, y, d - 9) && groundAt(x, d - 12) < y + 6) break;
    }
    l.push(melhor!);
  }
  return l;
}

export class Partida {
  s: any; aros: Aro[]; pegas = 0; giros = 0; quedas = 0; rasantes = 0; metrosRente = 0; acabou = false; chegou = false; pico = 0; alto = 0;
  /** Segundos que faltam para voltar ao ar depois de encostar. Zero em voo. */
  volta = 0; ultimaBatida = '';
  readonly caminho: number; readonly ceu: number; private mundo: Mundo;
  private sobra = 0; private soma = 0; private quer = 0; private proxima = 0; private girouEm = -99; private contados = 0; private longe = 0; private colado = 0; private perdoadas = 0; /** Mais segundos seguidos rente ao chao, para as conquistas. */ maiorRente = 0;
  constructor(mundo: Mundo, caminho: number, semente: number, ceu = 0) {
    this.mundo = mundo; this.caminho = caminho; this.ceu = ceu; this.s = newPilot(EXIT + 1, 0); this.s.winter = ceu === 4; launch(this.s); this.aros = porAros(mundo, caminho, semente);
  }
  get segundos() { return this.s.t as number; }
  get falta() { return Math.max(0, Math.ceil(PULL - this.s.d)); }
  /** 2: colado no chao. 1: baixo. 0: alto demais para valer. */
  get faixa() { return this.s.phase !== 'flight' || this.volta || this.s.t < 7 ? 0 : this.s.agl < RENTE ? 2 : this.s.agl < BAIXO ? 1 : 0; }
  get recarga() { return clamp((this.s.t - this.girouEm) / RECARGA); }
  /** Voar limpo: cada toque tira 100, ate zero. O toque que pega um aro no mesmo instante nao desconta. */
  get limpo() { return this.chegou ? Math.max(0, LIMPO - 100 * (this.quedas - this.perdoadas)) : 0; }
  get pontos() { return Math.floor(TRECHO * clamp(this.longe / PULL)) + Math.floor(this.rasantes) + this.pegas * POR_ARO + this.giros * POR_GIRO + this.limpo; }
  /** Avanca em passos fixos. Sem comando, voa o piloto. */
  passo(dt: number, c: Comando | null): Aviso[] {
    const a: Aviso[] = []; this.sobra += Math.min(dt, .1); if (c?.giro) this.quer = .5;
    while (this.sobra >= DT && !this.acabou) { this.sobra -= DT; this.tique(c, a); }
    return a;
  }
  /** Depois da chegada, so a imagem anda: o paraquedas abre. */
  descer(dt: number) { this.soma += Math.min(dt, .1); while (this.soma >= DT) { this.soma -= DT; if (this.s.phase === 'opening' || this.s.phase === 'canopy') { stepCanopy(this.s, {}, DT); contact(this.s, null); } } }
  private tique(c: Comando | null, a: Aviso[]) {
    const s = this.s;
    if (this.volta) { this.volta = Math.max(0, this.volta - DT); s.t += DT; if (!this.volta) { this.porNoAr(); a.push('voltou'); } if (s.t >= LIMITE) this.parar(a); return; }
    const antes = s.d, u: any = c ? ajudar(s, { steer: clamp(c.lado, -1, 1), pitch: clamp(c.sobe, -1, 1) }, this.caminho) : this.piloto();
    this.quer = Math.max(0, this.quer - DT); if (!c && s.agl > 6 && s.d < PULL - 300) this.quer = .1;
    if (this.quer && s.t > 7 && this.recarga >= 1 && trick(s, false, s.steer < 0 ? -1 : 1)) { this.girouEm = s.t; this.quer = 0; }
    stepFlight(s, u, DT); this.pico = Math.max(this.pico, s.speed); this.alto = Math.max(this.alto, s.agl);
    const bateu = contact(s, this.mundo.grid); s.zone = zoneAt(s.d);
    // O aro conta mesmo que a pessoa encoste no chao no mesmo instante; esse toque fica perdoado e nao desconta os 100 do voo limpo.
    let noAro = false;
    for (let i = this.proxima; i < this.aros.length && this.aros[i]!.d < s.d + 1; i++) {
      const q = this.aros[i]!; if (!q.pega && q.d >= antes - 2 && Math.hypot(q.x - s.x, q.y - s.y) < PEGA) { q.pega = true; this.pegas++; noAro = true; a.push('aro'); }
    }
    if (bateu && bateu !== 'brush') { this.bater(bateu, noAro); a.push('bateu'); return; }
    if ((s.tricks || 0) > this.contados) { this.contados = s.tricks; this.giros++; a.push('giro'); }
    const anda = Math.max(0, Math.min(s.d, PULL) - this.longe); this.longe += anda;
    if (this.faixa) { this.rasantes += anda * (this.faixa === 2 ? .5 : .25); this.metrosRente += anda; const era = this.colado; this.colado += DT; this.maiorRente = Math.max(this.maiorRente, this.colado); if (era < 3 && this.colado >= 3) a.push('rasante'); } else this.colado = 0;
    while (this.proxima < this.aros.length && this.aros[this.proxima]!.d < s.d - 30) this.proxima++;
    if (s.d >= PULL) { deploy(s); this.acabou = this.chegou = true; a.push('chegou'); } else if (s.t >= LIMITE) this.parar(a);
  }
  private parar(a: Aviso[]) { this.acabou = true; a.push('tempo'); }
  private bater(em: string, noAro = false) { this.quedas++; if (noAro) this.perdoadas++; this.ultimaBatida = em; this.volta = .9; this.colado = 0; this.quer = 0; }
  /** Volta ao ar sobre o caminho, mais alto e um pouco adiante, em um lugar sem nada na frente. */
  private porNoAr() {
    const s = this.s, l = this.caminho; let d = Math.max(420, s.d + 6), sobe = 16;
    const y = (e: number) => Math.max(routeHeight(l, e), height(lineX(l, e), e) + 6) + sobe;
    procura: for (; d < PULL - 60; d += 12) { for (sobe of [16, 9, 3]) { let ok = true; for (let e = d - 6; e < d + 46; e += 4) if (!livre(this.mundo, lineX(l, e), y(e), e)) { ok = false; break; } if (ok) break procura; } }
    const inclina = (y(d - 8) - y(d + 24)) / 32;
    Object.assign(s, { d, x: lineX(l, d), y: y(d), heading: Math.atan((lineX(l, d + 8) - lineX(l, d - 8)) / 16), angle: clamp(Math.atan(inclina), .1, .9), speed: Math.max(44, Math.min(52, s.speed)), bank: 0, steer: 0, pitch: 0, roll: 0, rotating: 0, back: false, stall: 0, flare: 0, shake: 0, alpha: .4, near: 100, inflation: 1 });
    contact(s, null); this.longe = Math.max(this.longe, d);
  }
  /** O piloto dos testes: segue o caminho do original e se desloca ate os aros. */
  piloto(): any {
    const s = this.s, l = this.caminho; if (s.d < 300) return follow(s, l);
    const antes = this.aros.filter(q => q.d <= s.d).at(-1), q = this.aros.find(p => p.d > s.d);
    if (!q) return follow(s, l);
    const de = antes ?? { d: 300, x: lineX(l, 300), y: routeHeight(l, 300) }, fora = (p: { d: number; x: number }) => p.x - lineX(l, p.d), alem = (p: { d: number; y: number }) => p.y - routeHeight(l, p.d);
    const f = (d: number) => { const k = clamp((d - de.d) / (q.d - de.d)); return k * k * (3 - 2 * k); };
    return follow(s, l, { x: (i: number, d: number) => lineX(i, d) + fora(de) + (fora(q) - fora(de)) * f(d), y: (i: number, d: number) => Math.max(height(lineX(i, d), d) + 3.4, routeHeight(i, d) + alem(de) + (alem(q) - alem(de)) * f(d)) });
  }
}
