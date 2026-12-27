// As regras da descida. A montanha, a fisica da bicicleta, as manobras e a nota dos juizes vem do Dustwake (pasta descida/); os pontos, a manobra da vez, o desafio do dia e o piloto dos testes sao daqui.
import { DT, pilot } from './descida/physics.js';
import { LINES } from './descida/course.js';
import { marks } from './descida/judging.js';
import { Ride } from './descida/run.js';

/** `treino`: 0 e a descida inteira, com pontos; de 1 em diante, comeca perto daquele salto e nao conta pontos. */
export interface Plano { trilha: number; roupa: number; manobra: number; treino: number }
export const TRILHAS: { nome: string; jeito: string }[] = LINES.map((l: { name: string }, i: number) => ({ nome: l.name, jeito: ['a mais aberta', 'estreita e cheia de curvas', 'os maiores vãos'][i]! }));
export const ROUPAS = ['Vermelha', 'Amarela', 'Azul', 'Laranja', 'Verde', 'Roxa'].map(nome => ({ nome, jeito: 'roupa e bicicleta' }));
export type Manobra = 'nohand' | 'onefoot' | 'barspin' | 'tailwhip' | 'extend' | 'backflip' | 'frontflip' | 'spin' | 'table';
export const NOME_DA_MANOBRA: Record<Manobra, string> = { nohand: 'Sem as mãos', onefoot: 'Pé solto', barspin: 'Giro do guidão', tailwhip: 'Giro da bike', extend: 'Voo esticado', backflip: 'Mortal para trás', frontflip: 'Mortal para a frente', spin: 'Giro 360', table: 'Bike deitada' };
/** As que podem ser a manobra da vez: todas saem no teclado, no toque e no controle. */
export const MANOBRAS: Manobra[] = ['nohand', 'onefoot', 'barspin', 'extend', 'spin', 'backflip', 'tailwhip', 'frontflip'];
/** O desafio de um dia: trilha, roupa e manobra iguais para todos. */
/** A trilha acompanha a meta do dia, em jogos/cadastro.ts: a mais dificil vem no dia da menor meta. Mudou aqui, mude la. */
const DO_DIA = [0, 1, 0, 2];
export const planoDoDia = (dia: number): Plano => ({ trilha: DO_DIA[dia % 4]!, roupa: (dia + Math.floor(dia / 6)) % 6, manobra: (dia * 3 + Math.floor(dia / 8)) % MANOBRAS.length, treino: 0 });
/** Os saltos de uma trilha, para o treino. */
export const saltosDe = (trilha: number): { nome: string; n: number }[] => LINES[trilha].features.map((f: { name: string }, i: number) => ({ nome: f.name, n: i + 1 })).slice(1, -1);

export const POR_NOTA = 90, DA_VEZ = 500, VEZES = 2, POR_QUEDA = 200, QUEDAS_QUE_CONTAM = 8, CAIDO = 1.7;
export interface Comando { steer: number; pedal: number; front: number; rear: number; pump: boolean; shift: number; roll: number; grab: string; assist?: number; spin?: number }
export type Aviso = { type: string; [k: string]: any };
export type Nota = Record<'line' | 'amplitude' | 'style' | 'control' | 'flow' | 'total', number>;

export class Partida {
  readonly plano: Plano; readonly descida: any; readonly treino: boolean; readonly manobra: Manobra;
  /** Para as conquistas, as estrelas e as missoes. */
  quedas = 0; daVez = 0; tempo = 0; largou = false; acabou = false; cabine = true; rapido = 0;
  private sobra = 0; private seguidas = 0; private onde = -1;
  constructor(plano: Plano) {
    this.plano = plano; this.treino = plano.treino > 0; this.manobra = MANOBRAS[plano.manobra]!;
    this.descida = new Ride(plano.trilha, plano.treino ? Math.max(0, plano.treino - 1) : 0); this.descida.kit = plano.roupa;
  }
  get b() { return this.descida.b; }
  get caminho(): number { return this.acabou ? 1 : Math.max(0, Math.min(1, this.b.s / 1200)); }
  get nota(): Nota { return marks(this.descida.card) as any; }
  get bonus() { return DA_VEZ * Math.min(VEZES, this.daVez); }
  /** Cair tira pontos, mas so ate um limite: quem esta aprendendo tambem termina com pontos. */
  get desconto() { return POR_QUEDA * Math.min(QUEDAS_QUE_CONTAM, this.quedas); }
  get pontos() { return this.treino ? 0 : Math.max(0, Math.round(this.nota.total * POR_NOTA) + this.bonus - this.desconto); }
  /** Os saltos que valeram, com as manobras de cada um. */
  get saltos(): { moves: { name: Manobra }[]; grade: string; air: number }[] { return this.descida.card.landings; }
  get manobras() { return this.saltos.reduce((n, e) => n + e.moves.length, 0); }
  get diferentes() { return new Set(this.saltos.flatMap(e => e.moves.map(m => m.name))).size; }
  get limpos() { return this.descida.card.clean as number; }
  get maiorVoo() { return this.saltos.reduce((n, e) => Math.max(n, e.air), 0); }
  /** Volta ao ultimo ponto. Quem caiu tres vezes no mesmo trecho passa para o seguinte. */
  voltar(): 'volta' | 'pulou' {
    const g = this.descida.gate.index; this.quedas++; this.seguidas = g === this.onde ? this.seguidas + 1 : 1; this.onde = g; this.sobra = 0;
    if (this.seguidas >= 3 && this.descida.gates[g + 1]) { this.seguidas = 0; this.descida.pular(); return 'pulou'; }
    this.descida.retry(); return 'volta';
  }
  /** Avanca em passos fixos de 1/120 de segundo. Ate a pessoa pedalar, a bicicleta espera. */
  passo(dt: number, c: Comando): Aviso[] {
    const avisos: Aviso[] = []; if (this.acabou) return avisos;
    if (!this.largou) { if (!c.pedal && !this.treino) return avisos; this.largou = true; avisos.push({ type: 'start' }); }
    this.sobra += Math.min(dt, .1);
    while (this.sobra >= DT && !this.acabou) {
      this.sobra -= DT; this.tempo += DT; const b = this.b, u = { ...c };
      // Um toque curto ja leva os pneus ate a descida, como no original.
      if (!this.treino && b.s < 8.5 && !u.front && !u.rear) u.pedal = 1;
      for (const e of this.descida.advance(u) as Aviso[]) {
        if (e.type === 'land' && e.grade !== 'crash' && e.grade !== 'sketchy' && e.air >= .2 && e.moves.some((m: any) => m.name === this.manobra)) { this.daVez++; if (this.daVez <= VEZES && !this.treino) avisos.push({ type: 'davez' }); }
        avisos.push(e);
      }
      this.rapido = Math.max(this.rapido, this.b.speed * 3.6);
      if (this.b.crash && this.b.crashTime > CAIDO) { avisos.push({ type: this.voltar() }); break; }
      this.acabou = this.b.finished;
    }
    return avisos;
  }
}

/** Desce sozinho, para as fotos, os testes e as metas. habil: 1.2 faz todas as manobras; 1 faz a da vez; .5 esta comecando e nao arrisca. */
export function pilotar(p: Partida, habil = 1): Comando {
  const b = p.b, nada: Comando = { steer: 0, pedal: 0, front: 0, rear: 0, pump: false, shift: 0, roll: 0, grab: '' }, u: any = pilot(b, { tricks: habil > 1, target: 14.5 + 3.5 * Math.min(1, habil) });
  if (habil <= 1 && !b.grounded && b.s > 120 && habil >= 1 && p.daVez < VEZES) {
    const t = b.airTime, m = p.manobra; if (t > .095) {
      if (m === 'spin' && t < .845) u.steer = 1; else if (m === 'backflip' && t < .925) u.shift = -1; else if (m === 'frontflip' && t < .925) u.shift = 1;
      else if ((m === 'barspin' || m === 'tailwhip') ? t < .21 : t < .6) if (!['spin', 'backflip', 'frontflip'].includes(m)) u.grab = m;
    }
  }
  if (habil < 1 && b.grounded) u.steer = Math.max(-1, Math.min(1, u.steer + (1 - habil) * 1.5 * Math.sin(b.time * 1.7)));
  return { ...nada, ...u };
}
