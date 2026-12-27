// As regras da partida, sem desenho e sem som, para o teste e os simuladores usarem o mesmo codigo.
// A fisica da bicicleta e a do Cota Cero (mundo/dynamics.js). Os trechos, as estrelas, as manobras e os pontos sao daqui.
import { aim, DT, pilot, spawn, step, targetSpeed, turnLimit } from './mundo/dynamics.js';
import { clamp, random } from './mundo/math.js';
import { bounds, COURSES, gapAt } from './mundo/route.js';
import { checkpoints } from './mundo/run.js';

/** Cada trecho vai de um portao ate a praca. `bom`: segundos de uma descida sem erro (ferramentas/trechos-da-ladeira.mjs confere). */
export const TRECHOS = [
  { line: 0, portao: 0, nome: 'Cerro Cárcel, do alto', bom: 123 },
  { line: 1, portao: 0, nome: 'Cerro Alegre, do alto', bom: 76 },
  { line: 0, portao: 5, nome: 'Cerro Cárcel, da rua Cumming', bom: 76 },
  { line: 1, portao: 1, nome: 'Cerro Alegre, da escadaria', bom: 62 },
  { line: 0, portao: 3, nome: 'Cerro Cárcel, da rua Pérez', bom: 95 },
] as const;
export const LUZES = ['day', 'dusk'] as const;
export type Luz = (typeof LUZES)[number];
/** O desafio de um dia: o trecho, a luz e as estrelas, iguais para todos. */
export const planoDoDia = (dia: number) => ({ trecho: dia % TRECHOS.length, luz: LUZES[Math.floor(dia / 2) % 2]!, semente: dia });

export const ESTRELAS = 100, POR_ESTRELA = 30, POR_MANOBRA = 150, CAMINHO = 500, RAPIDEZ = 1500, LIMITE = 240;
export interface Comando { lado: number; freio: boolean; manobra: boolean }
export type Aviso = 'estrela' | 'manobra' | 'chegou' | 'tempo' | 'bateu';
export interface Estrela { s: number; x: number; pega: boolean }
export interface Evento { type: string; [k: string]: unknown }

/** Trilhas de 5 estrelas, ora de um lado, ora do outro, so onde a rua e larga: quem segue pelo meio nao pega. Longe dos vaos, das paredes e dos carros. */
export function porEstrelas(line: number, inicio: number, semente: number): Estrela[] {
  const c = COURSES[line], r = random(semente * 7919 + line * 101 + Math.round(inicio)), de = inicio + 22, ate = c.finish - 26, trilhas = ESTRELAS / 5, passo = (ate - de) / trilhas, l: Estrela[] = [];
  /** Quanto da para sair do meio aqui, para este lado. Zero onde nao cabe estrela, e tambem um pouco antes de carro, poste ou porta: ninguem deve bater por seguir as estrelas. */
  const espaco = (s: number, lado: number) => { if (gapAt(line, s) || c.jumps.some((j: any) => !j.side && s > j.s - 2 && s < j.s + j.span + 3)) return 0; if (c.obstacles.some((o: any) => (!o.side || o.side === lado) && s > o.s - (o.side ? 13 : 20) && s < o.end + 1.5)) return 0; const b = bounds(line, s); return lado > 0 ? b.right - .8 : -b.left - .8; };
  let lado = r() < .5 ? -1 : 1, livre = de;
  for (let g = 0; g < trilhas; g++) {
    lado = -lado; const vao = 3.6; let onde = de + g * passo, melhor = -1, para = lado;
    for (let k = 0; k < 24; k++) {
      const s = Math.max(livre, de + g * passo) + r() * Math.max(1, passo - vao * 4), z = k < 14 ? lado : -lado; if (s + vao * 4 > ate) continue;
      const menor = Math.min(...[0, 1, 2, 3, 4].map(n => espaco(s + n * vao, z))), nota = Math.min(1.7, menor) + (z === lado ? .15 : 0); if (nota > melhor) { melhor = nota; onde = s; para = z; }
    }
    lado = para; for (let n = 0; n < 5; n++) { const s = onde + n * vao; l.push({ s, x: lado * Math.max(0, Math.min(2.3, espaco(s, lado))) * (.86 + .14 * Math.sin((n + 1) / 6 * Math.PI)), pega: false }); }
    livre = onde + vao * 5 + 5;
  }
  return l.sort((a, b) => a.s - b.s);
}

export class Partida {
  b: any; estrelas: Estrela[]; pegas = 0; manobras = 0; saltos = 0; quedas = 0; acabou = false; chegou = false; pico = 0; /** Para as conquistas: o maior salto, em segundos no ar. */ ar = 0; eventos: Evento[] = [];
  readonly numero: number; readonly luz: Luz; readonly trecho: (typeof TRECHOS)[number]; readonly inicio: number; readonly fim: number;
  private sobra = 0; private quer = 0; private solta = 0; private ajuda = 0; private noAr = 0; private guia = 0; private proxima = 0;
  constructor(numero: number, semente: number, luz: Luz = 'day') {
    this.numero = numero; this.luz = luz; this.trecho = TRECHOS[numero]!; const p = checkpoints(this.trecho.line)[this.trecho.portao];
    this.inicio = p.s; this.fim = COURSES[this.trecho.line].finish; this.b = spawn(this.trecho.line, p.s, p.speed); this.b.splits = []; this.estrelas = porEstrelas(this.trecho.line, p.s, semente);
  }
  get segundos() { return this.b.time as number; }
  get metros() { return Math.floor(this.b.s - this.inicio); }
  get falta() { return Math.max(0, Math.ceil(this.fim - this.b.s)); }
  get rapidez() { const t = this.segundos / this.trecho.bom; return this.chegou ? Math.round(RAPIDEZ * clamp((1.6 - t) / .65)) : 0; }
  get pontos() { return Math.round(CAMINHO * clamp((this.b.s - this.inicio) / (this.fim - this.inicio))) + this.pegas * POR_ESTRELA + this.manobras * POR_MANOBRA + this.rapidez; }
  /** Avanca em passos fixos. Sem comando, joga o piloto. */
  passo(dt: number, c: Comando | null): Aviso[] {
    const a: Aviso[] = []; this.eventos = []; this.sobra += Math.min(dt, .1);
    if (c?.manobra) this.quer = .7;
    while (this.sobra >= DT && !this.acabou) { this.sobra -= DT; this.tique(c, a); }
    return a;
  }
  private tique(c: Comando | null, a: Aviso[]) {
    const b = this.b, antes = b.s, alvo = targetSpeed(b.line, b.s); let u: any;
    if (c) {
      // Porta estreita na frente: a ajuda segura o meio. E o batente so raspa: ver wall() em mundo/dynamics.js.
      const porta = COURSES[b.line].obstacles.some((o: any) => !o.side && b.s > o.s - 16 && b.s < o.end);
      // A bicicleta pedala sozinha e freia sozinha quando passa muito do ponto; depois de uma queda, ela segue a rua com mais firmeza por um tempo.
      this.guia += (clamp(c.lado, -1, 1) - this.guia) * .1; const freia = clamp((b.speed - alvo * 1.22) * .5); this.ajuda = Math.max(0, this.ajuda - DT);
      u = { steer: this.guia * (porta ? .5 : 1), assist: this.ajuda || porta ? .92 : .72, firme: porta ? .9 : 0, pedal: c.freio || freia ? 0 : 1, front: Math.max(c.freio ? .8 : 0, freia), rear: c.freio ? .35 : 0, shift: b.surface === 'stairs' ? -1 : 0 };
    } else { u = this.piloto(); if (b.lip && !b.trick) this.quer = .2; }
    this.quer = Math.max(0, this.quer - DT); this.solta = Math.max(0, this.solta - DT);
    // Uma manobra por salto. As duas se revezam: girar a bicicleta e soltar as maos.
    if (!b.grounded && b.lip && !b.trick && !this.noAr && this.quer) { u.grab = this.manobras % 2 ? 'nohand' : 'tailwhip'; this.solta = .34; } else if (b.trick === 'nohand' && this.solta) u.grab = 'nohand';
    step(b, u, DT); this.pico = Math.max(this.pico, b.speed);
    for (const e of b.events) {
      this.eventos.push({ ...e });
      if (e.type === 'style') { this.noAr = 1; this.quer = 0; }
      else if (e.type === 'jump' && e.lip !== undefined) this.saltos++;
      else if (e.type === 'land') { if (e.grade !== 'crash') this.ar = Math.max(this.ar, e.air); if (this.noAr && e.grade !== 'crash') { this.manobras++; a.push('manobra'); } this.noAr = 0; }
      else if (e.type === 'crash') { this.quedas++; this.noAr = 0; a.push('bateu'); }
      else if (e.type === 'recover') { this.ajuda = 4; this.guia = 0; }
      else if (e.type === 'finish') { this.acabou = this.chegou = true; a.push('chegou'); }
    }
    if (!b.crash) for (let i = this.proxima; i < this.estrelas.length && this.estrelas[i]!.s < b.s + .6; i++) {
      const q = this.estrelas[i]!; if (!q.pega && q.s > antes - .6 && Math.abs(q.x - b.x) < .8) { q.pega = true; this.pegas++; a.push('estrela'); }
    }
    while (this.proxima < this.estrelas.length && this.estrelas[this.proxima]!.s < b.s - 12) this.proxima++;
    if (!this.acabou && b.time >= LIMITE) { this.acabou = true; a.push('tempo'); }
  }
  /** O piloto dos testes: segue a linha do original e se desloca ate as estrelas. */
  piloto(): any {
    const b = this.b, u: any = pilot(b), q = this.estrelas.find(e => !e.pega && e.s > b.s + .8), v = b.speed;
    if (q && q.s - b.s < 16) { const x = b.x + (q.x - b.x) * clamp(v * .3 / (q.s - b.s), 0, 1), lim = bounds(b.line, b.s); u.steer = clamp(u.steer + (clamp(x, lim.left + .6, lim.right - .6) - aim(b.line, b.s)) * 10 / Math.max(v, 4) / Math.max(.01, turnLimit(v, 1)), -1, 1); }
    return u;
  }
}
