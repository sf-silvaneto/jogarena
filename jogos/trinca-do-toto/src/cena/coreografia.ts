// A coreografia: as regras resolvem uma jogada inteira de uma vez e contam o que houve; aqui cada relato vira animacao no tempo certo, e so entao vem o proximo.
// Nada daqui decide o que acontece no tabuleiro. Tempos e numeros sao os de Rufus Crush, de Brandon Hoult (MIT): game/src/play.rs.
import type { Partida } from '../partida.ts';
import { Acaso } from '../regras/acaso.ts';
import { lugarDo, capituloDe } from '../regras/fases.ts';
import { escolher } from '../regras/robo.ts';
import { CASAS, casa, COLUNAS, colunaDe, LINHAS, linhaDe, PASSO, PASSO_INICIO, TIPOS, type Estouro, type Item, type Jogada, type Limpeza, type Mexida, type Queda, type Sumiu } from '../regras/tabuleiro.ts';
import type { Som } from '../sintese.ts';
import { A_TOA, AO_MISTURAR, AO_VER, GRITO_DA_BUSCA, gritoDaCadeia, gritoDoPoder, LEGENDA_DO_PIDAO, MEDIDOR_CHEIO, NO_FOCINHO, OBRIGADO, PEDINDO, POUCAS, TROCA_RUIM } from '../textos.ts';
import { prender, sorte, suave, umDe, type Ponto } from './contas.ts';
import type { Efeitos } from './efeitos.ts';
import { BRANCO, type Fig } from './pincel.ts';
import type { Toto } from './toto.ts';

const TROCA = .15, GRAVIDADE = 50, VELOZ = 27, PIDAO_DA = 1.9; export const PIDAO_FIM = 3.5;
export const OURO = 0xffd23a, PAPELAO = 0xd9a566, LAMA = 0x8a5a2b, NOITE = 0x121c40, FERRUGEM = 0x7a2a00;
export const COR_DA_PECA = [0xc8ea24, 0xf58f3e, 0x7fa2ea, 0xf5545a, 0xffd6ec, 0xdc6cf2, 0xdfa868], NOME_DA_FIG = ['ball', 'squirrel', 'cat', 'sock', 'poodle', 'toy', 'stick'];
const [BOLA, ESQUILO, GATO, MEIA, POODLE, , GRAVETO] = [0, 1, 2, 3, 4, 5, 6];

export interface Peca { id: number; item: Item; x: number; y: number; cai: boolean; ate: number; v: number; espera: number; some: { t: number; para: Ponto | null } | null; /** Segundos desde que nasceu, pousou, tremeu e se mexeu. */ nasceu: number; pousou: number; treme: number; mexe: number; clarao: number; de: Ponto | null }
export interface Corrida { deitada: boolean; linha: number; lado: number; t: number; po: number }
export interface Busca { de: Ponto; para: Ponto; t: number; dura: number }
export interface Voo { f: Fig; de: Ponto; para: Ponto; t: number; dura: number; lado: number; alvo: number }
type Fase = { e: 'livre' | 'limpa' | 'cai' | 'fim' } | { e: 'troca'; ida: number; idb: number; a: Ponto; b: Ponto; t: number; deu: boolean } | { e: 'ossos' | 'mistura' | 'perde'; t: number } | { e: 'planta' | 'solta'; espera: number; n: number } | { e: 'pede'; t: number; deu: boolean };
type Ato = [t: number, faz: () => void];

/** Onde as coisas estao na tela. tela.ts preenche a cada mudanca de tamanho. */
export interface Lugares { u: number; c: number; bx: number; by: number; palco: { x: number; y: number; l: number; a: number }; linhas: [number, number] }
export interface Ligacoes {
  lugares: Lugares; fx: Efeitos; toto: Toto; figs: Record<string, Fig>;
  tocar(s: Som, alto?: number): void; vibrar(forca: number, ms: number): void;
  /** Onde fica, no placar, o objetivo de numero i. */ alvo(i: number): Ponto;
  /** O tabuleiro parou e a pessoa pode jogar. */ parou(): void;
  /** Acabou. ganhou: na fase, os objetivos foram cumpridos. */ acabou(ganhou: boolean): void;
}

export function criarCoreografia(o: Ligacoes) {
  const { lugares: L, fx, toto, figs, tocar, vibrar } = o, em = (x: number, y: number): Ponto => ({ x: L.bx + (x + .5) * L.c, y: L.by + (y + .5) * L.c }), daCasa = (i: number) => em(colunaDe(i), linhaDe(i)), meio = (): Ponto => ({ x: L.bx + L.c * COLUNAS / 2, y: L.by + L.c * (L.linhas[0] + L.linhas[1] + 1) / 2 });
  let p!: Partida, pecas: Peca[] = [], porId = new Map<number, Peca>(), lama = new Uint8Array(CASAS), fase: Fase = { e: 'livre' }, premio = false, atos: Ato[] = [], ato = 0, limpaT = 0, limpaDura = 0, ultimoPop = -1, tom = 0;
  let corridas: Corrida[] = [], buscas: Busca[] = [], voos: Voo[] = [], visita: { tipo: number; t: number } | null = null, visitaEm = 3, faixa: { texto: string; t: number } | null = null, au: { x: number; y: number; t: number; grande: boolean } | null = null;
  let parado = 0, dica: Jogada | null = null, jaMexeu = false, daVez = Array<number>(TIPOS).fill(0), totalDaVez = 0, avisouPoucas = false, avisouCheio = false, falaEm = 6, mexeEm = 2, pousoEm = 0, t = 0, pressa = false, legenda = '', ultima = false;
  const acaso = new Acaso(Math.floor(Math.random() * 1e9));
  /** O que o placar mostra: anda junto com o que se ve sumir, e nao com a conta das regras. */
  const mostra = { tipos: Array<number>(TIPOS).fill(0), lama: 0, caixas: 0, ossos: 0, pontos: 0, alvo: 0, pulso: [0, 0, 0, 0] };
  const naAgua = () => lugarDo(capituloDe(p.numero)) === 'lago', indice = (e: string, tipo = -1) => p.alvos().findIndex(a => a.e === e && (tipo < 0 || a.tipo === tipo)), pulsar = (i: number) => { if (i >= 0) mostra.pulso[Math.min(3, i)] = 1; };
  const nova = (id: number, item: Item, x: number, y: number): Peca => { const q: Peca = { id, item, x, y, cai: false, ate: y, v: 0, espera: 0, some: null, nasceu: 9, pousou: 9, treme: 9, mexe: 9, clarao: 0, de: null }; pecas.push(q); porId.set(id, q); return q; };
  const tirar = (id: number) => { porId.delete(id); pecas = pecas.filter(q => q.id !== id); };
  function acertar() { const c = p.tab.contas; mostra.tipos = c.tipos.slice(); mostra.lama = c.lama; mostra.caixas = c.caixas; mostra.ossos = c.ossos; mostra.alvo = p.pontos; }

  // --- a vez
  function andar() {
    const r = p.tab.avancar();
    if (r.e === 'limpou') limpar(r.r); else if (r.e === 'caiu') cair(r.r); else if (r.e === 'ossos') entregar(r.r); else if (r.e === 'misturou') misturar(r.r); else parou();
  }
  function parou() {
    acertar();
    if (premio) { if (p.tab.soltarTudo()) andar(); else acabar(true); return; }
    const ganho = p.pagarTarefa(); if (ganho) { mostra.alvo = p.pontos; faixa = { texto: `TAREFA FEITA! +${ganho.toLocaleString('pt-BR')}`, t: 0 }; tocar('osso', .9); tocar('latidos', .8); toto.reagir('animado', 2.2); toto.latir(2); fx.festa(L.palco.x, L.palco.x + L.palco.l, L.palco.y + L.palco.a, 26, L.u); }
    if (p.venceu) { comecarPremio('BOM GAROTO!'); return; }
    if (p.semJogadas) {
      if (p.tab.cheio) { livre(); if (!ultima) { ultima = true; faixa = { texto: 'ÚLTIMA CHANCE: DISPARADA!', t: 0 }; toto.descansar('calmo'); toto.reagir('animado', 2); toto.dizer('deixa comigo!', 2.4); tocar('ganido', .8); } o.parou(); return; }
      if (p.rapida) { comecarPremio('ACABARAM AS JOGADAS!'); return; }
      dica = null; faixa = null;
      if (p.podePedir) { fase = { e: 'pede', t: 0, deu: false }; legenda = umDe(LEGENDA_DO_PIDAO); toto.descansar('pidao'); toto.reagir('pidao', PIDAO_DA); toto.dizer(umDe(PEDINDO), PIDAO_DA - .2); tocar('choro', .6); return; }
      fase = { e: 'perde', t: 0 }; toto.descansar(p.pediu ? 'triste' : 'pidao'); toto.calar(); return;
    }
    livre();
    if (totalDaVez >= 9 && !visita && visitaEm <= 0) { const m = Math.max(...daVez); if (m >= 5) visitar(daVez.indexOf(m)); }
    totalDaVez = 0;
    if (p.restam <= 3 && !avisouPoucas) { avisouPoucas = true; toto.descansar('aflito'); if (!toto.fala) toto.dizer(umDe(POUCAS), 1.8); }
    if (p.tab.cheio && !avisouCheio) { avisouCheio = true; tocar('ganido', .8); toto.reagir('animado', 1.4); toto.dizer(umDe(MEDIDOR_CHEIO), 2.2); }
    o.parou();
  }
  function livre() { fase = { e: 'livre' }; parado = 0; dica = null; }
  function comecarPremio(texto: string) {
    premio = true; dica = null; faixa = { texto, t: 0 }; tocar('osso', .9); tocar('latidos', .8); toto.descansar('feliz'); toto.reagir('animado', 2.5); toto.latir(2); vibrar(.6, 60);
    if (!p.rapida) { toto.dizer('EU CONSEGUI!', 1.6); fx.festa(L.palco.x, L.palco.x + L.palco.l, L.palco.y + L.palco.a, 40, L.u); } fase = { e: 'planta', espera: .9, n: 0 };
  }
  function acabar(ganhou: boolean) {
    acertar(); fase = { e: 'fim' }; faixa = null; tocar(ganhou ? 'venceu' : 'perdeu', ganhou ? .9 : .8); if (!ganhou) tocar('choro', .5);
    toto.calar(); toto.descansar(ganhou ? 'animado' : p.pediu ? 'triste' : 'pidao'); const q = p.fase.objetivos[0]!; if (ganhou) toto.segurar(figs[q.e === 'peca' ? NOME_DA_FIG[q.tipo]! : q.e === 'ossos' ? 'bone' : 'ball']!, 999); o.acabou(ganhou);
  }

  function cair(l: Queda[]) {
    // As de baixo saem primeiro.
    const ordem = l.slice().sort((a, b) => colunaDe(a.em) - colunaDe(b.em) || linhaDe(b.em) - linhaDe(a.em)); let col = -1, vez = 0;
    for (const f of ordem) { const x = colunaDe(f.em); if (x !== col) { col = x; vez = 0; } const q = f.nova ? nova(f.id, f.item, x, f.de) : porId.get(f.id); if (!q) continue; q.cai = true; q.ate = linhaDe(f.em); q.espera = vez++ * .03; if (!f.nova) q.v = 2; }
    fase = { e: 'cai' };
  }
  function entregar(l: { id: number; em: number }[]) {
    const i = indice('ossos'); for (const { id, em: c } of l) { tirar(id); const d = daCasa(c); fx.faisca(d.x, d.y, L.c * .4, 8, 16 * L.u, OURO); fx.letreiro('+200', d.x, d.y, 20 * L.u, OURO, 0x7a4a00, .9); if (i >= 0) voos.push({ f: figs.bone!, de: d, para: o.alvo(i), t: 0, dura: .55, lado: L.c * .8, alvo: i }); }
    mostra.ossos += l.length; tocar('osso', .9); vibrar(.4, 20); toto.reagir('animado', 1.3); toto.dizer('OSSO!', 1.3); fase = { e: 'ossos', t: 0 };
  }
  function misturar(l: Mexida[]) {
    for (const m of l) { const q = porId.get(m.id); if (!q) continue; q.de = { x: colunaDe(m.de), y: linhaDe(m.de) }; q.x = colunaDe(m.em); q.y = q.ate = linhaDe(m.em); q.item = m.item; }
    const c = meio(); fx.letreiro('Sem jogadas! SACODE TUDO!', c.x, c.y, 24 * L.u, BRANCO, NOITE, 1.6); tocar('corre', .6); toto.reagir('feliz', 1.5); toto.dizer(umDe(AO_MISTURAR), 1.8); fase = { e: 'mistura', t: 0 };
  }

  // --- limpar: cada coisa do relato entra em uma fila, na hora dela
  function limpar(r: Limpeza) {
    const { u } = L, s = (ms: number) => ms / 1000, f: Ato[] = [];
    r.sumiram.forEach(q => { f.push([s(q.t), () => sumir(q)]); if (q.causa === 'busca' && q.estouro >= 0) { const b = r.estouros[q.estouro]!; f.push([Math.max(s(q.t) - .24, s(b.t)), () => { buscas.push({ de: { x: colunaDe(b.em), y: linhaDe(b.em) }, para: { x: colunaDe(q.em), y: linhaDe(q.em) }, t: 0, dura: Math.max(.05, s(q.t) - limpaT) }); }]); } if (q.item.e === 'peca') daVez[q.item.tipo]!++; });
    totalDaVez += r.sumiram.length;
    for (const m of r.criadas) f.push([s(m.t) + .1, () => { const q = nova(m.id, m.item, colunaDe(m.em), linhaDe(m.em)), c = daCasa(m.em); q.nasceu = 0; fx.faisca(c.x, c.y, L.c * .5, 9, 18 * u, BRANCO); fx.anel(c.x, c.y, L.c * .3, L.c * 1.1, .4, BRANCO); fx.letreiro(gritoDoPoder(m.item), c.x, c.y - L.c * .55, 17 * u, OURO, FERRUGEM, 1); tocar('sinos', .8); vibrar(.4, 18); }]);
    for (const m of r.viraram) f.push([s(m.t), () => virar(m.id, m.item, m.em)]);
    for (const b of r.caixas) f.push([s(b.t), () => {
      const c = daCasa(b.em); if (!b.resta) { tirar(b.id); fx.pedacos(figs.p_bit!, c.x, c.y, PAPELAO, 10, 190 * u, 13 * u, 520 * u); fx.poeira(c.x, c.y, L.c * .6, 0, 0, 0xf3e2b8); tocar('rasga', .9); mostra.caixas++; pulsar(indice('caixas')); return; }
      const q = porId.get(b.id); if (q) { q.item = { e: 'caixa', vida: b.resta }; q.treme = 0; } fx.pedacos(figs.p_bit!, c.x, c.y, 0xff5a3c, 5, 150 * u, 10 * u, 520 * u); tocar('rasga', .55);
    }]);
    for (const m of r.lama) f.push([s(m.t), () => { lama[m.em] = m.resta; const c = daCasa(m.em); fx.pedacos(figs.p_drop!, c.x, c.y, LAMA, 6, 150 * u, 9 * u, 600 * u); tocar('lama', .6); mostra.lama++; pulsar(indice('lama')); }]);
    r.estouros.forEach((b, i) => {
      f.push([s(b.t), () => estourar(b)]); const l = r.sumiram.filter(q => q.estouro === i); if (!l.length) return; // um total por estouro, quando ele acaba
      const soma = l.reduce((a, q) => a + q.pontos, 0), x = l.reduce((a, q) => a + colunaDe(q.em), 0) / l.length, y = l.reduce((a, q) => a + linhaDe(q.em), 0) / l.length; f.push([s(Math.max(...l.map(q => q.t))) * .6, () => valer(x, y, soma, OURO)]);
    });
    for (const g of r.grupos) f.push([.04, () => valer(g.x, g.y, g.pontos, COR_DA_PECA[g.tipo]!)]);
    f.sort((a, b) => a[0] - b[0]);
    const grito = gritoDaCadeia(r.cadeia);
    if (grito) {
      fx.letreiro(grito, L.bx + L.c * COLUNAS / 2, L.by + L.c * (L.linhas[0] + 1.2), Math.min(40, 20 + r.cadeia * 3.5) * u, BRANCO, 0xd2401f, 1.3).giro = r.cadeia % 2 ? .06 : -.06;
      if (r.cadeia === 2) tocar('ganido', .7); else { tocar(r.cadeia === 3 ? 'latido' : 'latidos', .85); toto.latir(r.cadeia === 3 ? 1 : 2); if (r.cadeia > 3) fx.treme(3 * u); } toto.reagir(r.cadeia >= 3 ? 'animado' : 'feliz', 1.6);
    } else if (toto.humor === 'calmo') toto.reagir('feliz', .9);
    tom = Math.min(4, r.cadeia - 1); ultimoPop = -1; limpaDura = s(r.dura); limpaT = 0; atos = f; ato = 0; fase = { e: 'limpa' }; vibrar(.2, 8);
  }
  function sumir(q: Sumiu) {
    const { u } = L, c = daCasa(q.em), v = porId.get(q.id), cor = q.item.e === 'peca' ? COR_DA_PECA[q.item.tipo]! : OURO; if (v) v.some = { t: 0, para: q.para >= 0 ? { x: colunaDe(q.para), y: linhaDe(q.para) } : null };
    if (q.para >= 0) fx.estoura(c.x, c.y, cor, 3, 90 * u, 5 * u); else fx.estoura(c.x, c.y, cor, 7, 150 * u, 7 * u);
    if (limpaT - ultimoPop > .03) { if (ultimoPop >= 0) tom = Math.min(7, tom + 1); ultimoPop = limpaT; tocar(`pop${tom}` as Som, .7); }
    mostra.alvo += q.pontos; if (q.item.e !== 'peca') return; const { tipo } = q.item; if (tipo === 5 && q.causa === 'trinca') tocar('apito', .45); mostra.tipos[tipo]!++;
    const i = indice('peca', tipo); if (i >= 0 && voos.length < 40) voos.push({ f: figs[NOME_DA_FIG[tipo]!]!, de: c, para: o.alvo(i), t: 0, dura: .45 + sorte(0, .15), lado: L.c * .6, alvo: i });
  }
  function virar(id: number, item: Item, onde: number) { const q = porId.get(id), c = daCasa(onde); if (q) { q.item = item; q.clarao = .35; q.nasceu = 0; } fx.faisca(c.x, c.y, L.c * .45, 6, 15 * L.u, BRANCO); tocar('tique', .8); }
  function estourar(b: Estouro) {
    const { u } = L, c = daCasa(b.em);
    if (b.tipo === 'linha' || b.tipo === 'coluna') { const d = b.tipo === 'linha'; corridas.push({ deitada: d, linha: d ? linhaDe(b.em) : colunaDe(b.em), lado: b.lado, t: 0, po: 0 }); tocar(naAgua() ? 'agua' : 'corre', .8); toto.reagir('animado', 1.2); }
    else if (b.tipo === 'bomba') { const g = b.grande, r = L.c * (g ? 3.6 : 2.5); fx.anel(c.x, c.y, L.c * .4, r, .45, BRANCO, .08); fx.anel(c.x, c.y, L.c * .2, r * .8, .5, OURO, .14); fx.treme((g ? 13 : 8) * u); au = { x: c.x, y: c.y, t: 0, grande: g }; tocar(g ? 'latidos' : 'latido', 1); tocar('bum', g ? 1 : .7); vibrar(g ? 1 : .7, g ? 80 : 45); toto.latir(g ? 2 : 1); toto.reagir('animado', 1.2); }
    else if (b.tipo === 'busca') { fx.letreiro(GRITO_DA_BUSCA[b.peca]!, L.bx + L.c * COLUNAS / 2, prender(c.y, L.by + L.c * (L.linhas[0] + 1), L.by + L.c * L.linhas[1]), 30 * u, COR_DA_PECA[b.peca]!, NOITE, 1.7).giro = -.05; fx.anel(c.x, c.y, L.c * .3, L.c * 1.6, .5, OURO); tocar('brilho', .9); tocar('latido', .8); toto.latir(1); toto.reagir(b.peca === ESQUILO || b.peca === GATO ? 'alerta' : 'animado', 2); if (!visita) visitar(b.peca); }
    else { const m = meio(); fx.clareia(.9); fx.treme(16 * u); for (let k = 0; k < 4; k++) fx.anel(c.x, c.y, L.c * .4, L.c * (3 + k * 1.6), .7, k % 2 ? OURO : BRANCO, k * .09); fx.letreiro('O MELHOR CÃO DO MUNDO!', m.x, m.y, 40 * u, OURO, FERRUGEM, 2.2); tocar('uivo', 1); tocar('bum', 1); vibrar(1, 120); toto.latir(3); toto.reagir('animado', 3); }
  }
  function valer(x: number, y: number, n: number, cor: number) { if (n > 0) { const c = em(x, y); if (au && Math.hypot(au.x - c.x, au.y - c.y) < L.c * 1.5) c.y += L.c * (au.grande ? 1.35 : 1); /* embaixo do latido, e nao em cima dele */ fx.letreiro(`+${n}`, c.x, c.y, (17 + Math.min(13, n / 45)) * L.u, cor, NOITE, .85); } }
  /** Quem foi muito juntado passa para uma visita. */
  function visitar(tipo: number) {
    visita = { tipo, t: 0 }; visitaEm = 7; toto.dizer(umDe(AO_VER[tipo]!), 2.4);
    if (tipo === ESQUILO) { toto.reagir('alerta', 2.2); toto.latir(2); tocar('latidos', .8); } else if (tipo === GATO) toto.reagir('aflito', 2.6); else if (tipo === MEIA) { toto.segurar(figs.sock!, 2.6); toto.reagir('orgulhoso', 2.6); }
    else if (tipo === POODLE) { toto.reagir('animado', 2.4); tocar('ganido', .7); fx.coracoes(toto.cabeca, 5, L.u); } else if (tipo === BOLA) toto.reagir('animado', 2.2); else if (tipo === GRAVETO) { toto.reagir('orgulhoso', 2.8); tocar('ganido', .7); } else { toto.segurar(figs.toy!, 2.4); toto.reagir('feliz', 2.4); tocar('apito', .7); }
  }

  // --- cada quadro
  function mover(dt: number) {
    t += dt; visitaEm -= dt; falaEm -= dt; pousoEm -= dt; for (let i = 0; i < 4; i++) mostra.pulso[i] = Math.max(0, mostra.pulso[i]! - dt * 3.5);
    mostra.pontos += (mostra.alvo - mostra.pontos) * (1 - Math.exp(-dt * 9)); if (Math.abs(mostra.alvo - mostra.pontos) < 1) mostra.pontos = mostra.alvo;
    let pousou = false, sobra = true;
    for (const q of pecas) {
      q.nasceu += dt; q.pousou += dt; q.treme += dt; q.mexe += dt; q.clarao = Math.max(0, q.clarao - dt); if (q.some && (q.some.t += dt) >= .24) sobra = false;
      if (q.cai) { if (q.espera > 0) q.espera -= dt; else { q.v = Math.min(VELOZ, q.v + GRAVIDADE * dt); q.y += q.v * dt; if (q.y >= q.ate) { q.y = q.ate; q.cai = false; q.v = 0; q.pousou = 0; pousou = true; } } }
    }
    if (!sobra) { for (const q of pecas) if (q.some && q.some.t >= .24) porId.delete(q.id); pecas = pecas.filter(q => !q.some || q.some.t < .24); }
    if (pousou && pousoEm <= 0) { pousoEm = .07; tocar('pousa', .35); }
    if ((mexeEm -= dt) <= 0 && pecas.length) { mexeEm = sorte(1.2, 3); const q = umDe(pecas); if (q.item.e === 'peca') q.mexe = 0; }
    for (const c of corridas) { c.t += dt; if ((c.po -= dt) <= 0) { c.po = .028; const { p: q, tras } = lugarDaCorrida(c); if (naAgua()) fx.respinga(q.x + tras.x * L.c * .3, q.y + tras.y * L.c * .3, 1, 130 * L.u, L.c * .2); else fx.poeira(q.x - tras.x * L.c * .7, q.y - tras.y * L.c * .7, L.c * .42, -tras.x * 20 * L.u, -tras.y * 20 * L.u, 0xfff4dc); } }
    corridas = corridas.filter(c => (c.t * 1000 - PASSO_INICIO) / PASSO < (c.deitada ? COLUNAS : LINHAS) + 2.5);
    for (const b of buscas) { b.t += dt; if (b.t < b.dura) { const q = lugarDaBusca(b); fx.faisca(q.x, q.y, L.c * .1, 1, 11 * L.u, OURO); } } buscas = buscas.filter(b => b.t < b.dura);
    for (const v of voos) if ((v.t += dt) >= v.dura) pulsar(v.alvo); voos = voos.filter(v => v.t < v.dura);
    if (visita && (visita.t += dt) > 3) visita = null; if (faixa && (faixa.t += dt) > 2.2) faixa = null; if (au && (au.t += dt) > .7) au = null;
    fx.quadro(dt); toto.quadro(dt, fx); fases(dt);
  }
  function fases(dt: number) {
    const f = fase;
    if (f.e === 'troca') {
      f.t += dt; const fim = f.t >= (f.deu ? TROCA : TROCA * 2), k = fim ? Number(f.deu) : f.t < TROCA ? suave(f.t / TROCA) : suave(1 - (f.t - TROCA) / TROCA);
      for (const [id, de, para] of [[f.ida, f.a, f.b], [f.idb, f.b, f.a]] as const) { const q = porId.get(id); if (q) { q.x = de.x + (para.x - de.x) * k; q.y = q.ate = de.y + (para.y - de.y) * k; } }
      if (fim) { if (f.deu) andar(); else livre(); }
    } else if (f.e === 'limpa') { limpaT += dt; while (ato < atos.length && atos[ato]![0] <= limpaT) atos[ato++]![1](); if (limpaT >= limpaDura) { acertar(); andar(); } }
    else if (f.e === 'cai') { if (!pecas.some(q => q.cai)) andar(); }
    else if (f.e === 'ossos') { if ((f.t += dt) > .5) andar(); }
    else if (f.e === 'mistura') { if ((f.t += dt) > .8) { for (const q of pecas) q.de = null; andar(); } }
    else if (f.e === 'planta') {
      if ((f.espera -= dt) > 0) return; const m = p.rapida ? null : p.plantar();
      if (m) { if (!f.n++) faixa = { texto: 'CHUVA DE PETISCOS!', t: 0 }; f.espera = .11; virar(m.id, m.item, m.em); mostra.alvo = p.pontos; return; }
      const n = p.pagarSobra(), c = em(3, L.linhas[0] + .4); if (n) { fx.letreiro(`+${n} pelas que sobraram!`, c.x, c.y, 17 * L.u, OURO, FERRUGEM, 1.6); tocar('sinos', .8); } mostra.alvo = p.pontos; fase = { e: 'solta', espera: .45, n: 0 };
    } else if (f.e === 'solta') { if ((f.espera -= dt) <= 0) { if (p.tab.soltarTudo()) andar(); else acabar(true); } }
    else if (f.e === 'pede') {
      f.t += dt; if (!f.deu && f.t > PIDAO_DA) { f.deu = true; p.pedir(); toto.descansar('calmo'); toto.reagir('animado', 1.3); toto.dizer(umDe(OBRIGADO), 1.4); fx.coracoes(toto.cabeca, 7, L.u); tocar('sinos', .8); tocar('ganido', .7); vibrar(.4, 25); } else if (f.t > PIDAO_FIM) { livre(); o.parou(); }
    } else if (f.e === 'perde') { if ((f.t += dt) > .8) acabar(false); }
  }
  const lugarDaCorrida = (c: Corrida) => { const n = (c.t * 1000 - PASSO_INICIO) / PASSO, ao = c.lado > 0 ? n : (c.deitada ? COLUNAS : LINHAS) - 1 - n; return { p: c.deitada ? em(ao, c.linha) : em(c.linha, ao), tras: c.deitada ? { x: -c.lado, y: 0 } : { x: 0, y: -c.lado } }; };
  const lugarDaBusca = (b: Busca): Ponto => { const k = suave(b.t / b.dura), a = em(b.de.x, b.de.y), z = em(b.para.x, b.para.y), dx = z.x - a.x, dy = z.y - a.y, arco = .22 * Math.sin(k * Math.PI); return { x: a.x + dx * k - dy * arco, y: a.y + dy * k + dx * arco }; };

  return {
    em, mostra, lugarDaCorrida, lugarDaBusca, naAgua,
    get partida() { return p; }, get pecas() { return pecas; }, get lama() { return lama; }, get fase() { return fase; }, get premio() { return premio; }, get corridas() { return corridas; }, get buscas() { return buscas; }, get voos() { return voos; }, get visita() { return visita; }, get faixa() { return faixa; }, get au() { return au; }, get t() { return t; }, get legenda() { return legenda; }, get pressa() { return pressa; },
    get dica() { return fase.e === 'livre' ? dica : null; }, get ensina() { return !jaMexeu && p.numero === 0 && !p.rapida; },
    get livre() { return fase.e === 'livre'; }, get parado() { return parado; }, get acabada() { return fase.e === 'fim'; },
    /** Comeca uma partida: as pecas caem de cima, uma fileira depois da outra. */
    montar(nova_: Partida) {
      p = nova_; pecas = []; porId = new Map(); lama = p.tab.lama.slice(); premio = pressa = ultima = jaMexeu = avisouPoucas = avisouCheio = false; corridas = []; buscas = []; voos = []; atos = []; visita = null; faixa = null; au = null; dica = null; parado = 0; totalDaVez = 0; daVez.fill(0); falaEm = 6; fx.limpar(); acertar(); mostra.pontos = mostra.alvo;
      const usa = Array.from({ length: LINHAS }, (_, y) => y).filter(y => Array.from({ length: COLUNAS }, (_, x) => p.tab.existe[casa(x, y)]).some(Boolean)); L.linhas = [usa[0] ?? 0, usa.at(-1) ?? LINHAS - 1]; const baixo = L.linhas[1];
      p.tab.pecas.forEach((q, i) => { if (!q) return; const x = colunaDe(i), y = linhaDe(i), v = nova(q.id, q.item, x, p.tab.topoDe(x) - 1 - (baixo - y) * .2); v.cai = true; v.ate = y; v.espera = .25 + (baixo - y) * .05 + x * .035 + sorte(0, .03); });
      toto.segurar(null, 0); toto.calar(); toto.descansar('calmo'); toto.reagir('feliz', 1.5); fase = { e: 'cai' };
    },
    /** A jogada da pessoa. Falso: nao deu. */
    trocar(a: number, b: number): boolean {
      const pa = p.tab.pecas[a], pb = p.tab.pecas[b]; if (fase.e !== 'livre' || !pa || !pb) return false;
      if (!p.restam) { toto.dizer('Acabaram as jogadas. Solte a disparada!', 2); tocar('naoVai', .6); return false; }
      const deu = p.trocar(a, b); fase = { e: 'troca', ida: pa.id, idb: pb.id, a: { x: colunaDe(a), y: linhaDe(a) }, b: { x: colunaDe(b), y: linhaDe(b) }, t: 0, deu }; dica = null; parado = 0;
      if (deu) { jaMexeu = true; daVez.fill(0); totalDaVez = 0; tocar('troca', .7); if (toto.humor === 'dormindo') toto.descansar('calmo'); } else { tocar('naoVai', .7); vibrar(.4, 25); toto.reagir('confuso', .9); if (Math.random() < .4) toto.dizer(umDe(TROCA_RUIM), 1.2); } return deu;
    },
    disparar(): boolean {
      if (fase.e !== 'livre') return false; if (!p.disparar()) { toto.dizer('Ainda não! Continue juntando.', 1.6); return false; }
      daVez.fill(0); totalDaVez = 0; dica = null; parado = 0; avisouCheio = false; toto.descansar('calmo'); toto.reagir('animado', 2.4); toto.latir(2); toto.calar(); tocar('latidos', .9); vibrar(.6, 40); const c = meio(); fx.letreiro('DISPARADA!!!', c.x, c.y, 46 * L.u, OURO, FERRUGEM, 1.5).giro = -.08; andar(); return true;
    },
    /** Tocaram no Toto e a disparada nao estava pronta. */
    carinho() { if (toto.humor === 'dormindo') toto.descansar('calmo'); tocar('latido', .7); toto.latir(1); toto.reagir('feliz', 1); toto.dizer(umDe(NO_FOCINHO), 1.4); parado = 0; },
    /** A pessoa mexeu em algo: a dica e a soneca esperam de novo. */
    acordar() { parado = 0; if (toto.humor === 'dormindo') { toto.descansar('calmo'); toto.reagir('confuso', .8); } },
    quadro(dt: number) {
      if (fase.e === 'livre') {
        parado += dt; if (!dica && p.restam && parado > (this.ensina ? .9 : 5)) dica = escolher(p, acaso, 0);
        if (parado > 10 && falaEm <= 0 && !toto.fala && toto.humor !== 'dormindo') { falaEm = 16; toto.dizer(umDe(A_TOA), 2.4); } if (parado > 26 && toto.humor !== 'dormindo') { toto.descansar('dormindo'); toto.calar(); }
      }
      mover(dt); // O premio do fim e festa, nao espera: anda dobrado, e um toque acelera o resto.
      if (premio) for (let i = pressa ? 5 : 1; i > 0 && premio && fase.e !== 'fim'; i--) mover(dt);
    },
    apressar() { if (premio) pressa = true; },
    /** So para as fotos e os testes. */
    visitar,
  };
}
export type Coreografia = ReturnType<typeof criarCoreografia>;
