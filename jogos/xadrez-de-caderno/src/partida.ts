// As regras da Jogarena em volta das regras do original (regras/): os problemas do dia e a partida contra o computador ou um amigo.
// Sem tela, som nem teclado. O mesmo dia dá os mesmos problemas, na mesma ordem.
import banco from './problemas.json' with { type: 'json' };
import type { Move, Side, Square } from './regras/board.ts';
import type { MoveRecord, VariantGame } from './regras/game.ts';
import { ChessGame } from './regras/chess/game.ts';
import { XiangqiGame } from './regras/xiangqi/game.ts';
import type { EngineLevel } from './regras/engine/levels.ts';
import type { Variant } from './regras/variant.ts';

export type Modo = 'problemas' | Variant;
export type Rival = EngineLevel | 'amigo';
/** Quanto duram os problemas, e com quantos erros acabam. */
export const DURACAO = 180, VIDAS = 3;
/** Pontos por problema resolvido, pela dificuldade: mate em um, ganhar peça e mate em dois. */
export const PROBLEMA: Record<number, number> = { 1: 100, 2: 200, 3: 300 };
export const SEGUIDA = 20;
export const VITORIA: Record<EngineLevel, number> = { novice: 300, normal: 600, expert: 1000, master: 1600 };
const PECA: Record<string, number> = { P: 10, N: 30, B: 30, R: 50, Q: 90, A: 20, C: 45, K: 0 };

export function sorteio(semente: number) {
  let a = semente >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** "e2e4" ou "a7a8q" para a jogada das regras. */
export function jogadaDe(texto: string): Move {
  const casa = (i: number): Square => [texto.charCodeAt(i) - 97, Number(texto[i + 1]) - 1];
  const m: Move = { from: casa(0), to: casa(2) };
  if (texto[4]) m.promotion = texto[4].toUpperCase() as Move['promotion'];
  return m;
}
const mesma = (a: Move, b: Move) => a.from![0] === b.from![0] && a.from![1] === b.from![1] && a.to[0] === b.to[0] && a.to[1] === b.to[1] && a.promotion === b.promotion;

export interface Problema { id: string; level: number; fen: string; moves: string }

/** Os problemas na ordem do dia: começa nos fáceis e alterna, ficando mais difícil. */
export function problemasDe(semente: number): Problema[] {
  const r = sorteio(semente), baralho = (nivel: number) => {
    const l = (banco.puzzles as Problema[]).filter(p => p.level === nivel);
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j]!, l[i]!]; }
    return l;
  };
  const [a, b, c] = [baralho(1), baralho(2), baralho(3)];
  // 4 fáceis, depois de 2 em 2: um mediano e um difícil.
  const fila = a.splice(0, 4);
  while (a.length || b.length || c.length) for (const l of [b, a, c]) { const p = l.shift(); if (p) fila.push(p); }
  return fila;
}

export type Lance =
  | { tipo: 'nada' }
  | { tipo: 'jogou'; jogada: MoveRecord; fim: null | 'resolvido' | 'errou' | 'partida' };

export class Partida {
  modo: Modo;
  rival: Rival;
  semente: number;
  jogo!: VariantGame;
  pontos = 0;
  resta = DURACAO;
  /** Feitos, para as conquistas, estrelas e missões. */
  resolvidos = 0; erros = 0; sequencia = 0; melhorSequencia = 0; capturas = 0; vitorias = 0; xeques = 0;
  indice = 0; passo = 0;
  private fila: Problema[] = [];
  encerrada = false;
  constructor(modo: Modo, semente: number, rival: Rival = 'novice') {
    this.modo = modo; this.semente = semente; this.rival = rival;
    if (modo === 'problemas') { this.fila = problemasDe(semente); this.abrir(); }
    else this.jogo = modo === 'xiangqi' ? new XiangqiGame() : new ChessGame();
  }
  get problema() { return this.modo === 'problemas' ? this.fila[this.indice % this.fila.length]! : null; }
  get solucao(): Move[] { return this.problema!.moves.split(' ').map(jogadaDe); }
  /** O lado da pessoa: nos problemas, quem joga primeiro na posição; na partida, as brancas (ou vermelhas). */
  get lado(): Side { if (this.modo === 'problemas') return this.problema!.fen.split(' ')[1] === 'b' ? 'b' : 'r'; return this.rival === 'amigo' ? this.jogo.turn : 'r'; }
  get acabou() { return this.encerrada; }
  /** A vez é de quem está no aparelho. */
  get daPessoa() { return !this.encerrada && !this.jogo.over && (this.rival === 'amigo' && this.modo !== 'problemas' ? true : this.jogo.turn === this.lado); }
  private abrir() { this.jogo = new ChessGame(this.problema!.fen); this.passo = 0; }
  /** Os problemas correm contra o relógio. */
  tempo(dt: number) { if (this.modo !== 'problemas' || this.encerrada) return; this.resta = Math.max(0, this.resta - dt); if (!this.resta) this.encerrada = true; }
  proximo() { if (this.encerrada) return; this.indice++; this.abrir(); }

  /** Uma jogada da pessoa. */
  jogar(m: Move): Lance {
    if (this.encerrada || !this.daPessoa) return { tipo: 'nada' };
    const lado = this.jogo.turn;
    if (this.modo !== 'problemas') return this.aplicar(m, lado);
    const certa = this.solucao[this.passo]!, teste = new ChessGame((this.jogo as ChessGame).fen), r = teste.play(m, lado);
    if (!r.ok) return { tipo: 'nada' };
    // Qualquer mate na hora vale, mesmo que não seja o do gabarito.
    const mate = teste.reason === 'checkmate';
    this.jogo.play(m, lado); const jogada = r.record;
    if (!mesma(m, certa) && !mate) { this.erros++; this.sequencia = 0; if (this.erros >= VIDAS) this.encerrada = true; return { tipo: 'jogou', jogada, fim: 'errou' }; }
    this.passo++;
    if (!mate && this.passo < this.solucao.length) return { tipo: 'jogou', jogada, fim: null };
    this.resolvidos++; this.sequencia++; this.melhorSequencia = Math.max(this.melhorSequencia, this.sequencia);
    this.pontos += PROBLEMA[this.problema!.level]! + SEGUIDA * Math.min(5, this.sequencia - 1);
    if (jogada.check) this.xeques++;
    return { tipo: 'jogou', jogada, fim: 'resolvido' };
  }
  /** A resposta do outro lado: a do gabarito nos problemas, ou a escolhida pelo computador. */
  responder(m?: Move): Lance {
    if (this.encerrada || this.jogo.over) return { tipo: 'nada' };
    const jogada = m ?? (this.modo === 'problemas' ? this.solucao[this.passo] : undefined);
    if (!jogada) return { tipo: 'nada' };
    if (this.modo === 'problemas') this.passo++;
    return this.aplicar(jogada, this.jogo.turn);
  }
  private aplicar(m: Move, lado: Side): Lance {
    const r = this.jogo.play(m, lado);
    if (!r.ok) return { tipo: 'nada' };
    if (this.modo === 'problemas') return { tipo: 'jogou', jogada: r.record, fim: null };
    const minha = this.rival !== 'amigo' && lado === 'r';
    if (minha) {
      if (r.record.captured) { this.capturas++; this.pontos += PECA[r.record.captured] ?? 0; }
      if (r.record.check) this.xeques++;
    }
    if (this.jogo.over) {
      this.encerrada = true;
      if (this.rival !== 'amigo' && this.jogo.result === 'r') { this.vitorias++; this.pontos += VITORIA[this.rival]; }
      return { tipo: 'jogou', jogada: r.record, fim: 'partida' };
    }
    return { tipo: 'jogou', jogada: r.record, fim: null };
  }
  /** Volta a última jogada da pessoa (e a resposta do computador). Só na partida. */
  desfazer(): boolean {
    if (this.modo === 'problemas' || this.encerrada) return false;
    const n = this.jogo.moves.length - (this.rival === 'amigo' ? 1 : 2);
    if (n < 0) return false;
    const lances = this.jogo.moves.slice(0, n);
    this.jogo = this.modo === 'xiangqi' ? XiangqiGame.fromMoves(lances) : ChessGame.fromMoves(lances);
    return true;
  }
}
