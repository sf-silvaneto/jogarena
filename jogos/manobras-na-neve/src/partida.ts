// As regras da partida, sem desenho e sem som, para o teste e os simuladores usarem o mesmo codigo.
// A fisica da prancha e a do Rimefall (mundo/physics.js). Os baloes, as manobras com um botao, a volta de pe e os pontos sao daqui.
import { autopilot, predictLanding, steerTo } from './mundo/autopilot.js';
import { brakeSide } from './mundo/corral.js';
import { lineHeading, lines, lineX } from './mundo/course.js';
import { stoneHeight } from './mundo/outcrops.js';
import { createState, step, STEP } from './mundo/physics.js';
import { clamp, FINISH, height, sample } from './mundo/terrain.js';

/** Tres descidas na mesma montanha, na ordem de mundo/course.js. */
export const DESCIDAS = [{ nome: 'Encosta Aberta', jeito: 'larga, com saltos baixos' }, { nome: 'Fenda Azul', jeito: 'estreita, entre paredões' }, { nome: 'Crista dos Saltos', jeito: 'com saltos bem altos' }] as const;
export const TEMPOS = [{ id: 'day', nome: 'com sol' }, { id: 'dawn', nome: 'no amanhecer' }, { id: 'storm', nome: 'com neve caindo' }] as const;
/** O desafio de um dia: a descida, o tempo e os baloes, iguais para todos. */
export const planoDoDia = (dia: number) => ({ descida: dia % DESCIDAS.length, tempo: Math.floor(dia / 2) % TEMPOS.length, semente: dia });

export const BALOES = 60, POR_BALAO = 30, TRECHO = 300, POR_QUEDA = 60, POR_MEIA_VOLTA = 60, POR_MORTAL = 150, POR_PEGADA = 30, LIMPO = 300, RAPIDO = 600, IDEAL = 62, DEVAGAR = 125, PEGA = 1.9, LIMITE = 180;
const GRUPO = 5, INICIO = 40, ULTIMO = FINISH - 60, MEIA = .39;
export interface Comando { lado: number; frente: number; botao: boolean }
export type Aviso = 'balao' | 'salto' | 'manobra' | 'caiu' | 'voltou' | 'chegou' | 'tempo';
export interface Balao { d: number; x: number; y: number; pego: boolean }

function sorteio(semente: number) { let a = (semente * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const linha = (n: number): any => lines[n];
const abismo = (l: any, d: number) => l.features.some((f: any) => f.drop && d > f.d - 6 && d < f.d + 34);
/** Baloes na altura do peito, em fileiras de cinco, ora de um lado da descida, ora do outro, longe de pedra e de penhasco. */
export function porBaloes(descida: number, semente: number): Balao[] {
  const r = sorteio(semente * 31 + descida * 7 + 3), l = linha(descida), grupos = BALOES / GRUPO, passo = (ULTIMO - INICIO) / grupos, largo = [15, 6.5, 10][descida]!, saida: Balao[] = []; let lado = r() < .5 ? -1 : 1;
  for (let g = 0; g < grupos; g++) {
    lado = -lado; let d0 = INICIO + g * passo + r() * 14, fora = lado * largo * (.45 + .55 * r());
    for (let k = 0; k < 40; k++) { let ok = true; for (let i = 0; i < GRUPO; i++) { const d = d0 + i * 7, x = lineX(l, d) + fora; if (abismo(l, d) || sample(x, d, {}).surface === 'rock' || stoneHeight(x, d, height(x, d)) > height(x, d) + .1) { ok = false; break; } } if (ok) break; if (k % 8 === 7) d0 += 5; else fora = fora * .8 + (r() - .5) * 2; }
    for (let i = 0; i < GRUPO; i++) { const d = d0 + i * 7, x = lineX(l, d) + fora * (1 - .08 * i); saida.push({ d, x, y: height(x, d) + 1.5, pego: false }); }
  }
  return saida.sort((a, b) => a.d - b.d);
}

export class Partida {
  s: any; baloes: Balao[]; pegos = 0; manobras = 0; estilo = 0; quedas = 0; maior = 0; acabou = false; chegou = false; pico = 0; ultima = ''; valeu = 0; /** Para as conquistas: o maior giro, em graus, e os mortais do melhor salto. */ giro = 0; mortais = 0;
  /** Segundos que faltam para voltar de pe depois de cair. */
  volta = 0; tempo = 0;
  readonly descida: number;
  /** Chamado a cada passo da fisica, para o rastro e a camera. */
  aoPasso: ((s: any) => void) | null = null;
  /** O que a fisica contou desde o ultimo passo(), para o som. */
  eventos: any[] = [];
  private sobra = 0; private proximo = 0; private longe = 0; private parado = 0; private segura = false; private armado = false; private antes = false; private jeito = ''; private girando = 0;
  constructor(descida: number, semente: number) { this.descida = descida; this.s = createState(0, 0, 0, 0, true); this.baloes = porBaloes(descida, semente); }
  get segundos() { return this.tempo; }
  get falta() { return Math.max(0, Math.ceil(FINISH - this.s.d)); }
  get noAr() { return !this.s.grounded && !this.volta; }
  get limpo() { return this.chegou ? Math.max(0, LIMPO - POR_QUEDA * this.quedas) : 0; }
  get rapidez() { return this.chegou ? Math.round(RAPIDO * clamp((DEVAGAR - this.tempo) / (DEVAGAR - IDEAL))) : 0; }
  get pontos() { return Math.floor(TRECHO * clamp(this.longe / FINISH)) + this.pegos * POR_BALAO + this.estilo + this.limpo + this.rapidez; }
  /** Avanca em passos fixos. Sem comando, desce o piloto. */
  passo(dt: number, c: Comando | null): Aviso[] { const a: Aviso[] = []; this.eventos = []; this.sobra += Math.min(dt, .1); while (this.sobra >= STEP && !this.acabou) { this.sobra -= STEP; this.tique(c, a); this.eventos.push(...this.s.events); this.aoPasso?.(this.s); } return a; }
  /** Depois da chegada, a prancha freia ate parar. */
  parar(dt: number) { this.sobra += Math.min(dt, .1); while (this.sobra >= STEP) { this.sobra -= STEP; step(this.s, { steer: brakeSide(this.s) || .3, brake: 1 }, STEP); this.aoPasso?.(this.s); } }
  private tique(c: Comando | null, a: Aviso[]) {
    let s = this.s; this.tempo += STEP;
    if (this.volta) { this.volta = Math.max(0, this.volta - STEP); step(s, {}, STEP); if (!this.volta) { this.porDePe(); a.push('voltou'); } this.fim(a); return; }
    const antes = s.d, estava = s.grounded; step(s, c ? this.traduzir(c) : this.piloto(), STEP); this.pico = Math.max(this.pico, s.speed);
    for (const e of s.events) {
      if (e.type === 'takeoff') { this.jeito = ''; this.girando = 0; }
      if (e.type === 'land' && e.grade !== 'crash') this.pousar(e, a);
    }
    if (estava && !s.grounded) this.armado = !!c?.botao;
    if (s.crashed) { this.quedas++; this.volta = 1.3; this.segura = false; a.push('caiu'); return; }
    // Quem ficou parado, preso em uma pedra ou na grade, volta para a descida.
    this.parado = s.grounded && s.speed < 1.2 && this.tempo > 5 ? this.parado + STEP : 0; if (this.parado > 2.5) { this.parado = 0; this.volta = .6; return; }
    this.longe = Math.max(this.longe, Math.min(FINISH, s.d));
    for (let i = this.proximo; i < this.baloes.length && this.baloes[i]!.d < s.d + 2; i++) { const b = this.baloes[i]!; if (!b.pego && b.d >= antes - 2 && Math.hypot(b.x - s.x, b.d - s.d) < PEGA && Math.abs(b.y - s.y - .9) < 2.4) { b.pego = true; this.pegos++; a.push('balao'); } }
    while (this.proximo < this.baloes.length && this.baloes[this.proximo]!.d < s.d - 20) this.proximo++;
    this.fim(a);
  }
  private fim(a: Aviso[]) { if (this.s.d >= FINISH && !this.volta) { this.acabou = this.chegou = true; a.push('chegou'); } else if (this.tempo >= LIMITE) { this.acabou = true; a.push('tempo'); } }
  private pousar(e: any, a: Aviso[]) {
    const meias = Math.abs(e.spin) / 180, mortais = Math.abs(e.flip) / 360, n = meias * POR_MEIA_VOLTA + mortais * POR_MORTAL + (e.grabs?.length && (meias || mortais) ? POR_PEGADA : 0); this.maior = Math.max(this.maior, e.airTime);
    if (!n) { if (e.airTime > .9) a.push('salto'); return; }
    this.giro = Math.max(this.giro, Math.round(meias * 180)); this.mortais = Math.max(this.mortais, Math.round(mortais)); this.manobras++; this.estilo += n; this.valeu = n; this.ultima = mortais ? (mortais > 1 ? 'Mortal duplo' : 'Mortal') + (meias ? ` com ${meias * 180}` : '') : `Giro de ${meias * 180}`; a.push('manobra');
  }
  /** Um botao so. No chao, segurar abaixa e soltar pula. No ar, segurar faz a manobra, e ela so comeca se der tempo de pousar. */
  private traduzir(c: Comando): any {
    const s = this.s, lado = clamp(c.lado, -1, 1), frente = clamp(c.frente, -1, 1), apertou = c.botao && !this.antes; this.antes = c.botao;
    if (s.grounded) {
      this.segura = c.botao; this.girando = 0; const funil = clamp((s.d - FINISH + 95) / 45), solta = 1 - Math.abs(lado) * (1 - funil), guia = steerTo(s, linha(this.descida), 0);
      // Perto da chegada, a prancha puxa para o portao, para ninguem parar na grade.
      return { steer: clamp(lado * (1 - .8 * funil) + guia * (.62 + .3 * funil) * solta, -1, 1), lean: Math.max(0, frente) * .8, brake: Math.max(0, -frente), jump: this.segura };
    }
    // Quem saltou com o botao apertado ainda pode soltar para pular mais alto; depois disso, o botao e a manobra.
    if (this.armado && !c.botao) this.armado = false; const jump = this.armado && s.airTime < .16; if (s.airTime >= .16) this.armado = false;
    if (apertou && !this.jeito || (c.botao && !this.armado && !this.jeito && s.airTime > .2)) { this.jeito = Math.abs(frente) > .55 && Math.abs(frente) > Math.abs(lado) ? 'mortal' : 'giro'; this.girando = this.jeito === 'mortal' ? (frente > 0 ? -1 : 1) : lado < -.2 ? -1 : 1; }
    if (!this.jeito) return { jump };
    const resta = predictLanding(s)!.time, mortal = this.jeito === 'mortal', volta = mortal ? Math.PI * 2 : Math.PI, feito = Math.abs(mortal ? s.flip : s.spin), veloz = mortal ? 6.25 : 8.1, falta = Math.ceil((feito + .02) / volta) * volta - feito;
    // Termina a volta que comecou; so comeca outra se o botao continua apertado e o tempo no ar da.
    const nova = falta > volta * .93, gira = nova ? c.botao && resta > volta / veloz + (mortal ? .16 : .14) : falta > .5; if (!gira && (nova || feito < .1)) { if (!c.botao) this.jeito = ''; }
    return { jump, spin: !mortal && gira ? this.girando : 0, flip: mortal && gira ? this.girando : 0, grab: resta > MEIA && s.airTime > .14 && c.botao ? (mortal ? 'mute' : 'tail') : '' };
  }
  /** De pe outra vez, sobre a descida e um pouco adiante, longe de pedra e de beirada. */
  private porDePe() {
    const l = linha(this.descida), velho = this.s; let d = Math.min(FINISH - 30, Math.max(this.longe + 4, velho.d + 2));
    for (let k = 0; k < 30 && d < FINISH - 30; k++, d += 4) { const x = lineX(l, d); if (!abismo(l, d) && !abismo(l, d + 5) && sample(x, d, {}).surface !== 'rock' && stoneHeight(x, d, height(x, d)) < height(x, d) + .1) break; }
    const s = createState(lineX(l, d), d, 11, lineHeading(l, d), true); s.t = velho.t; this.s = s; this.armado = this.segura = false; this.jeito = ''; this.longe = Math.max(this.longe, d);
  }
  /** O piloto dos testes: o do original, puxado para os baloes. */
  piloto(): any {
    const s = this.s, l = linha(this.descida), b = this.baloes.find(q => q.d > s.d + 3), u: any = autopilot(s, l, { speed: 19, noise: 0, seed: 1, tricks: true });
    if (s.grounded && b && b.d - s.d < 34) { const quer = Math.atan2(b.x - s.x, Math.max(4, b.d - s.d)); u.steer = clamp((quer - s.heading) * 3.2, -1, 1); }
    return u;
  }
}
