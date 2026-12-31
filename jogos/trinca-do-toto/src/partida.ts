// Uma partida: as jogadas, os objetivos e o fim. Sao duas formas de jogar:
//   fase   a do original: cumprir os objetivos antes de acabarem as jogadas. O que sobra vira poder.
//   rapida a do desafio do dia e do convite: 20 jogadas para fazer o maximo de pontos. Cumprir a tarefa do tabuleiro da mais 1.000.
import { P_OSSO, Tabuleiro, type Virou } from './regras/tabuleiro.ts';
import { faseDe, type Fase } from './regras/fases.ts';
import { DO_DIA } from './regras/do-dia.ts';

export const JOGADAS = 20, TAREFA = 1000;
/** Na fase: ate dez jogadas que sobram viram poder, e cada uma das outras vale 150. */
const PLANTADAS = 10, P_SOBRA = 150;
/** O olhar pidao: quase la, o Toto consegue mais tres jogadas. Uma vez por fase. */
export const PIDAO = 3; const PERTO = .85;
export interface Alvo { e: 'pontos' | 'peca' | 'lama' | 'ossos' | 'caixas'; tipo: number; tem: number; precisa: number }
export type Dificuldade = 0 | 1 | 2;

export class Partida {
  readonly fase: Fase; readonly tab: Tabuleiro; restam: number; readonly total: number; pediu = false; disparadas = 0;
  private lamaToda: number; private caixasTodas: number; private ossosTodos: number; private plantadas = 0; private pagou = false;
  /** Na rapida, `numero` e a fase de onde vem o tabuleiro. */
  constructor(readonly numero: number, semente: number, readonly rapida: boolean, readonly dificuldade: Dificuldade = 1) {
    const f = this.fase = faseDe(numero), t = this.tab = new Tabuleiro(f.desenho, f.paleta, semente); this.ossosTodos = f.objetivos.reduce((s, o) => s + (o.e === 'ossos' ? o.n : 0), 0);
    const nele = t.contar('osso'); t.ossosNaFila = Math.max(0, this.ossosTodos - nele); t.ossosDeUmaVez = Math.max(2, nele);
    this.lamaToda = t.lamaQueFalta; this.caixasTodas = t.contar('caixa'); this.restam = this.total = rapida ? JOGADAS : f.jogadas[dificuldade];
  }
  /** A partida rapida daquele dia. Sem dia, um tabuleiro qualquer dos mesmos. */
  static rapida(dia: number, semente = dia): Partida { return new Partida(DO_DIA[dia % DO_DIA.length]!, semente, true); }
  copia(): Partida { const c = Object.create(Partida.prototype) as Partida; Object.assign(c, this, { tab: this.tab.copia() }); return c; }

  get pontos() { return this.tab.pontos; }
  alvos(): Alvo[] {
    const c = this.tab.contas;
    return this.fase.objetivos.flatMap((o): Alvo[] => {
      if (o.e === 'pontos') return this.rapida ? [] : [{ e: o.e, tipo: -1, tem: this.pontos, precisa: o.n }];
      if (o.e === 'peca') return this.rapida ? [] : [{ e: o.e, tipo: o.tipo, tem: c.tipos[o.tipo]!, precisa: o.n }];
      return [o.e === 'lama' ? { e: o.e, tipo: -1, tem: c.lama, precisa: this.lamaToda } : o.e === 'caixas' ? { e: o.e, tipo: -1, tem: c.caixas, precisa: this.caixasTodas } : { e: o.e, tipo: -1, tem: c.ossos, precisa: o.n }];
    });
  }
  get cumpriu() { const a = this.alvos(); return a.length > 0 && a.every(o => o.tem >= o.precisa); }
  /** Acabou a parte da pessoa: na fase, tudo cumprido; nas duas, sem jogadas. */
  get venceu() { return !this.rapida && this.cumpriu; }
  get semJogadas() { return this.restam === 0 && !this.venceu; }
  trocar(a: number, b: number): boolean { if (!this.restam || !this.tab.trocar(a, b)) return false; this.restam--; return true; }
  disparar(): boolean { if (!this.tab.disparar()) return false; this.disparadas++; return true; }
  /** Na rapida, cumprir a tarefa paga uma vez. Devolve os pontos. */
  pagarTarefa(): number { if (!this.rapida || this.pagou || !this.cumpriu) return 0; this.pagou = true; this.tab.pontos += TAREFA; return TAREFA; }
  get tarefaFeita() { return this.pagou; }
  get podePedir() { return !this.rapida && !this.pediu && this.semJogadas && !this.tab.cheio && this.alvos().every(o => o.e === 'pontos' || o.e === 'peca' ? o.tem >= PERTO * o.precisa : o.precisa - o.tem <= (o.e === 'lama' ? 3 : o.e === 'caixas' ? 2 : 1)); }
  pedir(): boolean { if (!this.podePedir) return false; this.pediu = true; this.restam += PIDAO; return true; }
  get patinhas(): 1 | 2 | 3 { const [d, t] = this.fase.patas; return this.pontos >= t ? 3 : this.pontos >= d ? 2 : 1; }
  plantar(): Virou | null { if (!this.restam || this.plantadas >= PLANTADAS) return null; const v = this.tab.plantar(); if (v) { this.restam--; this.plantadas++; } return v; }
  pagarSobra(): number { const n = this.rapida ? 0 : this.restam * P_SOBRA; this.tab.pontos += n; this.restam = 0; return n; }
}
export { P_OSSO };
