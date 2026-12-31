// Fotografa a cena de cada conquista dentro do proprio jogo: public/img/conquistas/<id>.webp. Precisa de placa de video.
// Quem joga e o piloto dos testes, um quadro por vez, e a foto sai no instante do feito.
//   npm run construir:teste && node ferramentas/imagens/cenas-conquistas.mjs        (com um pedaco do nome no fim, refaz so essas)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CONQUISTAS } from '../../jogos/comum/album.ts';
import { abrirTeste, raiz } from '../testar/jogo-de-teste.mjs';
import { correr as correrNaTinta } from './correr-axolote-na-tinta.mjs';
import { descer } from './descer-bike-na-ladeira.mjs';
import { abrirKart, cenaDoKart } from './correr-kart-dos-bichos.mjs';
import { abrirRali, cenaDoRali } from './correr-rali-na-chuva.mjs';
import { abrirRobos, cenaDosRobos } from './correr-robos-no-subsolo.mjs';
import { abrirLago, cenaDoLago } from './correr-do-lago-ao-farol.mjs';
import { abrirMoto, cenaDaMoto } from './correr-moto-a-mil.mjs';
import { abrirMonstro, cenaDoMonstro } from './correr-monstro-guloso.mjs';
import { abrirCampo, cenaDoCampo } from './tacar-golfe-das-capivaras.mjs';
import { abrirTabuleiro, cenaDoTabuleiro } from './soltar-trinca-do-toto.mjs';
import { abrirSkate, cenaDoSkate } from './pular-skate-no-expediente.mjs';
import { abrirPedra, cenaDaPedra } from './lancar-pedra-no-rio.mjs';
import { abrirPingue, cenaDoPingue } from './lancar-pingue-pongue-relampago.mjs';
import { abrirSapo, cenaDoSapo } from './lancar-sapo-estagiario.mjs';
import { abrirCata, cenaDoCata } from './lancar-cata-certo.mjs';
import { abrirXadrez, cenaDoXadrez } from './lancar-xadrez-de-caderno.mjs';
import { abrirRei, cenaDoRei } from './lancar-rei-cansado.mjs';
import { abrirCorrida, cenaDaCorrida } from './soltar-pula-pula-nas-nuvens.mjs';
import { abrirMesa, cenaDaMesa } from './tacar-sinuca-do-caramelo.mjs';
import { abrirQuadra, cenaDaQuadra } from './arremessar-basquete-no-terraco.mjs';
import { abrirCanion, cenaDoCanion } from './correr-saltos-no-canion.mjs';
import { abrirDuelo, cenaDoDuelo } from './correr-duelo-de-dragoes.mjs';
import { abrirIlha, cenaDaIlha } from './morar-vida-na-ilha.mjs';
import { abrirMar, cenaDoMar } from './pescar-pesca-em-alto-mar.mjs';
import { descer as descerNaNeve } from './descer-manobras-na-neve.mjs';
import { pular } from './pular-samurai-saltador.mjs';
import { colarPapel, correr, largar, limpar } from './largar-desenhe-e-corra.mjs';
import { voar as voarRente } from './voar-rasante-na-montanha.mjs';
import { voar } from './voar-voo-na-costa.mjs';

const LADO = 640, FINAL = 400, pasta = join(raiz, 'public', 'img', 'conquistas');
/** Em cada jogo: como abrir a pagina e, para cada conquista, o que acontece ate a foto. As cenas rodam dentro da pagina. */
const JOGOS = {
  'bike-na-ladeira': { abrir: (p, base) => descer(p, base), cenas: (() => {
    // [trecho, luz, semente, metros, espera, quadros a mais, camera]
    const c = a => [([n, luz, sem, m, quando, mais, foto]) => {
      const j = __jogo, ok = { perto: q => q.falta < 26, estrela: q => q.b.grounded && !q.b.crash && q.estrelas.some(e => !e.pega && e.s > q.b.s + 2 && e.s < q.b.s + 7), manobra: q => !!q.b.trick, ar: q => !q.b.grounded && q.b.lip, ja: () => true }[quando];
      j.ir(n, luz, sem, m); const q = j.partida(); for (let i = 0; i < 6000 && !q.acabou && !ok(q); i++) q.passo(1 / 120, null); for (let i = 0; i < mais; i++) q.passo(1 / 120, null);
      j.foto(...foto); j.foto(...foto); j.foto(...foto); return `${q.b.s.toFixed(0)} m, ${q.b.trick || (q.b.grounded ? 'chao' : 'ar')}`;
    }, a];
    return { praca: c([0, 'day', 5, 0, 'perto', 0, [0, .02, 1.15]]), estrelas: c([1, 'day', 3, 60, 'estrela', 0, [0, .06, 1.5]]), manobras: c([1, 'day', 5, 0, 'manobra', 24, [0, 0, 1.6]]), ar: c([2, 'day', 5, 0, 'ar', 50, [0, .02, 1.5]]),
      limpa: c([1, 'day', 9, 0, 'perto', 10, [0, .02, 1.3]]), ouro: c([2, 'day', 5, 560, 'estrela', 0, [0, .04, 1.4]]), ceu: c([0, 'day', 7, 220, 'estrela', 0, [0, .06, 1.5]]), saltos: c([0, 'day', 8, 40, 'manobra', 26, [0, 0, 1.6]]) };
  })() },
  'rasante-na-montanha': { abrir: (p, base) => voarRente(p, base), cenas: (() => {
    const c = a => [([n, ceu, sem, d, quando, mais, foto]) => {
      const j = __jogo, ok = { aro: q => q.aros.some(r => !r.pega && r.d > q.s.d + 14 && r.d < q.s.d + 26 && Math.hypot(r.x - q.s.x, r.y - q.s.y) < 7), giro: q => q.s.trick || q.s.roll > 1, rente: q => q.faixa === 2, fim: q => q.acabou, ja: () => true }[quando];
      j.ir(n, ceu, sem, d); const q = j.partida(); for (let i = 0; i < 20000 && !q.acabou && !ok(q); i++) q.passo(1 / 120, null); for (let i = 0; i < mais; i++) quando === 'fim' ? q.descer(1 / 60) : q.passo(1 / 120, null);
      j.foto(...foto); j.foto(...foto); j.foto(...foto); return `${q.s.d.toFixed(0)} m, ${Object.entries(q.s).filter(([k]) => /trick|roll|bank/.test(k)).map(([k, v]) => k + '=' + (typeof v === 'number' ? v.toFixed(1) : JSON.stringify(v))).join(' ')}`;
    }, a];
    return { pouso: c([0, 0, 5, 7000, 'fim', 240, [0, 0, 1.2]]), aros: c([0, 0, 5, 1500, 'aro', 0, [0, 0, 1.4]]), giros: c([0, 1, 5, 2400, 'giro', 40, [0, 0, 1.5]]), rente: c([1, 0, 5, 3000, 'rente', 40, [0, .02, 1.5]]),
      limpo: c([1, 4, 5, 1300, 'ja', 0, [0, 0, 1.3, 'drone']]), ouro: c([1, 1, 3, 4180, 'ja', 0, [0, 0, 1.5]]), colar: c([0, 0, 7, 5200, 'aro', 0, [0, 0, 1.4]]), agulhas: c([2, 1, 5, 3400, 'aro', 0, [0, 0, 1.2]]) };
  })() },
  'pesca-em-alto-mar': { abrir: abrirMar, cenas: (() => {
    const c = cena => [cenaDoMar, cena];
    return { fisgada: c({ roteiro: 1, quando: 'briga' }), anotado: c({ peixe: ['mahi', 9], hud: true, assenta: 90 }), variados: c({ camera: [-30, -4, 60, -44, -7, 72], hora: 12 }), baleia: c({ baleia: ['blow', 11, 3, 8], hora: 10 }),
      barco: c({ roteiro: 1, camera: [-41, 2.2, 92, -48, 2.1, 82] }), camurupim: c({ peixe: ['tarpon', 31], hud: true, assenta: 90 }), ouro: c({ roteiro: 2, quando: 'briga' }), caderno: c({ camera: [58, 5, -46, 56, 3, 20], hora: 18.1 }) };
  })() },
  'vida-na-ilha': { abrir: abrirIlha, cenas: (() => {
    const c = cena => [cenaDaIlha, { zoom: 3.6, ...cena }];
    return { conversa: c({ onde: 'praca', vizinhos: 2, flores: 10, semente: 9 }), praia: c({ onde: 'praia', ferramenta: 2, faz: 'cava', semente: 4 }), pesca: c({ onde: 'rio', ferramenta: 1, faz: 'puxa', quando: [4, 3, 16] }), museu: c({ onde: 'museu', flores: 8, semente: 9, zoom: 2.9, dy: -1.6 }),
      casa: c({ onde: 'casa', flores: 14, semente: 9, zoom: 3, dy: -1.2, poe: [['fu_lantern', 2, 0], ['fu_lantern', -2, 0]] }), amigos: c({ onde: 'praia', quando: [1, 12, 20], vizinhos: 3, poe: [['fu_campfire', -2, 1]], semente: 9 }), ouro: c({ onde: 'floresta', ferramenta: 0, faz: 'rede', bichos: 5, flores: 14, semente: 9 }), estrelas: c({ onde: 'prefeitura', vizinhos: 4, flores: 18, semente: 9, zoom: 2.7, dy: -1.4 }) };
  })() },
  'duelo-de-dragoes': { abrir: abrirDuelo, cenas: (() => {
    const c = (cena, foto = null) => [cenaDoDuelo, [cena, foto]];
    return { caca: c({ semente: 11, quando: 'queda' }), ilha: c({ filme: 26 }), sopro: c({ dragao: 3, rugido: .8 }), teleguiado: c({ dragao: 1, semente: 5, quando: 'teleguiado' }),
      sequencia: c({ dragao: 2, semente: 4, quando: 'fogo', mais: 10 }, { lado: -14, frente: 14, alto: 3 }), lider: c({ filme: 34 }), ouro: c({ semente: 9, quando: 'perto', mais: 10 }, { lado: 16, frente: -16, alto: 5 }), intocado: c({ dragao: 1, rugido: .8 }) };
  })() },
  'saltos-no-canion': { abrir: abrirCanion, cenas: (() => {
    const c = (cena, cam) => [cenaDoCanion, [cena, cam && { cam }]];
    return { chegada: c({ trilha: 2, de: 60, quando: 'chegou' }, 'track'), manobra: c({ trilha: 2, de: 40, quando: 'manobra' }, 'track'), mortal: c({ trilha: 0, de: 30, quando: 'mortal' }, 'track'), semcair: c({ trilha: 1, roupa: 1, de: 14 }),
      variado: c({ trilha: 0, de: 30, quando: 'mortal' }, 'chase'), combo: c({ trilha: 1, de: 20, quando: 'alto' }, 'track'), ouro: c({ trilha: 2, de: 60, quando: 'alto' }, 'pole'), ventania: c({ trilha: 2, de: 12, quando: 'alto' }, 'pole') };
  })() },
  'moto-a-mil': { abrir: abrirMoto, cenas: (() => {
    const c = cena => [cenaDaMoto, cena];
    return { chegada: c({ percurso: 11, quando: 'chegando', de: 30, mais: 30 }), salto: c({ percurso: 5, quando: 'ar', de: 5, mais: 0 }), podio: c({ percurso: 4, quando: 'atras', de: 10 }), limpa: c({ percurso: 7, quando: 'deitado', de: 12 }),
      vitoria: c({ percurso: 9, quando: 'atras', de: 15, rivais: 2 }), foguete: c({ percurso: 6, quando: 'rapido', de: 12 }), ouro: c({ volta: 6 }), volta: c({ percurso: 9, de: 30 }) };
  })() },
  'golfe-das-capivaras': { abrir: abrirCampo, cenas: Object.fromEntries(Object.entries({
    primeira: { dia: 7, bola: [.1, .5], golfista: [0, -.1], olho: [.95, 1.05, 2.5], alvo: [-.35, .72, 0], bichos: [[1.5, -2.4, 2.7, 'olha', 1]] },
    par: { dia: 2, olho: [-5, 7, 24], alvo: [0, .6, -4] },
    birdie: { dia: 1, bola: [.55, .7], golfista: [0, -.2], olho: [1.5, 1.1, 4], alvo: [-.55, .95, 0], bichos: [[1.3, -2.4, 2.6, 'olha', 1.1]] },
    putt: { dia: 6, bola: [.35, 2.6], golfista: [.5, 0], olho: [1.5, 1.05, 5], alvo: [-.35, .85, 0], bichos: [[1.4, -4, 1.4, 'pasta', 1]] },
    mosca: { dia: 4, buraco: 1, olho: [-9, 5, 34], alvo: [0, 3.6, 0] },
    longe: { dia: 5, olho: [10, 17, 64], alvo: [-2, 6, 0] },
    ouro: { dia: 3, olho: [1.9, 1.5, 7], alvo: [-.1, 1.2, 0], bichos: [[1.1, 1.6, -2.4, 'olha', 1.1], [-1.5, -1, 1.7, 'pasta', .9]] },
    rei: { dia: 4, bola: [0, 6], golfista: [.95, -.35], olho: [.35, .95, 8], alvo: [-2.6, 1, 4.2], bichos: [] },
  }).map(([k, c]) => [k, [cenaDoCampo, c]])) },
  'trinca-do-toto': { abrir: abrirTabuleiro, cenas: Object.fromEntries(Object.entries({
    fase: { fase: 0, humor: 'feliz', foco: ['toto', 2.1, 0, -.08] },
    latido: { fase: 7, poe: [[3, 3, 'bomba'], [3, 4, 'bomba']], faz: [3, 3, 3, 4], seg: .36, foco: [[3, 3], 1.9] },
    dourado: { fase: 0, poe: [[3, 2, 'dourado'], [2, 2, 3], [4, 2, 0]], foco: [[3, 2], 3.6] },
    passeio: { fase: 12, humor: 'feliz', foco: ['toto', 1.9, 0, -.1] },
    cadeia: { fase: 6, poe: [[2, 3, [3, 'linha']], [3, 3, [3, 'coluna']]], faz: [2, 3, 3, 3], seg: .42, foco: [[3, 3], 1.9] },
    patas: { fase: 24, humor: 'feliz', foco: ['toto', 1.9, 0, -.1] },
    ouro: { fase: 18, poe: [[3, 3, 'dourado']], faz: [3, 3, 4, 3], seg: .55, foco: [[3, 3], 1.9] },
    dupla: { fase: 30, poe: [[2, 3, 'dourado'], [3, 3, 'dourado'], [1, 3, 0], [4, 3, 2]], foco: [[2, 3], 3, -.06] },
  }).map(([k, c]) => [k, [cenaDoTabuleiro, c]])) },
  'pula-pula-nas-nuvens': { abrir: abrirCorrida, cenas: Object.fromEntries(Object.entries({
    chegada: { ate: .985 },
    pirueta: { ate: .12, pulo: .3 },
    podio: { podio: true },
    acrobata: { pista: 1, ate: .5, pulo: .35 },
    campeao: { podio: true, bicho: 5 },
    inteiro: { pista: 2, ate: .33 },
    voando: { pista: 1, ate: .8, pulo: .3 },
    rei: { podio: true, bicho: 2 },
  }).map(([k, c]) => [k, [cenaDaCorrida, c]])) },
  'pingue-pongue-relampago': { abrir: abrirPingue, cenas: Object.fromEntries(Object.entries({
    primeira: { tipo: 'saque', camera: 'FP' },
    cortada: { tipo: 'cortada', vez: 1, seg: .05 },
    troca: { tipo: 'rali', vez: 4, seg: .15, camera: 'DYNAMIC' },
    set: { tipo: 'volta', seg: 4 },
    cortador: { tipo: 'cortada', vez: 3, seg: .1, camera: 'FP', nivel: 'PRO' },
    lavada: { tipo: 'volta', seg: 11 },
    interminavel: { tipo: 'rali', vez: 9, seg: .4 },
    rei: { tipo: 'cortada', vez: 4, seg: .09, camera: 'DYNAMIC', nivel: 'HYPER' },
  }).map(([k, c]) => [k, [cenaDoPingue, c]])) },
  'rei-cansado': { abrir: abrirRei, cenas: Object.fromEntries(Object.entries({
    primeira: { modo: 'desafios' }, fila: { modo: 'desafios', resolve: 5 }, dupla: { modo: 'desafios', resolve: 8 }, dez: { modo: 'desafios', resolve: 10 },
    xeques: { n: 12 }, vitoria: { linha: 'louco', n: 4 }, conselheiro: { n: 24 }, rei: { n: 2, marca: 'e1' },
  }).map(([k, c]) => [k, [cenaDoRei, c]])) },
  'xadrez-de-caderno': { abrir: abrirXadrez, cenas: Object.fromEntries(Object.entries({
    primeira: { modo: 'problemas' }, fila: { modo: 'problemas', resolve: 5 }, dez: { modo: 'problemas', resolve: 10 }, xeques: { n: 12 },
    captura: { n: 24 }, vitoria: { linha: 'pastor', n: 7 }, chines: { modo: 'xiangqi', linha: 'chines', n: 12 }, rei: { n: 2, marca: [6, 0] },
  }).map(([k, c]) => [k, [cenaDoXadrez, c]])) },
  'cata-certo': { abrir: abrirCata, cenas: Object.fromEntries(Object.entries({
    primeira: { seg: 4, solta: 1 }, turno: { seg: 30, solta: 4 }, mao: { seg: 19 }, estrelas: { seg: 80, solta: 1.5 },
    achado: { seg: 37 }, fina: { seg: 52, solta: 3.5 }, mistura: { seg: 46, solta: 1.5 }, rei: { seg: 72, solta: 4 },
  }).map(([k, c]) => [k, [cenaDoCata, c]])) },
  'sapo-estagiario': { abrir: abrirSapo, cenas: Object.fromEntries(Object.entries({
    primeira: { altura: 1.2, lingua: .3 },
    canion: { altura: 24.6, x: 4.4 },
    pombo: { altura: 33.5, x: 4.3, lingua: .5 },
    placar: { altura: 58.1, x: -3, lingua: .35, lado: -1 },
    firme: { altura: 54.8, x: -4.5 },
    geleira: { altura: 80, x: -1.6, lingua: .35, lado: -1 },
    topo: { altura: 116.8, x: -1.6, topo: true },
    rei: { altura: 93.7, x: 4.6, lingua: .35 },
  }).map(([k, c]) => [k, [cenaDoSapo, c]])) },
  'pedra-no-rio': { abrir: abrirPedra, cenas: Object.fromEntries(Object.entries({
    primeira: { tipo: 'voo', seg: .45, pedra: 4 },
    giro: { tipo: 'mira', pedra: 7 },
    quinze: { tipo: 'voo', seg: 1.3, pedra: 12 },
    constante: { tipo: 'mira', pedra: 0, angulo: 15 },
    firme: { tipo: 'voo', seg: .35, pedra: 14 },
    longe: { tipo: 'voo', seg: 2, pedra: 15 },
    certeiro: { tipo: 'voo', seg: .9, pedra: 10 },
    rei: { tipo: 'voo', seg: .55, pedra: 15 },
  }).map(([k, c]) => [k, [cenaDaPedra, c]])) },
  'skate-no-expediente': { abrir: abrirSkate, cenas: (() => {
    const c = (sala, seg, lente = [-2.5, .6, 1.45, .6, 43]) => [cenaDoSkate, { sala, seg, lente, ar: true, mais: 6 }];
    return { primeira: c(0, 1.7), flip: c(0, .8), linha: c(1, 1.7), manha: c(1, 1.7, [2.2, .95, 2.1, .6, 42]), giro: c(2, 4.3), intacto: c(2, 1.7, null), cheia: c(1, 4.3), rei: c(2, 1.7) };
  })() },
  'sinuca-do-caramelo': { abrir: abrirMesa, cenas: (() => {
    // Bolas nos lugares dados, em partes da mesa, com o taco puxado no rumo da cacapa de um canto.
    const c = cena => [cenaDaMesa, cena], ne = -Math.PI / 4, b = [0, .82, .36], x = [.89, .22];
    return { primeira: c({ sobram: [b, [2, ...x], [11, .8, .1], [8, .96, .46]], armar: .03, rumo: ne, lente: [3.8, [.89, .22]] }), seguidas: c({ sobram: [b, [3, ...x], [1, .945, .11], [4, .915, .165], [13, .95, .4]], armar: .03, rumo: ne, lente: [3.8, [.89, .22]] }),
      vitoria: c({ sobram: [b, [8, ...x]], armar: .03, rumo: ne, lente: [3.8, [.89, .22]] }), sete: c({ sobram: [[0, .72, .5], [1, .84, .2], [2, .87, .3], [3, .9, .4], [4, .93, .5], [5, .9, .6], [6, .87, .7], [7, .84, .8]], armar: .03, rumo: 0, lente: [2.4, [.84, .5]] }),
      embalo: c({ sobram: [[0, .8, .5], [1, .87, .5], [2, .9, .44], [3, .9, .56], [4, .93, .38], [5, .93, .62]], armar: .03, rumo: 0, lente: [3, [.86, .5]] }), ouro: c({ sobram: [[0, .82, .5], [1, .9, .5], [9, .925, .43], [15, .925, .57], [10, .95, .5]], armar: .03, rumo: 0, lente: [4, [.88, .5]] }),
      limpa: c({ sobram: [b, [6, ...x], [14, .84, .12], [12, .965, .4], [10, .9, .42]], armar: .03, rumo: ne, lente: [3.8, [.89, .24]] }), craque: c({ sobram: [[0, .885, .23], [8, .945, .11]], armar: .03, rumo: ne, lente: [5.5, [.92, .16]] }) };
  })() },
  'basquete-no-terraco': { abrir: abrirQuadra, cenas: (() => {
    // A cesta de perto, de um lado e do outro, com a bola em cada momento.
    const c = (olho, alvo, bola, mais = {}) => [cenaDaQuadra, { olho, alvo, bola, ...mais }], perto = [1, 3.35, 1.45], cesta = [0, 3.05, -.08];
    return { primeira: c([.7, 2.55, 1.3], [0, 2.98, -.05], [.02, 2.86, .02], { puxa: .9, balanco: .05 }), limpas: c([.5, 3.75, 1], [0, 3.02, 0], [0, 3.12, 0]), tabela: c(perto, [0, 3.25, -.2], [.12, 3.5, -.26], { giro: 1.4 }), seguidas: c([.55, 2.3, 4.7], [.5, 2.12, 3.6], [.5, 2.12, 3.6], { giro: .9 }),
      vento: c([1.5, 2.5, 2.2], [.1, 3.3, 0], [-.42, 3.55, .5], { giro: 2 }), ouro: c([1.15, 2.95, 1.7], [.2, 3.25, 0], [.38, 3.42, .55], { giro: .5 }), buzina: c([-1.7, 2.7, 2.1], [-.1, 3.3, 0], [-.1, 3.62, .3]), rei: c([1.9, 2.2, 3.4], [.1, 2.95, 0], [.75, 2.75, 1.7], { giro: 1.1 }) };
  })() },
  'monstro-guloso': { abrir: abrirMonstro, cenas: (() => {
    const c = cena => [cenaDoMonstro, cena];
    return { primeira: c({ semente: 7, seg: 1 }), impulso: c({ semente: 7, seg: 2.5 }), tamanho3: c({ semente: 7, seg: 6 }), sequencia: c({ semente: 7, seg: 9 }),
      tamanho4: c({ semente: 7, seg: 10 }), ouro: c({ semente: 7, seg: 18 }), tamanho5: c({ semente: 7, seg: 13 }), hamburguer: c({ semente: 7, seg: 15.5 }) };
  })() },
  'do-lago-ao-farol': { abrir: abrirLago, cenas: (() => {
    const c = (cena, foto) => [cenaDoLago, [cena, foto]];
    return { chegada: c({ percurso: 0, carro: 0, clima: 1, de: 95, quando: 'chegando', mais: 2 }), cabine: c({ percurso: 1, carro: 1, clima: 1, de: 30, camera: 4 }), podio: c({ percurso: 1, carro: 1, clima: 2, de: 40, quando: 'lado', mais: 2, h: 1.2 }), limpa: c({ percurso: 4, carro: 0, clima: 1, de: 70 }),
      vitoria: c({ percurso: 2, carro: 1, clima: 1, de: 85, quando: 'chegou', mais: 14, h: 1.4 }), chuva: c({ percurso: 3, carro: 0, clima: 3, de: 50, quando: 'atras' }), ouro: c({ percurso: 5, carro: 2, clima: 2, de: 30, quando: 'atras' }), farol: c({ percurso: 5, carro: 1, clima: 2, de: 100, quando: 'chegou', mais: 20 }) };
  })() },
  'robos-no-subsolo': { abrir: abrirRobos, cenas: (() => {
    const c = (cena, ...foto) => [cenaDosRobos, [cena, foto]];
    return { descida: c({ semente: 4, andar: 2, de: 0, quando: 'ja', mais: 20 }, 10), sequencia: c({ semente: 15, andar: 8, de: 0, quando: 'tombo', mais: 4 }, 10), choque: c({ semente: 7, andar: 2, de: 0, quando: 'raio', mais: 2 }, 11), intactas: c({ semente: 8, andar: 4, de: 0, quando: 'cerco' }, 10),
      guardiao: c({ semente: 5, andar: 3, de: 20, quando: 'chefe', mais: 10 }, 13), descarga: c({ semente: 9, andar: 5, de: 8, quando: 'descarga', mais: 2 }, 13), ouro: c({ semente: 12, andar: 7, de: 0, quando: 'tombo', mais: 3 }, 11), matriarca: c({ semente: 6, andar: 9, de: 0, quando: 'chefe', mais: 1 }, 17) };
  })() },
  'rali-na-chuva': { abrir: abrirRali, cenas: (() => {
    // o ultimo valor, quando existe, e o olho livre dentro do carro: x, y, z, inclina, vira, abertura e piloto
    const c = (cena, ...foto) => [cenaDoRali, [cena, foto]];
    return { chegada: c({ lugar: 1, semente: 3, de: 60, quando: 'chegando', camera: 2, mais: 2 }, 0, 0, 1.2), curvas: c({ lugar: 0, semente: 4, de: 15, quando: 'curva', camera: 1 }, 0, 0, 1), veloz: c({ lugar: 0, semente: 8, de: 14, quando: 'rapido', camera: 1 }, 0, -.02, 1.15), seguidas: c({ lugar: 0, semente: 6, de: 25, camera: 0 }, .14, -.06, 2),
      noite: c({ lugar: 2, semente: 9, de: 20, camera: 2 }, 0, 0, 1), ouro: c({ lugar: 1, semente: 7, de: 30, quando: 'curva', camera: 0 }, -.2, 0, 1.65), semajuda: c({ lugar: 1, semente: 5, de: 12, quando: 'desliza', camera: 1 }, 0, .2, 1.55), perfeita: c({ lugar: 2, semente: 4, de: 34, camera: 0, quando: 'curva' }, -.12, 0, 1.4) };
  })() },
  'kart-dos-bichos': { abrir: abrirKart, cenas: (() => {
    const c = (cena, ...foto) => [cenaDoKart, [cena, foto]];
    return { turbos: c({ bicho: 0, semente: 4, de: 8, quando: 'derrapa' }, 0, 0, 1, [2.6, 5, 1.7, .8]), acertos: c({ percurso: 2, bicho: 2, semente: 9, de: 12, quando: 'acertou', mais: 14 }, 0, 0, 1, [Math.PI, 5.5, 2.4, 1]), podio: c({ percurso: 1, ceu: 1, bicho: 3, semente: 5, de: 12, juntos: true }, 0, 0, 1, [.4, 5.4, 1.7, .9]),
      largada: c({ bicho: 5, semente: 3, de: 0, mais: 24 }, 0, 0, 1, [2.75, 6, 2, 1.2]), vitoria: c({ bicho: 1, semente: 7, de: 60, quando: 'chegou', mais: 20 }, 0, 0, 1, [.3, 5, 1.5, 1]), ouro: c({ percurso: 3, ceu: 1, bicho: 6, semente: 6, de: 5, quando: 'superturbo' }, 0, 0, 1, [2.4, 5, 1.6, .8]),
      ileso: c({ percurso: 1, bicho: 4, semente: 8, de: 20, juntos: true }, 0, 0, 1, [-.5, 5.2, 1.6, .9]), semajuda: c({ bicho: 7, percurso: 2, semente: 5, de: 22, juntos: true }, 0, 0, 1, [.55, 4.8, 1.5, .9]) };
  })() },
  'manobras-na-neve': { abrir: (p, base) => descerNaNeve(p, base), cenas: (() => {
    // jeito: o que o dedo faz no ar
    const c = a => [([n, tempo, sem, d, quando, jeito, foto]) => {
      const j = __jogo; j.ir(n, tempo, sem, d); const q = j.partida(), perto = r => q.baloes.some(b => !b.pego && b.d > q.s.d + 5 && b.d < q.s.d + 11 && Math.hypot(b.x - q.s.x) < 3);
      const ok = { ar: () => q.noAr && q.s.airTime > .75, longe: () => q.noAr && q.s.airTime > 1.05, balao: () => !q.noAr && !q.volta && perto(), curva: () => !q.noAr && !q.volta && Math.abs(q.s.heading) > .3 && q.s.speed > 12, ja: () => true }[quando];
      for (let i = 0; i < 9000 && !q.acabou && !ok(); i++) q.passo(1 / 120, jeito ? (q.noAr ? { lado: jeito[0], frente: jeito[1], botao: q.s.airTime > .15 } : { lado: 0, frente: 0, botao: q.segundos % .7 < .45 }) : null);
      j.foto(...foto); j.foto(...foto); return `${q.s.d.toFixed(0)} m, ar ${q.s.airTime.toFixed(2)}`;
    }, a];
    return { volta: c([0, 0, 5, 300, 'ar', [1, 0], [0, 0, 3, 'drone']]), baloes: c([2, 0, 5, 200, 'balao', null, [0, .04, 1.9]]), manobras: c([2, 0, 5, 500, 'ar', [0, 0], [0, 0, 3, 'drone']]), mortal: c([2, 1, 3, 400, 'ar', [0, 1], [0, 0, 3, 'drone']]),
      limpo: c([1, 0, 5, 700, 'curva', null, [-.02, 0, 2.6, 'drone']]), ouro: c([2, 1, 5, 640, 'ja', null, [0, 0, 2]]), festa: c([2, 0, 8, 900, 'balao', null, [0, .04, 1.9]]), duplo: c([2, 0, 5, 900, 'longe', [0, 1], [0, 0, 3, 'drone']]) };
  })() },
  'axolote-na-tinta': { abrir: (p, base) => correrNaTinta(p, base), cenas: (() => {
    const c = a => [([sem, base, seg, quando, mais, foto]) => {
      const j = __jogo; j.ir(sem, base, seg); let q = j.partida(); const vem = (f, de, ate) => q.run.items.some(i => f(i) && i.s > q.run.s + de && i.s < q.run.s + ate); let l = [];
      const ok = { cristal: () => vem(i => i.kind === 'crystal', 2, 6), alvo: () => vem(i => i.species === 'glider', 6, 12), bicho: () => l.includes('bicho'), tinta: () => l.includes('tinta'), ja: () => true }[quando];
      for (let i = 0; i < 6000 && !q.acabou && !ok(); i++) { l = q.passo(1 / 60, null); if (i % 4 === 0 || ok()) j.desenhar(); } for (let i = 0; i < mais; i++) j.quadro(1 / 60);
      j.foto(...foto); j.foto(...foto); return `${q.run.s.toFixed(0)} m, ${q.mundo}, ${q.acabou ? q.motivo : ''}`;
    }, a];
    return { mundo: c([7, 150, 4, 'ja', 0, [0, .05, 1.2]]), cristais: c([7, 320, 3, 'cristal', 0, [0, .08, 1.5]]), bichos: c([7, 0, 3, 'bicho', 3, [0, .05, 1.5]]), planadores: c([5, 640, 3, 'alvo', 0, [0, .04, 1.5]]),
      mundos: c([7, 980, 7.6, 'ja', 0, [0, .03, 1.05]]), ouro: c([3, 1300, 4, 'ja', 0, [0, .04, 1.2]]), mira: c([9, 1700, 3, 'bicho', 3, [0, .05, 1.4]]), certos: c([4, 2100, 3, 'tinta', 8, [0, .05, 1.4]]) };
  })() },
  'samurai-saltador': { abrir: (p, base) => pular(p, base, { dia: 1 }), cenas: (() => {
    // [tipo de bambu ou numero, o que esperar, quadros a mais, camera]
    const c = a => [([onde, quando, mais, foto]) => {
      const j = __jogo, q = j.partida(), l = q.caminho.plats, alvo = typeof onde === 'number' ? onde : l.findIndex((b, i) => i > 3 && b.kind === onde);
      q.resta = 140; j.ir(Math.max(0, alvo - 2)); let ok = false; for (let i = 0; i < 2400 && !ok; i++) { const a = j.quadro(1 / 60), e = j.estado(); ok = quando === 'ar' ? e.situacao === 'air' && Math.abs(e.v.y) < 1.2 && e.pe >= alvo - 1 : quando === 'pe' ? e.pe >= alvo : a.includes(quando); }
      for (let i = 0; i < mais; i++) j.quadro(1 / 60); foto ? j.desenho.foto(...foto) : j.desenhar(); return `bambu ${j.estado().pe} de ${l.length}, ${ok}`;
    }, a];
    return { lanterna: c([1, 'lantern', 4, [2.5, .05, 5]]), cerca: c([1, 'gate', 4, [2.4, .05, 5.5]]), seguidos: c([14, 'ar', 0, [2.6, .08, 6.6]]), tambor: c(['drum', 'pe', 8, [2.5, .2, 6]]), fio: c([40, 'lantern', 4, [-2.5, .05, 5]]),
      panda: c(['panda', 'pe', 6, [2.6, .15, 5.5]]), ouro: c([70, 'ar', 0, [2.6, .06, 6]]), sino: c([106, 'win', 150, null]) };
  })() },
  'voo-na-costa': { abrir: (p, base) => voar(p, base, { seg: 1 }), cenas: (() => {
    const c = a => [async ([aviao, de, ceu, seg, quando, foto]) => {
      const j = __jogo; for (let k = 0; k < 400 && j.estado().aviao !== aviao; k++) { if (k % 10 === 0) j.trocar(1); await new Promise(ok => setTimeout(ok, 100)); } j.ir(de, ceu); const n = seg * 60;
      for (let i = 0; i < n; i++) j.quadro(1 / 60); if (quando === 'baixo') { const v = j.partida().voo; for (let i = 0; i < 40; i++) { v.y -= v.clearance - 14; v.pitch = v.bank = 0; j.quadro(1 / 60); } }
      j.foto(...foto); j.foto(...foto); const e = j.estado(); return `${e.aviao}, aro ${e.aro}, ${j.partida().voo.clearance.toFixed(0)} m do chao`;
    }, a];
    return { seis: c(['kestrel', 0, 'clear', 9, '', [0, 0, 0, 0, 1.4]]), centro: c(['kestrel', 9, 'gold', 6, '', [0, 0, 0, 0, 1.9]]), limpa: c(['kestrel', 3, 'clear', 6, '', [2.7, -.08, 0, .02, 1.8]]), baixo: c(['kestrel', 3, 'clear', 3, 'baixo', [.6, -.12, 0, .02, 1.5]]),
      percurso: c(['kestrel', 44, 'gold', 7, '', [0, -.02, 0, 0, 1.1]]), ouro: c(['kestrel', 12, 'gold', 6, '', [2.6, -.1, 0, .02, 1.8]]), mira: c(['kestrel', 48, 'haze', 5, '', [0, 0, 0, 0, 1.8]]), jato: c(['vector', 5, 'clear', 4, '', [.5, -.1, 0, .02, 1.6]]) };
  })() },
  'drift-na-serra': { async abrir(p, base) {
    await p.goto(base + '#manual=1'); await p.waitForFunction(() => window.__serra, null, { timeout: 60000 });
    await p.evaluate(() => { document.querySelectorAll('#hud,#tela,#toque').forEach(e => { e.style.visibility = 'hidden'; }); const j = __serra; document.getElementById('jogar').click(); for (let i = 0; i < 95; i++) j.avancar(1 / 30); });
  }, cenas: (() => {
    // [metro da volta, angulo minimo, quadros antes de poder parar, nitro, camera]
    const c = a => [([s, ang, ja, nitro, [giro, ...foto]]) => {
      const j = __serra; j.ir(s); for (let i = 0; i < 900; i++) { if (nitro) j.turbo(); j.robo(1 / 60, ang > 0); j.desenhar(1 / 60); const e = j.estado(); if (i > ja && (!ang || Math.abs(e.angulo) > ang && e.v > 10)) break; }
      const e = j.estado(); j.foto(giro * Math.sign(e.angulo || 1), ...foto); return `${e.s.toFixed(0)} m, ${e.angulo.toFixed(0)} graus`;
    }, a];
    return { volta: c([4, 0, 130, 0, [2.7, 9, 2.6, 1.4, 0]]), nitro: c([2560, 20, 20, 1, [2.7, 6, 1.5, .7, 0]]), combo: c([3420, 27, 20, 0, [2.5, 6.6, 1.5, .7, 0]]), ponte: c([1930, 0, 170, 0, [2.5, 9.5, 3, 1, 0]]),
      metros: c([600, 27, 20, 0, [.6, 6.6, 1.5, .8, 0]]), longa: c([3300, 24, 20, 0, [1.4, 7, 1.5, .8, 0]]), ouro: c([2560, 27, 60, 0, [.5, 6.2, 1.3, .8, 0]]), emendas: c([3420, 27, 40, 0, [-.6, 6.4, 1.4, .8, 0]]) };
  })() },
  'drift-no-lago': { async abrir(p, base) {
    await p.goto(base + '#direto=1'); await p.waitForFunction(() => window.__lago && document.getElementById('loading').hidden, null, { timeout: 90000 });
    await p.addStyleTag({ content: 'header,#lap-hud,#speedometer,#north,#pausar,#tela,#fim,#aviso{display:none!important}' });
  }, cenas: (() => {
    const c = a => [([s, ang, ja, [giro, ...foto]]) => {
      const j = __lago; dispatchEvent(new Event('resize')); j.ir(s); let e; for (let i = 0; i < 200; i++) { j.correr(.05, ang > 0); e = j.estado(); if (i > ja && (!ang || Math.abs(e.angulo) > ang && e.v > 9)) break; }
      j.foto(giro * Math.sign(e.angulo || 1), ...foto); return `${e.s.toFixed(0)} m, ${e.angulo.toFixed(0)} graus`;
    }, a];
    return { volta: c([4005, 0, 60, [-.5, .01, 8]]), angulo: c([3080, 28, 8, [-.75, .01, 12]]), combo: c([3245, 24, 12, [-.5, -.02, 10]]), alameda: c([3540, 12, 14, [-.5, .01, 8]]), limpa: c([3435, 0, 40, [-.6, .01, 8]]),
      ponte: c([1920, 0, 62, [-.6, .05, 2]]), ouro: c([2300, 24, 12, [-.5, 0, 10]]), triplo: c([3560, 14, 20, [.6, -.01, 12]]) };
  })() },
  'resgate-no-temporal': { async abrir(p, base) { await p.goto(base + '#manual'); await p.locator('#jogar').click({ timeout: 60000 }); await p.evaluate(() => { document.querySelectorAll('#hud,#tela,#toque').forEach(e => { e.style.visibility = 'hidden'; }); }); }, cenas: (() => {
    // Segue a mesma partida, uma cena depois da outra: [o que esperar, de onde olhar, giro, distancia, altura, mira]
    const c = a => [([quando, onde, giro, dist, alt, mira]) => {
      const j = __mar, ok = { cheio: () => j.estado().aBordo >= 4, farol: () => j.estado().salvos > 0 && j.estado().aBordo === 0, longe: () => j.botes().some(b => Math.hypot(b.x, b.z) > 200), bote: () => j.botes().some(b => { const e = j.estado(); return Math.hypot(b.x - e.x, b.z - e.z) < 34; }), ja: () => true }[quando];
      j.robo(1); for (let k = 0; k < 900 && !ok() && j.estado().fase === 'jogo'; k++) j.robo(.2); j.solo(); for (let i = 0; i < 20; i++) j.desenhar(1 / 30);
      const e = j.estado(), b = j.botes().sort((p, q) => onde === 'bote' ? Math.hypot(p.x - e.x, p.z - e.z) - Math.hypot(q.x - e.x, q.z - e.z) : Math.hypot(q.x, q.z) - Math.hypot(p.x, p.z))[0];
      if (onde === 'farol') j.foto(giro, dist, alt, 0, 0, mira); else if (onde !== 'barco') { const g = Math.atan2(b.x - e.x, b.z - e.z); j.foto(onde === 'bote' ? g + giro : giro, dist, alt, b.x, b.z, mira, true); } else j.foto(-e.rumo + giro, dist, alt, e.x, e.z, mira, true);
      return `${quando} ${ok()}, a bordo ${e.aBordo}, salvos ${e.salvos}, ${e.fase}`;
    }, a];
    return { triz: c(['bote', 'bote', .5, 9, 3.4, 1.2]), cheio: c(['cheio', 'barco', .5, 15, 6, 2]), primeiro: c(['farol', 'farol', .45, 84, 13, 13]), longe: c(['longe', 'longe', .8, 10, 3.2, 1.4]),
      ouro: c(['cheio', 'barco', 2.7, 17, 4, 4]), tarde: c(['farol', 'farol', 1.6, 70, 10, 14]), frota: c(['cheio', 'barco', -.7, 14, 7, 2]), cinco: c(['cheio', 'barco', 2.2, 20, 7, 4]) };
  })() },
  'desenhe-e-corra': { abrir: async () => {}, cenas: (() => {
    // [segundos de corrida, camera]; antes de cada uma, larga na pista daquele dia
    const c = (dia, seg, foto, papel) => [foto => { __jogo.foto(...foto); __andar(8); const e = __jogo.estado(); return `lugar ${e.lugar}`; }, foto, async (p, base) => { await largar(p, base, `dia=${dia}`); await limpar(p); await correr(p, seg); if (papel) await colarPapel(p, papel); }];
    return { traco: c(2, 4, [2.6, 9, 2.4, 0, 1.6], { x: 22, y: 24, largura: 300 }), passou: c(4, 5, [.12, 8.5, 2.6, .9, 1]), ponte: c(1, 1.5, [.15, 9, 2, 0, 2.4]), volta: c(6, 16, [1.4, 7, 1.2, 0, .7]),
      limpa: c(7, 12, [.3, 7, 2.2, 0, .9]), venceu: c(3, 24, [2.75, 8, 1.6, 0, .9]), ouro: c(8, 14, [2.2, 6.5, 1.3, 0, .7]), craque: c(11, 20, [-2.7, 7, 1.1, 0, .8]) };
  })() },
  'defenda-o-fogo': { abrir: async () => {}, cenas: (() => {
    // [semente (que escolhe o mapa), torres, monstros a chamar, ate onde o primeiro anda, zoom, no que mirar]
    const c = (mapa, ...a) => [([torres, vem, anda, zoom, mira]) => {
      const c = __cw; for (let i = 0; i < 330; i++) c.step(1 / 30); torres.forEach(([t, n], i) => { if (c.G.B.pads[i]) c.build(i, t, n); });
      for (let i = 0; i < 900; i++) c.step(1 / 30); vem.forEach(([m, n]) => { for (let i = 0; i < n; i++) c.spawnMonster(m, { hpMul: 60, s: (anda - .06) * c.G.B.L - i * 1.1 }); });
      const alvo = () => mira === 'torre' ? c.G.towers[0] : mira === 'meio' ? { x: 0, z: 0 } : mira === 'fogo' ? c.G.B.gate : c.G.mons.find(m => m.type === vem[0][0]); for (let i = 0; i < 2400 && !(c.G.mons.find(m => m.type === vem[0][0])?.prog > anda); i++) c.step(1 / 30);
      const m = alvo(); c.lock = [m.x, m.z, zoom]; for (let i = 0; i < 40; i++) { c.lock[0] = m.x; c.lock[1] = m.z; c.G.mons.forEach(m => { m.flash = 0; }); c.tick(1 / 60, i > 34); if (i === 20) c.G.towers.forEach(t => { t.cd = 9; }); } document.querySelectorAll('canvas').forEach((e, i) => { if (i) e.style.visibility = 'hidden'; });
      return `${c.G.mons.length} monstros, ${c.G.towers.length} torres, ${m.type ?? m.kind ?? ''} ${m.prog?.toFixed(2) ?? ''}`;
    }, a, async p => { await p.goto('about:blank'); await p.goto(pathToFileURL(join(raiz, 'jogos/defenda-o-fogo/dev.html')).href + `#seed=${mapa}&manual=1&noscale=1`); await p.waitForFunction(() => window.__cw, null, { timeout: 60000 }); await p.click('#jogar'); }];
    const leves = [['archer', 2], ['spire', 2], ['guard', 2], ['archer', 2], ['spire', 2]], quatro = [['archer', 1], ['bombard', 1], ['spire', 1], ['guard', 1], ['archer', 1], ['spire', 1]], fortes = quatro.map(([t]) => [t, 2]);
    return { torres: c(7, quatro, [['ghoul', 4]], .5, 1.7, 'meio'), chefe: c(5, leves, [['giant', 1]], .5, 4, 'monstro'), voadores: c(8, leves, [['gargoyle', 6]], .5, 4.6, 'monstro'), maximas: c(6, fortes, [['wolf', 5]], .5, 3.4, 'torre'),
      20: c(3, fortes, [['golem', 6]], .8, 2.2, 'fogo'), intacto: c(4, fortes, [['scarab', 5]], .5, 2.6, 'fogo'), chefes: c(7, leves, [['queen', 1], ['spider', 5]], .45, 4, 'monstro'), reinos: c(4, leves, [['king', 1], ['mummy', 3]], .5, 4, 'monstro') };
  })() },
};

const filtro = process.argv[2] ?? '', ids = CONQUISTAS.filter(c => c.jogo).map(c => c.id).filter(id => id.includes(filtro)); mkdirSync(pasta, { recursive: true });
/** Do PNG da tela para um webp pequeno. */
const encolher = (p, png) => p.evaluate(async ([b, l]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = l; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, l, l); return c.toDataURL('image/webp', .82).split(',')[1]; }, [png, FINAL]);
await Promise.all(Object.entries(JOGOS).map(async ([jogo, { abrir, cenas }]) => {
  const minhas = ids.filter(id => id.startsWith(jogo + '-')); if (!minhas.length) return;
  const { nav, base, fechar } = await abrirTeste(jogo);
  try {
    const p = await nav.newPage({ viewport: { width: LADO, height: LADO } }); p.on('pageerror', e => console.log(jogo, 'ERRO', e.message));
    await abrir(p, base);
    for (const id of minhas) {
      const cena = cenas[id.slice(jogo.length + 1)]; if (!cena) { console.log(id, 'SEM CENA'); continue; }
      try {
        await cena[2]?.(p, base);
        const diz = await p.evaluate(cena[0], cena[1]), w = Buffer.from(await encolher(p, (await p.screenshot()).toString('base64')), 'base64');
        writeFileSync(join(pasta, `${id}.webp`), w); console.log(id, `${Math.round(w.length / 1024)} KB`, diz ?? '');
      } catch (e) { console.log(id, 'FALHOU', e.message.split('\n').slice(0, 2).join(' ')); }
    }
  } finally { await fechar(); }
}));
