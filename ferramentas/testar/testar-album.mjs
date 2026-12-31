// Testa as regras de desafios, cartas e conquistas sem navegador.
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const guardado = new Map(); let quebrado = false;
globalThis.localStorage = { getItem: k => { if (quebrado) throw new Error('bloqueado'); return guardado.get(k) ?? null; }, setItem: (k, v) => { if (quebrado) throw new Error('bloqueado'); guardado.set(k, String(v)); } };
const A = await import('../../jogos/comum/album.ts');
const { IDS, REGRAS } = await import('../../jogos/cadastro.ts');
const FOGO = REGRAS['defenda-o-fogo'].nome, SERRA = REGRAS['drift-na-serra'].nome, LAGO = REGRAS['drift-no-lago'].nome, TEMPORAL = REGRAS['resgate-no-temporal'].nome, DESENHE = REGRAS['desenhe-e-corra'].nome, SAMURAI = REGRAS['samurai-saltador'].nome, VOO = REGRAS['voo-na-costa'].nome, AXOLOTE = REGRAS['axolote-na-tinta'].nome, BIKE = REGRAS['bike-na-ladeira'].nome, RASANTE = REGRAS['rasante-na-montanha'].nome, NEVE = REGRAS['manobras-na-neve'].nome, KART = REGRAS['kart-dos-bichos'].nome, RALI = REGRAS['rali-na-chuva'].nome, ROBOS = REGRAS['robos-no-subsolo'].nome, FAROL = REGRAS['do-lago-ao-farol'].nome, CANION = REGRAS['saltos-no-canion'].nome, DUELO = REGRAS['duelo-de-dragoes'].nome, ILHA = REGRAS['vida-na-ilha'].nome, PESCA = REGRAS['pesca-em-alto-mar'].nome, MOTO = REGRAS['moto-a-mil'].nome, MONSTRO = REGRAS['monstro-guloso'].nome, SINUCA = REGRAS['sinuca-do-caramelo'].nome, BASQUETE = REGRAS['basquete-no-terraco'].nome, GOLFE = REGRAS['golfe-das-capivaras'].nome, TRINCA = REGRAS['trinca-do-toto'].nome, PULA = REGRAS['pula-pula-nas-nuvens'].nome, SKATE = REGRAS['skate-no-expediente'].nome, PEDRA = REGRAS['pedra-no-rio'].nome, PINGUE = REGRAS['pingue-pongue-relampago'].nome, SAPO = REGRAS['sapo-estagiario'].nome, CATA = REGRAS['cata-certo'].nome, XADREZ = REGRAS['xadrez-de-caderno'].nome, REI = REGRAS['rei-cansado'].nome;
const { diaDeHoje: doServidor } = await import('../../servidor/ranking.ts');
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); }, raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const album = () => A.abrirGuardado(guardado.get('jogarena.album') ?? ''), D = 20819; // 1 de janeiro de 2027, dia da capivara
try {
  for (const h of ['2027-01-10T02:59:00Z', '2027-01-10T03:01:00Z']) exigir(A.diaDeHoje(Date.parse(h)) === doServidor(Date.parse(h)), 'o dia difere do servidor');
  for (const b of A.BICHOS) exigir(existsSync(join(raiz, 'public/img/cartas', b.id + '.svg')), `falta o desenho de ${b.id}`);
  exigir(new Set([...A.BICHOS, ...A.CONQUISTAS].map(c => c.id)).size === A.BICHOS.length + A.CONQUISTAS.length, 'ha cartas com o mesmo id');
  exigir(A.BICHOS.length === 31, 'o album do mes precisa de 31 bichos');
  for (const [d, x] of [[D, '202701 1 31'], [D + 30, '202701 31 31'], [D + 31, '202702 1 28'], [D - 1, '202612 31 31']]) { const t = A.dataDe(d); exigir(`${t.chave} ${t.diaDoMes} ${t.tamanho}` === x, `data errada: ${JSON.stringify(t)}`); }
  for (let d = D; d < D + 60; d++) {
    exigir(A.cartaDoDia(d) === A.BICHOS[new Date(d * 86400000).getUTCDate() - 1], 'a carta nao e a do dia do mes');
    for (const j of IDS) { const x = A.desafioDe(j, d); exigir(x.meta > 0 && x.largada >= 0 && x.largada < 1, `desafio de ${j} sem meta`); }
  }
  exigir(new Set([...Array(7)].map((_, i) => A.desafioDe('drift-na-serra', D + i).largada)).size === 7, 'as largadas da semana se repetem');

  // Perder nao da carta; vencer da, uma vez so. Partida livre nao conta para o dia.
  const meta = A.desafioDe('defenda-o-fogo', D).meta; let r = A.registrar('defenda-o-fogo', meta - 1, D);
  exigir(!r.venceu && !album().cartas.capivara && guardado.get('defenda-o-fogo.desafio') === `${D}:${meta - 1}`, 'perder deu carta');
  A.registrar('defenda-o-fogo', 1, D); exigir(guardado.get('defenda-o-fogo.desafio') === `${D}:${meta - 1}`, 'um resultado pior apagou o melhor');
  r = A.registrar('defenda-o-fogo', 4, null); exigir(!r.meta && !r.novas.length && !album().vencidos, 'a partida livre contou como desafio');
  r = A.registrar('defenda-o-fogo', meta, D); exigir(r.venceu && r.novas.join() === 'Capivara,Topei' && !album().cartas['defenda-o-fogo-20'], `cartas da primeira vitoria: ${r.novas}`);
  r = A.registrar('defenda-o-fogo', meta + 1, D); exigir(r.venceu && !r.novas.length && album().vencidos === 1, 'a mesma vitoria contou duas vezes');
  r = A.registrar('drift-na-serra', 7000, D); exigir(r.novas.join() === 'Dose dupla' && album().vencidos === 2, `segunda vitoria do dia: ${r.novas}`);

  // Dias seguidos: faltar recomeca a conta, mas nenhuma carta some.
  A.registrar('drift-na-serra', 7000, D + 1); r = A.registrar('drift-na-serra', 7000, D + 2); exigir(r.novas.includes('Três dias'), 'tres dias nao contaram');
  // Recuperar: a primeira vitoria do dia da a carta do dia; a segunda, o ultimo bicho que ficou para tras; as outras, nenhum.
  { const antes = Object.keys(album().cartas).length, faltou = A.BICHOS[8].nome; r = A.registrar('drift-na-serra', 7000, D + 9); exigir(r.novas.includes(A.BICHOS[9].nome) && Object.keys(album().cartas).length > antes && A.proximaCarta(album(), D + 9).nome === faltou, 'faltar tirou cartas ou escondeu a proxima');
    r = A.registrar('resgate-no-temporal', 9, D + 9); exigir(r.novas.includes(faltou), 'a segunda vitoria do dia nao recuperou');
    { const h = A.diaDeHoje(), m = (j, a, d) => { const x = A.metaDaPartida(j, a, d); return x && `${x.titulo} | ${x.texto}`; }, alvo = A.lerValor('resgate-no-temporal', A.desafioDe('resgate-no-temporal', h).meta);
      exigir(m('defenda-o-fogo', 0, 0) === null && m('defenda-o-fogo', 9, 0) === 'Passe da onda 9 | Você foi desafiado!' && m('drift-na-serra', 8123, 0) === 'Faça mais de 8.123 pontos | Você foi desafiado!' && m('resgate-no-temporal', 0, h) === `Resgate ${alvo} | Desafio de hoje: vale uma carta surpresa.` && m('drift-na-serra', 0, h - 1).endsWith('não dá mais carta.'), 'a meta da partida esta errada: ' + m('resgate-no-temporal', 0, h)); }
    exigir(A.cartasDeHoje(album(), D + 9).map(c => c.nome).join() === [faltou, A.BICHOS[9].nome].join() && !A.cartasDeHoje(album(), D + 10).length, 'as cartas de hoje estao erradas');
    exigir(A.cartasDeHoje({ meses: album().meses, hoje: { dia: D + 9, jogos: [], cartas: 'x' } }, D + 9).length === 1, 'sem a lista, falta a carta do dia'); r = A.registrar('resgate-no-temporal', 9, D + 9); exigir(!r.novas.length, 'a mesma vitoria recuperou duas vezes');
    { const bichos = A.contarMes(album().meses[A.dataDe(D + 9).chave]); A.registrar('drift-no-lago', 7000, D + 9); exigir(A.contarMes(album().meses[A.dataDe(D + 9).chave]) === bichos && A.proximaCarta(album(), D + 9) === null && A.proximaCarta(album(), D + 10) !== null, 'a terceira vitoria do dia recuperou outro bicho'); } }
  for (const i of [12, 20, 31]) r = A.registrar('drift-na-serra', 7000, D + i); exigir(r.novas.includes('Semana cheia'), 'sete dias com falta no meio nao contaram'); for (const i of [32, 33, 34]) A.registrar('drift-na-serra', 7000, D + i); exigir(album().cartas['desafio-10'], 'dez desafios nao contaram');

  // Um mes inteiro: so os dias que ja chegaram contam, e dois desafios por dia, em 16 dias, fecham o mes sem jogar todo dia.
  { guardado.set('jogarena.album', JSON.stringify({ cartas: { onca: D - 5 }, dias: [], vencidos: 0 })); exigir(A.temNoMes(album(), D - 5, 1) && !A.temNoMes(album(), D, 1), 'a carta antiga nao entrou no mes dela');
    const jogos = ['defenda-o-fogo', 'drift-na-serra', 'drift-no-lago', 'resgate-no-temporal'], ganhas = []; for (let d = D + 15; d < D + 31; d++) for (const j of jogos) ganhas.push(...A.registrar(j, 9999, d).novas);
    const t = album(); exigir(A.contarMes(t.meses['202701']) === 31 && ['mes-10', 'mes-20', 'mes-cheio', 'tripla'].every(c => t.cartas[c]) && A.proximaCarta({ ...t, hoje: { dia: 0, jogos: [] } }, D + 30) === null, `o mes nao fechou: ${JSON.stringify(t)}`);
    exigir(ganhas.includes('Onça-pintada (prata)') && A.brilho(3) === 'ouro' && A.brilho(6) === 'lendária' && A.brilho(1) === '', 'o brilho da segunda vez nao apareceu'); }
  // Avatar: cada peca aponta para uma carta que existe, toda conquista libera algo ou e de jogo, e lixo volta ao comeco.
  { const V = await import('../../jogos/comum/avatar.ts'), ids = new Set([...A.BICHOS, ...A.CONQUISTAS].map(c => c.id));
    for (const p of Object.values(V.PARTES)) { exigir(!p[0].carta && new Set(p.map(x => x.id)).size === p.length, 'peca inicial presa ou repetida'); for (const x of p) exigir(!x.carta || ids.has(x.carta), `peca sem carta: ${x.id}`); }
    for (const [parte, p] of Object.entries(V.PARTES)) if (parte !== 'bicho') for (const x of p) exigir(!x.carta || V.premioDe(x.carta), `a carta de ${x.id} nao diz o que libera`);
    // Justica: toda conquista da uma peca, e a lendaria de um jogo da tambem o personagem dele; e o que so sai no computador tem outro caminho, contado em desafios.
    for (const c of A.CONQUISTAS) exigir(Object.values(V.PARTES).flat().filter(x => x.carta === c.id).length === (c.jogo && c.nivel === 4 ? 2 : 1) && V.premioDe(c.id).includes(' e ') === !!(c.jogo && c.nivel === 4), `a conquista ${c.id} da pecas de mais ou de menos`);
    exigir(V.PERSONAGENS.length === IDS.length && V.PERSONAGENS.every(x => A.CONQUISTAS.find(c => c.id === x.carta)?.nivel === 4 && existsSync(join(raiz, 'public/img/personagens', `${x.id}.svg`))), 'falta personagem de algum jogo, ou ele nao sai da lendaria');
    // Carta aposentada continua valendo a peca que deu, e nao volta a ser oferecida.
    exigir(A.APOSENTADAS.every(id => !ids.has(id)) && Object.values(V.PARTES).flat().filter(x => x.antes).every(x => A.APOSENTADAS.includes(x.antes) && V.liberada(x, { cartas: { [x.antes]: 1 }, vencidos: 0 })), 'quem ja tinha a peca perdeu');
    for (const x of Object.values(V.PARTES).flat()) { const so = x.carta?.startsWith('drift-no-lago-'), nada = { cartas: {}, vencidos: 0 }; exigir(!!x.ou === !!so, `${x.id}: falta ou sobra o caminho sem computador`); exigir(V.liberada(x, nada) === !x.carta && (!x.ou || V.liberada(x, { cartas: {}, vencidos: x.ou }) && !V.liberada(x, { cartas: {}, vencidos: x.ou - 1 })) && (!x.carta || V.comoLiberar(x).length > 20), `${x.id} libera errado`); }
    for (const x of ['', null, 7, 'x.y.z', '<b>', 'a'.repeat(500)]) exigir(V.limparAvatar(x) === 'caramelo.uva.nada.papel', `avatar estranho: ${x}`); exigir(V.limparAvatar('onca.mar.coroa.ouro') === 'onca.mar.coroa.ouro', 'avatar bom mudou'); }

  // Conquistas: cada uma com desenho e nivel, todo jogo do facil ao lendario, e um valor maior nunca em nivel mais facil.
  { const doJogo = j => A.CONQUISTAS.filter(c => c.jogo === j);
    for (const c of A.CONQUISTAS) exigir(existsSync(join(raiz, 'public/img/conquistas', `${c.id}.${c.jogo ? 'webp' : 'svg'}`)) && A.NIVEIS[c.nivel] && c.valor > 0 && (c.jogo || c.mede), `conquista sem desenho, nivel ou alvo: ${c.id}`);
    for (const j of [...IDS, undefined]) { const l = doJogo(j); exigir(l.length >= 8 && (!j || l.filter(c => !c.mede).length === 1) && [1, 2, 3, 4].every(n => l.some(c => c.nivel === n)), `faltam niveis em ${j}`);
      for (const a of l) for (const b of l) exigir(!(a.mede === b.mede && a.valor < b.valor && a.nivel > b.nivel), `${a.id} e mais facil que ${b.id}, mas tem nivel maior`); }
    // Os feitos so contam para o jogo da partida, e o andamento nao inventa numero.
    guardado.clear(); guardado.set('jogarena.album', '{}'); r = A.registrar('drift-na-serra', 500, null, { volta: 1, combo: 2.5, metros: 999 }); exigir(r.novas.join() === 'Bandeirada', `feitos da serra: ${r.novas}`);
    r = A.registrar('drift-na-serra', 500, null, { volta: 1, combo: 3, metros: 1000, limpa: 9999, chefes: 9 }); exigir(r.novas.join() === 'Zigue-zague,Pneu fumegante', `feitos trocados de jogo: ${r.novas}`);
    r = A.registrar('drift-no-lago', 5000, null, { volta: 1, combo: 1, limpa: 3999 }); exigir(!r.novas.includes('Sem um arranhão') && r.novas.includes('Passeio no lago'), `lago: ${r.novas}`);
    r = A.registrar('defenda-o-fogo', 6, null, { chefes: 1, abates: 149, limpas: 5 }); exigir(r.novas.join() === 'Tombo de chefe,Lampião inteiro', `feitos do fogo: ${r.novas}`);
    exigir(!album().cartas.explorador, 'sem recorde guardado, tres jogos nao contam'); for (const [j, n] of [['drift-na-serra', 18000], ['resgate-no-temporal', 16], ['defenda-o-fogo', 20]]) guardado.set(`${j}.recorde`, String(n));
    exigir(A.conferirRecordes() && ['explorador', 'dono', 'drift-na-serra-ouro', 'resgate-no-temporal-ouro', 'defenda-o-fogo-20'].every(c => album().cartas[c]) && !album().cartas['resgate-no-temporal-cinco'] && !album().cartas['resgate-no-temporal-cheio'], 'os recordes nao deram as cartas de tres jogos');
    const g = { cartas: { 'desafio-1': 1 }, dias: [1, 2], vencidos: 9, hoje: { dia: 0, jogos: [] }, meses: {} }, perto = A.maisPerto(g, { 'defenda-o-fogo': 4, 'drift-no-lago': 3999 }, 3).map(x => x.c.id); exigir(perto.join() === 'desafio-10,explorador,dias-3' && !A.maisPerto(g, { 'drift-no-lago': 3999 }, 45, ['drift-no-lago']).some(x => x.c.jogo === 'drift-no-lago'), `as mais perto: ${perto}`);
    exigir(A.andamento(A.CONQUISTAS.find(c => c.id === 'drift-na-serra-combo'), g, {}) === null && A.maisPerto({ ...g, cartas: Object.fromEntries(A.CONQUISTAS.map(c => [c.id, 1])) }, {}, 3).length === 0, 'andamento inventado');
    exigir(A.fraseDoResultado('defenda-o-fogo', { novas: ['a', 'b', 'c', 'd', 'e'], meta: 0, venceu: false }) === 'Cartas novas: a, b, c e mais 2.', 'a lista de cartas novas ficou comprida');
    // No mar: barco cheio e entrega no fim do tempo, medidos pela propria regra do jogo.
    const { Resgate, LUGARES } = await import('../../jogos/resgate-no-temporal/src/resgate.ts'), m = new Resgate(7); m.aBordo = LUGARES; m.passo(.1, 0, 0); m.resta = 9; m.aBordo = 1; m.passo(.1, 0, 0); m.aBordo = 2; m.resta = 60; m.passo(.1, 0, 0); exigir(m.cheias === 1 && m.noFim === 1 && m.salvos === LUGARES + 3, `mar: ${m.cheias} ${m.noFim} ${m.salvos}`);
    guardado.clear(); }

  // Estrelas do dia e missoes: medem o que o jogo conta, ficam mais dificeis e so mudam o que deviam.
  { const M = await import('../../jogos/comum/missoes.ts'), { readFileSync } = await import('node:fs'), le = f => readFileSync(join(raiz, f), 'utf8');
    globalThis.document ??= { querySelector: () => null };
    for (const j of IDS) { const { craque, doDia, missoes } = M.PLANOS[j], codigo = j === 'defenda-o-fogo' ? le('jogos/defenda-o-fogo/src/63-partida.js') : le(`jogos/${j}/src/jogo.ts`);
      exigir(craque > Math.max(...REGRAS[j].metas) * 1.15 && craque < REGRAS[j].teto, `${j}: a terceira estrela esta perto demais da meta`);
      exigir(doDia.length >= 5 && missoes.length >= 10 && missoes.length <= 30 && new Set(missoes.map(m => m[2])).size === missoes.length, `${j}: faltam feitos ou missoes, ou ha missao repetida`);
      for (const [mede, valor, texto] of [...doDia, ...missoes]) { exigir(mede === 'pontos' || new RegExp(`\\b${mede}: `).test(codigo), `${j}: o jogo nao conta ${mede}`); exigir(valor > 0 && texto && !texto.endsWith('.'), `${j}: alvo sem texto: ${mede}`); }
      for (const [i, a] of missoes.entries()) for (const b of missoes.slice(i + 1)) exigir(a[0] !== b[0] || a[1] < b[1], `${j}: a missao "${b[2]}" vem depois de uma mais dificil`);
      exigir(new Set([0, 1, 2, 3, 4].map(d => M.estrelasDe(j, D + d)[1][2])).size === 5, `${j}: o feito do dia se repete na semana`); }
    guardado.clear(); const hoje = A.diaDeHoje(), alvos = M.estrelasDe('voo-na-costa', hoje), m = M.criarMissoes('voo-na-costa', hoje); m.comecar();
    exigir(m.ver(alvos[0][1] - 1, () => ({}), true) === '' && m.ver(alvos[0][1], () => ({}), true) === 'Desafio vencido! Continue!' && M.estrelasGanhas('voo-na-costa', hoje) === 1 && M.estrelasGanhas('voo-na-costa', hoje + 1) === 0, 'a primeira estrela nao e a meta do dia');
    exigir(m.ver(1, () => ({ [alvos[1][0]]: alvos[1][1] }), true).startsWith('Estrela! ') && m.ver(alvos[2][1], () => ({}), true) === 'Três estrelas!' && m.novas === 3, 'as estrelas nao somam em tentativas diferentes');
    const velho = M.criarMissoes('voo-na-costa', hoje - 1); velho.comecar(); exigir(velho.ver(9999, () => ({ centros: 99 }), true) === '' && M.estrelasGanhas('voo-na-costa', hoje) === 7, 'desafio de outro dia deu estrela');
    const livre = M.criarMissoes('samurai-saltador', 0); livre.comecar(); exigir(livre.ver(200, () => ({ sequencia: 99, lanternas: 99, sino: 1 }), true).startsWith('Missão cumprida!') && M.missoesFeitas('samurai-saltador') === 7, 'uma partida cumpriu mais que as tres missoes abertas');
    livre.comecar(); livre.ver(20, () => ({}), true); exigir(M.missoesFeitas('samurai-saltador') === 15 && M.abertas('samurai-saltador', 15).join() === '4,5,6', 'a missao seguinte nao abriu');
    guardado.set('samurai-saltador.missoes', 'x'); exigir(M.missoesFeitas('samurai-saltador') === 0, 'lixo guardado virou missao'); guardado.clear(); }

  // Recorde antigo vira carta; texto guardado estragado nao quebra; sem acesso ao aparelho, segue na memoria.
  guardado.set('drift-no-lago.recorde', '18000'); exigir(A.conferirRecordes() && album().cartas['drift-no-lago-ouro'] && !A.conferirRecordes(), 'o recorde antigo nao virou carta');
  for (const t of ['{', 'null', '[]', '7', '{"cartas":[],"dias":"x","hoje":3,"vencidos":"a"}', '{"hoje":{"dia":1}}']) { guardado.set('jogarena.album', t); exigir(A.registrar('defenda-o-fogo', 9, D).venceu, `quebrou com ${t}`); }
  quebrado = true; exigir(A.registrar('defenda-o-fogo', 9, D + 1).venceu, 'quebrou sem acesso ao aparelho'); quebrado = false;
  exigir(A.fraseDoResultado('defenda-o-fogo', { novas: [], meta: 0, venceu: false }) === '' && A.fraseDoResultado('drift-na-serra', { novas: [], meta: 4000, venceu: false }).includes('faça 4.000 pontos'), 'frase do resultado errada');
  exigir(decodeURIComponent(A.conviteDaPartida('drift-na-serra', 5000, D)).endsWith(`/jogar/drift-na-serra/#meta=5000&dia=${D}`), 'convite sem o dia');
  for (const j of IDS) { const hoje = A.diaDeHoje(), t = A.cartaNoConvite(j, hoje); exigir(t.includes(A.lerValor(j, A.desafioDe(j, hoje).meta)) && t.includes('uma carta surpresa') && !t.includes(A.cartaDoDia(hoje).nome) && !A.cartaNoConvite(j, hoje - 1) && !A.cartaNoConvite(j, 0), 'a carta no convite esta errada: ' + j + t); }
  exigir(A.fraseDoResultado('resgate-no-temporal', { novas: [], meta: 5, venceu: false }).includes('resgate 5 pescadores') && A.lerValor('resgate-no-temporal', 1) === '1 pescador' && decodeURIComponent(A.conviteDaPartida('resgate-no-temporal', 5, D)).endsWith(`#meta=5&dia=${D}`), 'textos do Resgate no Temporal errados');
  for (const [texto, nome] of [[A.conviteDaPartida('drift-na-serra', 9, D), SERRA], [A.conviteDaPartida('drift-no-lago', 9, D), LAGO], [A.conviteDaPartida('resgate-no-temporal', 5, D), TEMPORAL], [A.conviteDaPartida('desenhe-e-corra', 5000, D), DESENHE], [A.conviteDaPartida('samurai-saltador', 30, D), SAMURAI], [A.conviteDaPartida('voo-na-costa', 1500, D), VOO], [A.conviteDaPartida('axolote-na-tinta', 900, D), AXOLOTE], [A.conviteDaPartida('bike-na-ladeira', 3300, D), BIKE], [A.conviteDaPartida('rasante-na-montanha', 3300, D), RASANTE], [A.conviteDaPartida('moto-a-mil', 5200, D), MOTO], [A.conviteDaPartida('pesca-em-alto-mar', 430, D), PESCA], [A.conviteDaPartida('vida-na-ilha', 900, D), ILHA], [A.conviteDaPartida('duelo-de-dragoes', 4200, D), DUELO], [A.conviteDaPartida('saltos-no-canion', 6200, D), CANION], [A.conviteDaPartida('do-lago-ao-farol', 6200, D), FAROL], [A.conviteDaPartida('robos-no-subsolo', 5200, D), ROBOS], [A.conviteDaPartida('rali-na-chuva', 4300, D), RALI], [A.conviteDaPartida('kart-dos-bichos', 3100, D), KART], [A.conviteDaPartida('manobras-na-neve', 2700, D), NEVE], [A.conviteDaPartida('monstro-guloso', 900, D), MONSTRO], [A.conviteDaPartida('sinuca-do-caramelo', 700, D), SINUCA], [A.conviteDaPartida('basquete-no-terraco', 32, D), BASQUETE], [A.conviteDaPartida('golfe-das-capivaras', 410, D), GOLFE], [A.conviteDaPartida('trinca-do-toto', 12450, D), TRINCA], [A.conviteDaPartida('pula-pula-nas-nuvens', 2450, D), PULA], [A.conviteDaPartida('skate-no-expediente', 6200, D), SKATE], [A.conviteDaPartida('pedra-no-rio', 82, D), PEDRA], [A.conviteDaPartida('pingue-pongue-relampago', 2800, D), PINGUE], [A.conviteDaPartida('sapo-estagiario', 420, D), SAPO], [A.conviteDaPartida('cata-certo', 3880, D), CATA], [A.conviteDaPartida('xadrez-de-caderno', 1240, D), XADREZ], [A.conviteDaPartida('rei-cansado', 1420, D), REI], [A.conviteDoRanking('defenda-o-fogo', 1, 9, D), FOGO]]) exigir(decodeURIComponent(texto).includes(`no jogo ${nome}.`) || decodeURIComponent(texto).includes(`do jogo ${nome},`), `o convite nao diz ${nome}`);
  // As frases da volta, iguais no Drift na Serra e no Drift no Lago.
{
  const v = await import('../../jogos/comum/volta.ts'), frase = o => v.fraseDaVolta({ pontos: 5000, meta: 0, novo: false, parte: 1, terminou: true, ...o });
  const bate = (a, b) => { if (a !== b) throw new Error(`volta: ${a} em vez de ${b}`); };
  bate(v.medalha(3999), 'Nenhuma'); bate(v.medalha(4000), 'Bronze'); bate(v.faltaParaMedalha(9999), 'Falta 1 ponto para a medalha de prata.'); bate(v.faltaParaMedalha(18000), '');
  bate(v.porcento(.999), 99); bate(v.porcento(-.1), 0); bate(v.porcento(1, true), 100);
  bate(frase({}), 'Volta completa!'); bate(frase({ pontos: 18000 }), 'Volta de mestre!'); bate(frase({ novo: true, terminou: false, parte: .634 }), 'Novo recorde! Você fez 63% da volta, e os pontos valem.');
  bate(frase({ meta: 5000 }), 'Faltou 1 ponto para vencer o desafio. Tente de novo!'); bate(frase({ meta: 4000 }), 'Desafio vencido! Você passou os 4.000 pontos.');
  const a = v.criarAvisoDoTeto(480); bate(a(400), ''); bate(a(420), 'Falta 1 minuto para esta volta acabar'); bate(a(421), ''); a(1); bate(a(430), 'Falta 1 minuto para esta volta acabar');
}
console.log('ok  desafios e cartas');
} catch (e) { console.error('FALHOU: desafios e cartas:', e.message); process.exitCode = 1; }
