// As regras de Rei Cansado: os desafios do dia e a partida contra o computador ou um amigo, em que vence quem levar xeque-mate.
// Sem tela, som nem teclado. O mesmo dia dá os mesmos desafios, na mesma ordem.
import banco from './desafios.json' with { type: 'json' };
import { chaves, obrigado, vencedor, type Nivel } from './regras/avesso.ts';
import { casaDe, chave, emXeque, fazer, INICIAL, legais, ler, texto, type Cor, type Jogada, type Posicao } from './regras/xadrez.ts';

export type Modo = 'desafios' | 'partida';
export type Rival = Nivel | 'amigo';
/** Quanto duram os desafios, e com quantos erros acabam. */
export const DURACAO = 180, VIDAS = 3;
/** Pontos por desafio resolvido: em uma jogada e em duas. */
export const DESAFIO: Record<number, number> = { 1: 100, 2: 300 };
export const SEGUIDA = 20;
export const VITORIA: Record<Nivel, number> = { 1: 500, 2: 1000, 3: 2000 };

export interface Desafio { n: number; fen: string; sol: string; segue?: Record<string, string> }

export function sorteio(semente: number) {
  let a = semente >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Os desafios na ordem do dia: cinco de uma jogada, depois um de duas a cada três. */
export function desafiosDe(semente: number): Desafio[] {
  const r = sorteio(semente), baralho = (n: number) => {
    const l = (banco.desafios as Desafio[]).filter(d => d.n === n);
    for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j]!, l[i]!]; }
    return l;
  };
  const um = baralho(1), dois = baralho(2), fila = um.splice(0, 5);
  while (um.length || dois.length) fila.push(...um.splice(0, 2), ...dois.splice(0, 1));
  return fila;
}

export type Lance = { tipo: 'nada' } | { tipo: 'jogou'; jogada: Jogada; fim: null | 'resolvido' | 'errou' | 'partida' };

export class Partida {
  modo: Modo;
  rival: Rival;
  semente: number;
  posicao!: Posicao;
  pontos = 0;
  resta = DURACAO;
  /** Feitos, para as conquistas, estrelas e missões. */
  resolvidos = 0; erros = 0; sequencia = 0; melhorSequencia = 0; vitorias = 0; xeques = 0; entregues = 0; duplas = 0;
  indice = 0; passo = 0;
  jogadas = 0;
  encerrada = false;
  /** 'w' ou 'b' venceu (levou mate), 'empate', ou nada ainda. */
  resultado: Cor | 'empate' | null = null;
  private fila: Desafio[] = [];
  private antes: Posicao[] = [];
  private vistas = new Map<string, number>();
  constructor(modo: Modo, semente: number, rival: Rival = 1) {
    this.modo = modo; this.semente = semente; this.rival = rival;
    if (modo === 'desafios') { this.fila = desafiosDe(semente); this.abrir(); } else { this.posicao = ler(INICIAL); this.ver(1); }
  }
  get desafio() { return this.modo === 'desafios' ? this.fila[this.indice % this.fila.length]! : null; }
  get lado(): Cor { return this.modo === 'partida' && this.rival === 'amigo' ? this.posicao.vez : 'w'; }
  get acabou() { return this.encerrada; }
  get daPessoa() { return !this.encerrada && this.posicao.vez === this.lado; }
  /** As posições que já apareceram duas vezes: repetir de novo empata. */
  get repetidas() { return [...this.vistas].filter(([, n]) => n >= 2).map(([k]) => k); }
  legaisDe(casa: number) { return legais(this.posicao).filter(j => j.de === casa); }
  private abrir() { this.posicao = ler(this.desafio!.fen); this.passo = 0; }
  private ver(n: number) { const k = chave(this.posicao), v = (this.vistas.get(k) ?? 0) + n; this.vistas.set(k, v); return v; }
  tempo(dt: number) { if (this.modo !== 'desafios' || this.encerrada) return; this.resta = Math.max(0, this.resta - dt); if (!this.resta) this.encerrada = true; }
  proximo() { if (this.encerrada) return; this.indice++; this.abrir(); }
  /** A jogada certa do desafio agora, para a dica e para os testes. */
  certa(): Jogada | null {
    if (this.modo !== 'desafios' || !this.daPessoa) return null;
    return chaves(this.posicao, 1)[0] ?? legais(this.posicao).find(j => texto(j) === this.desafio!.sol) ?? null;
  }
  /** Nos desafios de duas jogadas: a jogada deixa toda resposta com um mate obrigado depois? */
  private prepara(depois: Posicao) { const r = legais(depois); return r.length > 0 && r.every(x => chaves(fazer(depois, x), 1).length > 0); }

  /** Uma jogada da pessoa. */
  jogar(j: Jogada): Lance {
    if (!this.daPessoa || !legais(this.posicao).some(x => texto(x) === texto(j))) return { tipo: 'nada' };
    const depois = fazer(this.posicao, j);
    if (this.modo === 'partida') return this.aplicar(j, depois);
    const faltam = this.desafio!.n - this.passo, certa = faltam === 1 ? obrigado(depois) : this.prepara(depois);
    this.posicao = depois; this.passo++;
    if (!certa) { this.erros++; this.sequencia = 0; if (this.erros >= VIDAS) this.encerrada = true; return { tipo: 'jogou', jogada: j, fim: 'errou' }; }
    return { tipo: 'jogou', jogada: j, fim: null };
  }
  /** A jogada do outro lado: nos desafios ela sai daqui; na partida, do computador ou do amigo. */
  responder(j?: Jogada): Lance {
    if (this.encerrada || (this.modo === 'partida' && !j)) return { tipo: 'nada' };
    const l = legais(this.posicao), jogada = j ?? l[(this.semente + this.indice) % l.length];
    if (!jogada) return { tipo: 'nada' };
    if (this.modo === 'partida') return this.aplicar(jogada, fazer(this.posicao, jogada));
    this.posicao = fazer(this.posicao, jogada);
    // Levou o mate: o desafio está resolvido.
    if (emXeque(this.posicao) && !legais(this.posicao).length) {
      const n = this.desafio!.n;
      this.resolvidos++; if (n === 2) this.duplas++; this.entregues++; this.sequencia++; this.melhorSequencia = Math.max(this.melhorSequencia, this.sequencia);
      this.pontos += DESAFIO[n]! + SEGUIDA * Math.min(5, this.sequencia - 1);
      return { tipo: 'jogou', jogada, fim: 'resolvido' };
    }
    return { tipo: 'jogou', jogada, fim: null };
  }
  private aplicar(j: Jogada, depois: Posicao): Lance {
    const quem = this.posicao.vez;
    this.antes.push(this.posicao); this.posicao = depois; this.jogadas++;
    if (this.rival !== 'amigo' && quem === 'w') { if (emXeque(depois)) this.xeques++; }
    const repetiu = this.ver(1) >= 3;
    this.resultado = vencedor(depois) ?? (repetiu ? 'empate' : null);
    if (!this.resultado) return { tipo: 'jogou', jogada: j, fim: null };
    this.encerrada = true;
    if (this.rival !== 'amigo' && this.resultado === 'w') { this.vitorias++; this.entregues++; this.pontos += VITORIA[this.rival]; }
    return { tipo: 'jogou', jogada: j, fim: 'partida' };
  }
  /** Volta a última jogada da pessoa (e a resposta do computador). Só na partida. */
  desfazer(): boolean {
    if (this.modo !== 'partida' || this.encerrada) return false;
    const n = this.rival === 'amigo' ? 1 : 2;
    if (this.antes.length < n) return false;
    for (let i = 0; i < n; i++) { this.ver(-1); this.posicao = this.antes.pop()!; this.jogadas--; }
    return true;
  }
}
export { casaDe };
