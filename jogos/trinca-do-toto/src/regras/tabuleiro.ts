// As regras do tabuleiro, sem nada de tela. Vem de Rufus Crush, de Brandon Hoult (MIT), em Rust: core/src/board.rs.
// O tabuleiro nao anima nada. Cada mudanca sai em um relato, com o numero das pecas e o tempo de cada coisa em milissegundos, e a tela
// (cena/tela.ts) mostra. A ordem e: trocar() ou disparar(), e depois avancar() ate vir 'parado'.
// Diferente do original: cada coluna tem a propria fila de pecas novas. Assim, no desafio do dia, todos recebem as mesmas pecas em cada coluna.
// Mudar uma conta daqui muda a partida de todos.
import { Acaso } from './acaso.ts';

export const COLUNAS = 7, LINHAS = 9, CASAS = COLUNAS * LINHAS;
/** Quantos tipos de peca existem. Um tabuleiro usa de 4 a 6. */
export const TIPOS = 7;
/** Quanto enche o medidor da disparada. */
export const CHEIO = 50;
export const PASSO_INICIO = 90, PASSO = 55;
const BOMBA_INICIO = 110, BOMBA_ANEL = 45, BUSCA_INICIO = 260, BUSCA_PASSO = 65, TUDO_INICIO = 300, TUDO_ANEL = 55, VIRA_INICIO = 200, VIRA_PASSO = 55, SOBRA = 230;
const P_TRINCA = 10, P_ESTOURO = 15, P_LINHA = 40, P_BOMBA = 80, P_DOURADO = 150, P_CAIXA = 30, P_LAMA = 20;
export const P_OSSO = 200, P_BONUS = 100;

/** Linha: corre a fileira. Coluna: corre de cima a baixo. Bomba: o Latidao, que derruba tudo em volta. */
export type Poder = '' | 'linha' | 'coluna' | 'bomba';
/** `dourado` busca todas de um tipo. `osso` precisa chegar embaixo. `caixa` abre com trinca ao lado; `vida` e quantas faltam. */
export type Item = { readonly e: 'peca'; readonly tipo: number; readonly poder: Poder } | { readonly e: 'dourado' } | { readonly e: 'osso' } | { readonly e: 'caixa'; readonly vida: number };
export interface Peca { readonly id: number; readonly item: Item }
export type Causa = 'trinca' | 'troca' | 'linha' | 'coluna' | 'bomba' | 'busca' | 'tudo' | 'solto';

export interface Sumiu { id: number; em: number; item: Item; t: number; causa: Causa; /** Para onde desliza a peca que vira outra. */ para: number; /** Qual estouro a pegou, ou -1. */ estouro: number; pontos: number }
export interface Virou { id: number; em: number; item: Item; t: number }
export interface Estouro { tipo: 'linha' | 'coluna' | 'bomba' | 'busca' | 'tudo'; em: number; t: number; lado: 1 | -1; grande: boolean; peca: number }
export interface Batida { id: number; em: number; t: number; resta: number }
export interface Grupo { tipo: number; tamanho: number; x: number; y: number; pontos: number; criou: Item | null }
export interface Limpeza { /** 1 na jogada; de 2 em diante, reacao em cadeia. */ cadeia: number; sumiram: Sumiu[]; criadas: Virou[]; viraram: Virou[]; estouros: Estouro[]; caixas: Batida[]; lama: Batida[]; grupos: Grupo[]; ganhou: number; dura: number }
export interface Queda { id: number; item: Item; de: number; em: number; nova: boolean }
export interface Mexida { id: number; item: Item; de: number; em: number }
export type Passo = { e: 'limpou'; r: Limpeza } | { e: 'caiu'; r: Queda[] } | { e: 'ossos'; r: { id: number; em: number }[] } | { e: 'misturou'; r: Mexida[] } | { e: 'parado' };
export interface Jogada { a: number; b: number }
export interface Contas { tipos: number[]; lama: number; caixas: number; ossos: number; poderes: number; dourados: number; bombas: number; trocas: number; /** Dois Totos Dourados trocados pela pessoa. */ duplas: number; melhorCadeia: number }

export const casa = (x: number, y: number) => y * COLUNAS + x, colunaDe = (i: number) => i % COLUNAS, linhaDe = (i: number) => Math.floor(i / COLUNAS);
export const vizinhas = (a: number, b: number) => Math.abs(colunaDe(a) - colunaDe(b)) + Math.abs(linhaDe(a) - linhaDe(b)) === 1;
/** A casa ao lado, ou -1 se sair do tabuleiro. */
export function aoLado(i: number, dx: number, dy: number): number { const x = colunaDe(i) + dx, y = linhaDe(i) + dy; return x >= 0 && y >= 0 && x < COLUNAS && y < LINHAS ? casa(x, y) : -1; }
export const comum = (tipo: number, poder: Poder = ''): Item => ({ e: 'peca', tipo, poder });
export const temPoder = (i: Item) => i.e === 'dourado' || i.e === 'peca' && i.poder !== '';
const deLinha = (p: Poder) => p === 'linha' || p === 'coluna';
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

interface Trio { tipo: number; casas: number[]; maior: number; deitado: boolean; empe: boolean; cruz: number }
interface Golpe { t: number; n: number; em: number; causa: Causa; estouro: number }
interface Obra { golpes: Golpe[]; n: number; salva: Uint8Array; vizinha: Uint8Array; r: Limpeza; vezes: number }

export class Tabuleiro {
  existe = new Uint8Array(CASAS); lama = new Uint8Array(CASAS); pecas: (Peca | null)[] = Array<Peca | null>(CASAS).fill(null);
  /** Um sorteio para as peças novas de cada coluna. */
  filas: Acaso[]; acaso: Acaso;
  cadeia = 0; pontos = 0; carga = 0; ossosNaFila = 0; ossosDeUmaVez = 0;
  contas: Contas = { tipos: Array<number>(TIPOS).fill(0), lama: 0, caixas: 0, ossos: 0, poderes: 0, dourados: 0, bombas: 0, trocas: 0, duplas: 0, melhorCadeia: 0 };
  private proxima = 1; private troca: [number, number] | null = null; private deitada = true; private uniao: [number, number] | null = null;
  private gatilhos: { t: number; e: 'linha' | 'coluna' | 'solta'; em: number }[] = []; private semCarga = false;

  /** Desenho: 63 letras. `_` sem casa, `.` peca sorteada, `m` e `M` lama de uma e de duas camadas, `b` e `B` caixa de uma e de duas batidas, `o` osso, 0 a 6 uma peca daquele tipo. */
  constructor(desenho: string, public paleta: readonly number[], semente: number) {
    this.acaso = new Acaso(semente); this.filas = Array.from({ length: COLUNAS }, (_, x) => new Acaso(Math.imul(semente ^ 0x5bd1e995, 2 * x + 3) + x));
    const soltas: number[] = [];
    for (let i = 0; i < CASAS; i++) {
      const l = desenho[i] ?? '_'; if (l === '_') continue;
      this.existe[i] = 1; if (l === 'm') this.lama[i] = 1; else if (l === 'M') this.lama[i] = 2;
      const item: Item | null = l === 'b' ? { e: 'caixa', vida: 1 } : l === 'B' ? { e: 'caixa', vida: 2 } : l === 'o' ? { e: 'osso' } : l >= '0' && l <= '6' ? comum(+l) : null;
      if (item) this.pecas[i] = this.nova(item); else soltas.push(i);
    }
    this.encher(soltas);
  }
  private nova(item: Item): Peca { return { id: this.proxima++, item }; }
  /** Enche as casas soltas sem trinca pronta e com ao menos uma jogada. */
  private encher(soltas: number[]) {
    if (!soltas.length) return; const ids = soltas.map(() => this.proxima++), n = this.paleta.length;
    for (let vez = 0; vez < 200; vez++) {
      for (const i of soltas) this.pecas[i] = null;
      soltas.forEach((i, k) => { const inicio = this.acaso.ate(n); for (let q = 0; q < n; q++) { this.pecas[i] = { id: ids[k]!, item: comum(this.paleta[(inicio + q) % n]!) }; if (!this.passaTrinca(i)) break; } });
      if (!this.trios().length && this.temJogada()) return;
    }
  }
  copia(): Tabuleiro {
    const c = Object.create(Tabuleiro.prototype) as Tabuleiro; Object.assign(c, this);
    c.existe = this.existe; c.lama = this.lama.slice(); c.pecas = this.pecas.slice(); c.acaso = this.acaso.copia(); c.filas = this.filas.map(f => f.copia());
    c.contas = { ...this.contas, tipos: this.contas.tipos.slice() }; c.gatilhos = this.gatilhos.slice(); return c;
  }

  // --- ler
  get lamaQueFalta() { let n = 0; for (const l of this.lama) n += l; return n; }
  contar(e: Item['e']) { let n = 0; for (const p of this.pecas) if (p?.item.e === e) n++; return n; }
  get cheio() { return this.carga >= CHEIO; }
  topoDe(x: number) { for (let y = 0; y < LINHAS; y++) if (this.existe[casa(x, y)]) return y; return -1; }
  fundoDe(x: number) { for (let y = LINHAS - 1; y >= 0; y--) if (this.existe[casa(x, y)]) return y; return -1; }
  private tipoEm(x: number, y: number) { if (x < 0 || y < 0 || x >= COLUNAS || y >= LINHAS) return -1; const it = this.pecas[casa(x, y)]?.item; return it?.e === 'peca' ? it.tipo : -1; }
  private passaTrinca(i: number): boolean {
    const x = colunaDe(i), y = linhaDe(i), k = this.tipoEm(x, y); if (k < 0) return false;
    for (const [dx, dy] of [[1, 0], [0, 1]] as const) { let n = 1; for (let s = 1; this.tipoEm(x + dx * s, y + dy * s) === k; s++) n++; for (let s = 1; this.tipoEm(x - dx * s, y - dy * s) === k; s++) n++; if (n >= 3) return true; }
    return false;
  }
  private maisComum(): number {
    const n = Array<number>(TIPOS).fill(0); for (const p of this.pecas) if (p?.item.e === 'peca') n[p.item.tipo]!++;
    const m = Math.max(...n); return m ? this.acaso.escolher(n.flatMap((q, k) => q === m ? [k] : [])) : -1;
  }

  // --- trincas
  private trios(): Trio[] {
    const pai = Array.from({ length: CASAS }, (_, i) => i), raiz = (i: number): number => { while (pai[i] !== i) i = pai[i] = pai[pai[i]!]!; return i; };
    const h = new Uint8Array(CASAS), v = new Uint8Array(CASAS);
    const varrer = (fora: number, dentro: number, em: (f: number, d: number) => number, marca: Uint8Array) => {
      for (let f = 0; f < fora; f++) for (let d = 0; d < dentro;) {
        const it = this.pecas[em(f, d)]?.item, k = it?.e === 'peca' ? it.tipo : -1; let fim = d + 1; if (k < 0) { d = fim; continue; }
        for (; fim < dentro; fim++) { const o = this.pecas[em(f, fim)]?.item; if (o?.e !== 'peca' || o.tipo !== k) break; }
        if (fim - d >= 3) { const r = raiz(em(f, d)); for (let i = d; i < fim; i++) { const c = em(f, i); marca[c] = fim - d; pai[raiz(c)] = r; } }
        d = fim;
      }
    };
    varrer(LINHAS, COLUNAS, (y, x) => casa(x, y), h); varrer(COLUNAS, LINHAS, (x, y) => casa(x, y), v);
    const grupos = new Map<number, Trio>();
    for (let i = 0; i < CASAS; i++) {
      if (!h[i] && !v[i]) continue; const r = raiz(i); let g = grupos.get(r);
      if (!g) grupos.set(r, g = { tipo: (this.pecas[i]!.item as { tipo: number }).tipo, casas: [], maior: 0, deitado: false, empe: false, cruz: -1 });
      g.casas.push(i); g.maior = Math.max(g.maior, h[i]!, v[i]!); g.deitado ||= h[i]! > 0; g.empe ||= v[i]! > 0; if (h[i] && v[i] && g.cruz < 0) g.cruz = i;
    }
    return [...grupos.values()];
  }

  // --- jogadas
  private static une(a: Item, b: Item) { return a.e === 'dourado' ? b.e === 'dourado' || b.e === 'peca' : b.e === 'dourado' ? a.e === 'peca' : a.e === 'peca' && b.e === 'peca' && a.poder !== '' && b.poder !== ''; }
  private inverter(a: number, b: number) { const p = this.pecas[a]!; this.pecas[a] = this.pecas[b]!; this.pecas[b] = p; }
  podeTrocar(a: number, b: number): boolean {
    if (!vizinhas(a, b)) return false; const pa = this.pecas[a], pb = this.pecas[b]; if (!pa || !pb || pa.item.e === 'caixa' || pb.item.e === 'caixa') return false;
    if (Tabuleiro.une(pa.item, pb.item)) return true;
    this.inverter(a, b); const deu = this.passaTrinca(a) || this.passaTrinca(b); this.inverter(a, b); return deu;
  }
  /** A jogada da pessoa. Falso: nada mudou. */
  trocar(a: number, b: number): boolean {
    if (!this.podeTrocar(a, b)) return false; const une = Tabuleiro.une(this.pecas[a]!.item, this.pecas[b]!.item);
    this.inverter(a, b); this.deitada = linhaDe(a) === linhaDe(b); this.cadeia = 0; if (une) this.uniao = [a, b]; else this.troca = [a, b]; return true;
  }
  jogadas(): Jogada[] { const l: Jogada[] = []; for (let a = 0; a < CASAS; a++) for (const [dx, dy] of [[1, 0], [0, 1]] as const) { const b = aoLado(a, dx, dy); if (b >= 0 && this.podeTrocar(a, b)) l.push({ a, b }); } return l; }
  private temJogada() { for (let a = 0; a < CASAS; a++) for (const [dx, dy] of [[1, 0], [0, 1]] as const) { const b = aoLado(a, dx, dy); if (b >= 0 && this.podeTrocar(a, b)) return true; } return false; }

  // --- a vez
  avancar(): Passo {
    if (this.uniao || this.gatilhos.length) return { e: 'limpou', r: this.limpar([]) };
    if (this.pecas.some((p, i) => !p && this.existe[i])) return { e: 'caiu', r: this.cair() };
    const g = this.trios(); if (g.length) return { e: 'limpou', r: this.limpar(g) };
    const o = this.entregar(); if (o.length) return { e: 'ossos', r: o };
    this.troca = null; if (!this.temJogada()) { const m = this.misturar(); if (m.length) return { e: 'misturou', r: m }; }
    this.cadeia = 0; this.semCarga = false; return { e: 'parado' };
  }
  /** Avanca ate parar, para o robo e os testes. */
  assentar(): Passo[] { const l: Passo[] = []; for (let i = 0; i < 10000; i++) { const p = this.avancar(); if (p.e === 'parado') return l; l.push(p); } throw new Error('o tabuleiro nao parou'); }

  // --- limpar
  private golpe(o: Obra, t: number, em: number, causa: Causa, estouro: number) {
    const g = { t, n: o.n++, em, causa, estouro }, l = o.golpes; let a = 0, b = l.length; while (a < b) { const m = a + b >> 1; if (l[m]!.t > t) a = m + 1; else b = m; } l.splice(a, 0, g);
  }
  private estouro(o: Obra, tipo: Estouro['tipo'], em: number, t: number, peca: number, lado: 1 | -1 = 1, grande = false) { o.r.estouros.push({ tipo, em, t, lado, grande, peca }); return o.r.estouros.length - 1; }
  private limpar(grupos: Trio[]): Limpeza {
    this.cadeia++; this.contas.melhorCadeia = Math.max(this.contas.melhorCadeia, this.cadeia); const antes = this.pontos;
    const o: Obra = { golpes: [], n: 0, salva: new Uint8Array(CASAS), vizinha: new Uint8Array(CASAS), vezes: this.cadeia, r: { cadeia: this.cadeia, sumiram: [], criadas: [], viraram: [], estouros: [], caixas: [], lama: [], grupos: [], ganhou: 0, dura: 0 } };
    if (this.uniao) { const [a, b] = this.uniao; this.uniao = null; this.unir(o, a, b); }
    const g = this.gatilhos; this.gatilhos = []; for (const { t, e, em } of g) if (e === 'linha') this.correrLinha(o, em, t, -1); else if (e === 'coluna') this.correrColuna(o, em, t, -1); else this.golpe(o, t, em, 'solto', -1);
    for (const x of grupos) this.limparTrio(o, x);
    for (let x = o.golpes.pop(); x; x = o.golpes.pop()) this.acertar(o, x);
    this.troca = null; const { r } = o; let fim = 0; for (const l of [r.sumiram, r.criadas, r.caixas, r.lama, r.viraram]) for (const x of l) fim = Math.max(fim, x.t);
    r.dura = fim + SOBRA; r.ganhou = this.pontos - antes; if (!this.semCarga) this.carga = Math.min(CHEIO, this.carga + r.sumiram.length + (this.cadeia >= 2 ? 3 : 0));
    return r;
  }
  private limparTrio(o: Obra, g: Trio) {
    const t = this.troca, mexida = t ? [t[1], t[0]].find(p => g.casas.includes(p)) ?? -1 : -1; let cria: Item | null = null;
    if (g.maior >= 5) cria = { e: 'dourado' }; else if (g.deitado && g.empe) cria = comum(g.tipo, 'bomba');
    else if (g.maior === 4) cria = comum(g.tipo, (mexida >= 0 ? this.deitada : this.acaso.chance(.5)) ? 'linha' : 'coluna');
    const onde = !cria ? -1 : mexida >= 0 ? mexida : g.cruz >= 0 ? g.cruz : g.casas[g.casas.length >> 1]!, antes = this.pontos, soltam: [Item, number][] = [];
    for (const em of g.casas) {
      const p = this.tirar(o, em, 0, 'trinca', -1, onde); if (p && temPoder(p.item)) soltam.push([p.item, em]);
      for (const [dx, dy] of LADOS) { const v = aoLado(em, dx, dy); if (v >= 0 && !o.vizinha[v] && this.pecas[v]?.item.e === 'caixa') { o.vizinha[v] = 1; this.baterNaCaixa(o, v, 60); } }
    }
    if (cria) {
      const p = this.nova(cria); this.pecas[onde] = p; o.salva[onde] = 1; o.r.criadas.push({ id: p.id, em: onde, item: cria, t: 0 }); this.contas.poderes++; if (cria.e === 'dourado') this.contas.dourados++; else if ((cria as { poder: Poder }).poder === 'bomba') this.contas.bombas++;
      this.pontos += o.vezes * (cria.e === 'dourado' ? P_DOURADO : (cria as { poder: Poder }).poder === 'bomba' ? P_BOMBA : P_LINHA);
    }
    for (const [item, em] of soltam) this.soltar(o, item, em, 0);
    const n = g.casas.length; o.r.grupos.push({ tipo: g.tipo, tamanho: n, x: g.casas.reduce((s, i) => s + colunaDe(i), 0) / n, y: g.casas.reduce((s, i) => s + linhaDe(i), 0) / n, pontos: this.pontos - antes, criou: cria });
  }
  private tirar(o: Obra, em: number, t: number, causa: Causa, estouro: number, para = -1): Peca | null {
    const p = this.pecas[em]; if (!p || p.item.e !== 'peca' && p.item.e !== 'dourado') return null;
    this.pecas[em] = null; const pontos = (p.item.e === 'dourado' ? 50 : causa === 'trinca' ? P_TRINCA : P_ESTOURO) * o.vezes; this.pontos += pontos; if (p.item.e === 'peca') this.contas.tipos[p.item.tipo]!++;
    o.r.sumiram.push({ id: p.id, em, item: p.item, t, causa, para, estouro, pontos }); this.limparLama(o, em, t); return p;
  }
  private limparLama(o: Obra, em: number, t: number) { if (this.lama[em]) { const resta = --this.lama[em]!; o.r.lama.push({ id: 0, em, t, resta }); this.contas.lama++; this.pontos += P_LAMA * o.vezes; } }
  private baterNaCaixa(o: Obra, em: number, t: number) {
    const p = this.pecas[em]; if (p?.item.e !== 'caixa') return; const resta = p.item.vida - 1;
    if (resta <= 0) { this.pecas[em] = null; this.contas.caixas++; this.pontos += P_CAIXA * o.vezes; } else this.pecas[em] = { id: p.id, item: { e: 'caixa', vida: resta } };
    o.r.caixas.push({ id: p.id, em, t, resta });
  }
  private acertar(o: Obra, { t, em, causa, estouro }: Golpe) {
    if (!this.existe[em] || o.salva[em]) return; const p = this.pecas[em];
    if (!p) this.limparLama(o, em, t); else if (p.item.e === 'caixa') this.baterNaCaixa(o, em, t); else if (p.item.e !== 'osso') { this.tirar(o, em, t, causa, estouro); this.soltar(o, p.item, em, t); }
  }
  private soltar(o: Obra, item: Item, em: number, t: number) {
    if (item.e === 'dourado') { const k = this.maisComum(); if (k >= 0) this.buscar(o, em, t, k); return; }
    if (item.e !== 'peca') return; if (item.poder === 'linha') this.correrLinha(o, em, t, item.tipo); else if (item.poder === 'coluna') this.correrColuna(o, em, t, item.tipo); else if (item.poder === 'bomba') this.latir(o, em, t, item.tipo, false);
  }
  private correrLinha(o: Obra, em: number, t: number, peca: number) { const lado = this.acaso.chance(.5) ? 1 : -1, f = this.estouro(o, 'linha', em, t, peca, lado); for (let x = 0; x < COLUNAS; x++) { const c = casa(x, linhaDe(em)); if (this.existe[c]) this.golpe(o, t + PASSO_INICIO + PASSO * (lado > 0 ? x : COLUNAS - 1 - x), c, 'linha', f); } }
  private correrColuna(o: Obra, em: number, t: number, peca: number) { const lado = this.acaso.chance(.5) ? 1 : -1, f = this.estouro(o, 'coluna', em, t, peca, lado); for (let y = 0; y < LINHAS; y++) { const c = casa(colunaDe(em), y); if (this.existe[c]) this.golpe(o, t + PASSO_INICIO + PASSO * (lado > 0 ? y : LINHAS - 1 - y), c, 'coluna', f); } }
  private latir(o: Obra, em: number, t: number, peca: number, grande: boolean) {
    const f = this.estouro(o, 'bomba', em, t, peca, 1, grande), r = grande ? 3 : 2;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const ax = Math.abs(dx), ay = Math.abs(dy); if (!(grande ? ax <= 2 && ay <= 2 || ax + ay <= 3 : ax + ay <= 2)) continue;
      const c = aoLado(em, dx, dy); if (c >= 0 && this.existe[c]) this.golpe(o, t + BOMBA_INICIO + BOMBA_ANEL * Math.max(ax, ay), c, 'bomba', f);
    }
  }
  private doTipo(tipo: number, de: number): number[] { const d = (i: number) => (colunaDe(i) - colunaDe(de)) ** 2 + (linhaDe(i) - linhaDe(de)) ** 2; return this.pecas.flatMap((p, i) => p?.item.e === 'peca' && p.item.tipo === tipo ? [i] : []).sort((a, b) => d(a) - d(b) || a - b); }
  private buscar(o: Obra, em: number, t: number, tipo: number) { const f = this.estouro(o, 'busca', em, t, tipo); this.doTipo(tipo, em).forEach((c, n) => this.golpe(o, t + BUSCA_INICIO + BUSCA_PASSO * n, c, 'busca', f)); }
  /** O Toto Dourado em cima de um poder: todas daquele tipo ganham o poder e estouram. */
  private virarTodas(o: Obra, em: number, tipo: number, poder: Poder) {
    const f = this.estouro(o, 'busca', em, 0, tipo), l = this.doTipo(tipo, em);
    l.forEach((c, k) => { const p = this.pecas[c]!; if ((p.item as { poder: Poder }).poder) return; const item = comum(tipo, deLinha(poder) ? this.acaso.chance(.5) ? 'linha' : 'coluna' : poder); this.pecas[c] = { id: p.id, item }; o.r.viraram.push({ id: p.id, em: c, item, t: VIRA_INICIO + VIRA_PASSO * k }); });
    l.forEach((c, k) => this.golpe(o, VIRA_INICIO + VIRA_PASSO * l.length + 320 + 110 * k, c, 'busca', f));
  }
  private unir(o: Obra, a: number, b: number) {
    const ia = this.pecas[a]!.item, ib = this.pecas[b]!.item; this.contas.trocas++;
    if (ia.e === 'dourado' && ib.e === 'dourado') { this.contas.duplas++;
      this.tirar(o, a, 0, 'troca', -1, b); this.tirar(o, b, 0, 'troca', -1); const f = this.estouro(o, 'tudo', b, 0, -1);
      for (let i = 0; i < CASAS; i++) if (this.existe[i]) this.golpe(o, TUDO_INICIO + TUDO_ANEL * Math.max(Math.abs(colunaDe(i) - colunaDe(b)), Math.abs(linhaDe(i) - linhaDe(b))), i, 'tudo', f);
    } else if (ia.e === 'dourado' || ib.e === 'dourado') {
      const d = ia.e === 'dourado' ? a : b, outra = (ia.e === 'dourado' ? ib : ia) as { tipo: number; poder: Poder }; this.tirar(o, d, 0, 'troca', -1);
      if (outra.poder) this.virarTodas(o, d, outra.tipo, outra.poder); else { this.contas.trocas--; this.buscar(o, d, 0, outra.tipo); }
    } else if (ia.e === 'peca' && ib.e === 'peca') {
      this.tirar(o, a, 0, 'troca', -1, b); this.tirar(o, b, 0, 'troca', -1);
      if (deLinha(ia.poder) && deLinha(ib.poder)) { this.correrLinha(o, b, 0, ia.tipo); this.correrColuna(o, b, 0, ib.tipo); }
      else if (!deLinha(ia.poder) && !deLinha(ib.poder)) this.latir(o, b, 0, ib.tipo, true);
      else [0, -1, 1].forEach((d, k) => { const l = aoLado(b, 0, d), c = aoLado(b, d, 0); if (l >= 0) this.correrLinha(o, l, k * 120, ia.tipo); if (c >= 0) this.correrColuna(o, c, k * 120 + 60, ib.tipo); });
    }
  }

  // --- cair
  private cair(): Queda[] {
    const l: Queda[] = []; let veioOsso = false;
    for (let x = 0; x < COLUNAS; x++) {
      const ys: number[] = []; for (let y = 0; y < LINHAS; y++) if (this.existe[casa(x, y)]) ys.push(y); let grava = ys.length;
      for (let r = ys.length - 1; r >= 0; r--) { const de = casa(x, ys[r]!), p = this.pecas[de]; if (!p) continue; grava--; const em = casa(x, ys[grava]!); if (em !== de) { this.pecas[de] = null; this.pecas[em] = p; l.push({ id: p.id, item: p.item, de: ys[r]!, em, nova: false }); } }
      for (let r = grava - 1, fila = 1; r >= 0; r--, fila++) {
        const s = this.filas[x]!; let item: Item = comum(this.paleta[s.ate(this.paleta.length)]!);
        if (r === 0 && !veioOsso && this.ossosNaFila > 0 && this.contar('osso') < this.ossosDeUmaVez && this.acaso.chance(.4)) { veioOsso = true; this.ossosNaFila--; item = { e: 'osso' }; }
        const p = this.nova(item), em = casa(x, ys[r]!); this.pecas[em] = p; l.push({ id: p.id, item, de: ys[0]! - fila, em, nova: true });
      }
    }
    return l;
  }
  private entregar() { const l: { id: number; em: number }[] = []; for (let x = 0; x < COLUNAS; x++) { const y = this.fundoDe(x); if (y < 0) continue; const em = casa(x, y), p = this.pecas[em]; if (p?.item.e === 'osso') { this.pecas[em] = null; this.contas.ossos++; this.pontos += P_OSSO; l.push({ id: p.id, em }); } } return l; }

  // --- misturar, quando nao ha mais jogada
  private misturar(): Mexida[] {
    const casas = this.pecas.flatMap((p, i) => p && (p.item.e === 'peca' || p.item.e === 'dourado') ? [i] : []); if (casas.length < 3) return [];
    const antes = casas.map(i => this.pecas[i]!), l = antes.slice(), por = () => casas.forEach((i, k) => { this.pecas[i] = l[k]!; }), serve = () => !this.trios().length && this.temJogada(); let deu = false;
    for (let n = 0; n < 300 && !deu; n++) { this.acaso.embaralhar(l); por(); deu = serve(); }
    // O que ha nao da um tabuleiro jogavel: as pecas comuns mudam de tipo.
    for (let n = 0; n < 500 && !deu; n++) { l.forEach((p, k) => { if (!temPoder(p.item)) l[k] = { id: p.id, item: comum(this.acaso.escolher(this.paleta)) }; }); por(); deu = serve(); }
    return casas.map((em, k) => ({ id: l[k]!.id, item: l[k]!.item, de: casas[antes.findIndex(p => p.id === l[k]!.id)]!, em }));
  }

  // --- disparada e fim da fase
  /** Gasta o medidor cheio: tres corridas, duas fileiras e uma coluna. Nao gasta jogada. */
  disparar(): boolean {
    if (!this.cheio) return false; this.carga = 0; this.cadeia = 0; this.semCarga = true; const ys: number[] = [], xs: number[] = [];
    for (let y = 0; y < LINHAS; y++) for (let x = 0; x < COLUNAS; x++) if (this.existe[casa(x, y)]) { ys.push(y); break; } for (let x = 0; x < COLUNAS; x++) if (this.topoDe(x) >= 0) xs.push(x);
    this.acaso.embaralhar(ys); this.acaso.embaralhar(xs); this.gatilhos.push({ t: 0, e: 'linha', em: casa(0, ys[0]!) }, { t: 400, e: 'coluna', em: casa(xs[0]!, 0) }); if (ys.length > 1) this.gatilhos.push({ t: 860, e: 'linha', em: casa(0, ys[1]!) }); return true;
  }
  /** Uma jogada que sobrou vira um poder. */
  plantar(): Virou | null {
    const l = this.pecas.flatMap((p, i) => p?.item.e === 'peca' && !p.item.poder ? [i] : []); if (!l.length) return null;
    const em = this.acaso.escolher(l), p = this.pecas[em]!, q = this.acaso.ate(5), item = comum((p.item as { tipo: number }).tipo, q === 0 ? 'bomba' : q < 3 ? 'linha' : 'coluna'); this.pecas[em] = { id: p.id, item }; this.pontos += P_BONUS; return { id: p.id, em, item, t: 0 };
  }
  /** Solta todos os poderes do tabuleiro, um depois do outro. Falso se nao havia nenhum. */
  soltarTudo(): boolean {
    const l = this.pecas.flatMap((p, i) => p && temPoder(p.item) ? [i] : []); if (!l.length) return false;
    this.acaso.embaralhar(l); this.cadeia = 0; this.semCarga = true; l.forEach((em, k) => this.gatilhos.push({ t: k * 140, e: 'solta', em })); return true;
  }
}
