// Testa as regras de desafios, cartas e conquistas sem navegador.
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const guardado = new Map(); let quebrado = false;
globalThis.localStorage = { getItem: k => { if (quebrado) throw new Error('bloqueado'); return guardado.get(k) ?? null; }, setItem: (k, v) => { if (quebrado) throw new Error('bloqueado'); guardado.set(k, String(v)); } };
const A = await import('../jogos/album.ts');
const { diaDeHoje: doServidor } = await import('../servidor/ranking.ts');
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); }, raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const album = () => A.abrirGuardado(guardado.get('jogarena.album') ?? ''), D = 20819; // 1 de janeiro de 2027, dia da capivara
try {
  for (const h of ['2027-01-10T02:59:00Z', '2027-01-10T03:01:00Z']) exigir(A.diaDeHoje(Date.parse(h)) === doServidor(Date.parse(h)), 'o dia difere do servidor');
  for (const b of A.BICHOS) exigir(existsSync(join(raiz, 'public/img/cartas', b.id + '.svg')), `falta o desenho de ${b.id}`);
  exigir(new Set([...A.BICHOS, ...A.CONQUISTAS].map(c => c.id)).size === A.BICHOS.length + A.CONQUISTAS.length, 'ha cartas com o mesmo id');
  exigir(A.BICHOS.length === 31, 'o album do mes precisa de 31 bichos');
  for (const [d, x] of [[D, '202701 1 31'], [D + 30, '202701 31 31'], [D + 31, '202702 1 28'], [D - 1, '202612 31 31']]) { const t = A.dataDe(d); exigir(`${t.chave} ${t.diaDoMes} ${t.tamanho}` === x, `data errada: ${JSON.stringify(t)}`); }
  for (let d = D; d < D + 60; d++) {
    exigir(A.cartaDoDia(d) === A.BICHOS[new Date(d * 86400000).getUTCDate() - 1], 'a carta nao e a do dia do mes');
    for (const j of ['brasa', 'poeira', 'cerejeira', 'mar-bravo']) { const x = A.desafioDe(j, d); exigir(x.meta > 0 && x.largada >= 0 && x.largada < 1, `desafio de ${j} sem meta`); }
  }
  exigir(new Set([...Array(7)].map((_, i) => A.desafioDe('poeira', D + i).largada)).size === 7, 'as largadas da semana se repetem');

  // Perder nao da carta; vencer da, uma vez so. Partida livre nao conta para o dia.
  const meta = A.desafioDe('brasa', D).meta; let r = A.registrar('brasa', meta - 1, D);
  exigir(!r.venceu && !album().cartas.capivara && guardado.get('brasa.desafio') === `${D}:${meta - 1}`, 'perder deu carta');
  A.registrar('brasa', 1, D); exigir(guardado.get('brasa.desafio') === `${D}:${meta - 1}`, 'um resultado pior apagou o melhor');
  r = A.registrar('brasa', 4, null); exigir(!r.meta && !r.novas.length && !album().vencidos, 'a partida livre contou como desafio');
  r = A.registrar('brasa', meta, D); exigir(r.venceu && r.novas.join() === 'Capivara,Topei' && album().cartas['brasa-5'], `cartas da primeira vitoria: ${r.novas}`);
  r = A.registrar('brasa', meta + 1, D); exigir(r.venceu && !r.novas.length && album().vencidos === 1, 'a mesma vitoria contou duas vezes');
  r = A.registrar('poeira', 7000, D); exigir(r.novas.join() === 'Bronze na serra,Dose dupla' && album().vencidos === 2, `segunda vitoria do dia: ${r.novas}`);

  // Dias seguidos: faltar recomeca a conta, mas nenhuma carta some.
  A.registrar('poeira', 7000, D + 1); r = A.registrar('poeira', 7000, D + 2); exigir(r.novas.includes('Três dias'), 'tres dias nao contaram');
  // Recuperar: a primeira vitoria do dia da a carta do dia; cada outra, o ultimo bicho que ficou para tras.
  { const antes = Object.keys(album().cartas).length, faltou = A.BICHOS[8].nome; r = A.registrar('poeira', 7000, D + 9); exigir(r.novas.includes(A.BICHOS[9].nome) && Object.keys(album().cartas).length > antes && A.proximaCarta(album(), D + 9).nome === faltou, 'faltar tirou cartas ou escondeu a proxima');
    r = A.registrar('mar-bravo', 9, D + 9); exigir(r.novas.includes(faltou), 'a segunda vitoria do dia nao recuperou');
    { const h = A.diaDeHoje(), m = (j, a, d) => { const x = A.metaDaPartida(j, a, d); return x && `${x.titulo} | ${x.texto}`; }, alvo = A.lerValor('mar-bravo', A.desafioDe('mar-bravo', h).meta);
      exigir(m('brasa', 0, 0) === null && m('brasa', 9, 0) === 'Passe da onda 9 | Você foi desafiado!' && m('poeira', 8123, 0) === 'Faça mais de 8.123 pontos | Você foi desafiado!' && m('mar-bravo', 0, h) === `Resgate ${alvo} | Desafio de hoje. Vale a carta ${A.cartaDoDia(h).nome}.` && m('poeira', 0, h - 1).endsWith('não dá mais carta.'), 'a meta da partida esta errada: ' + m('mar-bravo', 0, h)); }
    exigir(A.cartasDeHoje(album(), D + 9).map(c => c.nome).join() === [faltou, A.BICHOS[9].nome].join() && !A.cartasDeHoje(album(), D + 10).length, 'as cartas de hoje estao erradas');
    exigir(A.cartasDeHoje({ meses: album().meses, hoje: { dia: D + 9, jogos: [], cartas: 'x' } }, D + 9).length === 1, 'sem a lista, falta a carta do dia'); r = A.registrar('mar-bravo', 9, D + 9); exigir(!r.novas.length, 'a mesma vitoria recuperou duas vezes'); }
  for (const i of [12, 20, 31]) r = A.registrar('poeira', 7000, D + i); exigir(r.novas.includes('Semana cheia'), 'sete dias com falta no meio nao contaram'); for (const i of [32, 33, 34]) A.registrar('poeira', 7000, D + i); exigir(album().cartas['desafio-10'], 'dez desafios nao contaram');

  // Um mes inteiro: so os dias que ja chegaram contam, e quatro desafios por dia fecham o mes sem jogar todo dia.
  { guardado.set('jogarena.album', JSON.stringify({ cartas: { onca: D - 5 }, dias: [], vencidos: 0 })); exigir(A.temNoMes(album(), D - 5, 1) && !A.temNoMes(album(), D, 1), 'a carta antiga nao entrou no mes dela');
    const jogos = ['brasa', 'poeira', 'cerejeira', 'mar-bravo'], ganhas = []; for (let d = D + 23; d < D + 31; d++) for (const j of jogos) ganhas.push(...A.registrar(j, 9999, d).novas);
    const t = album(); exigir(A.contarMes(t.meses['202701']) === 31 && ['mes-10', 'mes-20', 'mes-cheio', 'tripla'].every(c => t.cartas[c]) && A.proximaCarta(t, D + 30) === null, `o mes nao fechou: ${JSON.stringify(t)}`);
    exigir(ganhas.includes('Onça-pintada (prata)') && A.brilho(3) === 'ouro' && A.brilho(6) === 'lendária' && A.brilho(1) === '', 'o brilho da segunda vez nao apareceu'); }
  // Avatar: cada peca aponta para uma carta que existe, toda conquista libera algo ou e de jogo, e lixo volta ao comeco.
  { const V = await import('../jogos/avatar.ts'), ids = new Set([...A.BICHOS, ...A.CONQUISTAS].map(c => c.id));
    for (const p of Object.values(V.PARTES)) { exigir(!p[0].carta && new Set(p.map(x => x.id)).size === p.length, 'peca inicial presa ou repetida'); for (const x of p) exigir(!x.carta || ids.has(x.carta), `peca sem carta: ${x.id}`); }
    for (const c of A.CONQUISTAS) exigir(V.premioDe(c.id), `a conquista ${c.id} nao libera nada`);
    for (const x of ['', null, 7, 'x.y.z', '<b>', 'a'.repeat(500)]) exigir(V.limparAvatar(x) === 'caramelo.uva.nada.papel', `avatar estranho: ${x}`); exigir(V.limparAvatar('onca.mar.coroa.ouro') === 'onca.mar.coroa.ouro', 'avatar bom mudou'); }

  // Recorde antigo vira carta; texto guardado estragado nao quebra; sem acesso ao aparelho, segue na memoria.
  guardado.set('cerejeira.recorde', '12000'); exigir(A.conferirRecordes() && album().cartas['cerejeira-prata'] && !album().cartas['cerejeira-ouro'] && !A.conferirRecordes(), 'o recorde antigo nao virou carta');
  for (const t of ['{', 'null', '[]', '7', '{"cartas":[],"dias":"x","hoje":3,"vencidos":"a"}', '{"hoje":{"dia":1}}']) { guardado.set('jogarena.album', t); exigir(A.registrar('brasa', 9, D).venceu, `quebrou com ${t}`); }
  quebrado = true; exigir(A.registrar('brasa', 9, D + 1).venceu, 'quebrou sem acesso ao aparelho'); quebrado = false;
  exigir(A.fraseDoResultado('brasa', { novas: [], meta: 0, venceu: false }) === '' && A.fraseDoResultado('poeira', { novas: [], meta: 4000, venceu: false }).includes('faça 4.000 pontos'), 'frase do resultado errada');
  exigir(decodeURIComponent(A.conviteDaCorrida('poeira', 5000, D)).endsWith(`/jogar/poeira/#meta=5000&dia=${D}`), 'convite sem o dia');
  for (const j of ['brasa', 'poeira', 'cerejeira', 'mar-bravo']) { const hoje = A.diaDeHoje(), t = A.cartaNoConvite(j, hoje); exigir(t.includes(A.lerValor(j, A.desafioDe(j, hoje).meta)) && t.includes(A.cartaDoDia(hoje).nome) && !A.cartaNoConvite(j, hoje - 1) && !A.cartaNoConvite(j, 0), 'a carta no convite esta errada: ' + j + t); }
  exigir(A.fraseDoResultado('mar-bravo', { novas: [], meta: 5, venceu: false }).includes('resgate 5 pescadores') && A.lerValor('mar-bravo', 1) === '1 pescador' && decodeURIComponent(A.conviteDoMar(5, D)).endsWith(`#meta=5&dia=${D}`), 'textos do Mar Bravo errados');
  for (const [texto, nome] of [[A.conviteDaCorrida('poeira', 9, D), 'Drift na Serra'], [A.conviteDaCorrida('cerejeira', 9, D), 'Drift no Lago'], [A.conviteDoMar(5, D), 'Resgate no Temporal'], [A.conviteDoRanking('brasa', 1, 9, D), 'Defenda o Fogo']]) exigir(decodeURIComponent(texto).includes(`no jogo ${nome}.`) || decodeURIComponent(texto).includes(`do jogo ${nome},`), `o convite nao diz ${nome}`);
  // As frases da volta, iguais no Poeira e no Cerejeira Drift.
{
  const v = await import('../jogos/volta.ts'), frase = o => v.fraseDaVolta({ pontos: 5000, meta: 0, novo: false, parte: 1, terminou: true, ...o });
  const bate = (a, b) => { if (a !== b) throw new Error(`volta: ${a} em vez de ${b}`); };
  bate(v.medalha(3999), 'Nenhuma'); bate(v.medalha(4000), 'Bronze'); bate(v.faltaParaMedalha(9999), 'Falta 1 ponto para a medalha de prata.'); bate(v.faltaParaMedalha(18000), '');
  bate(v.porcento(.999), 99); bate(v.porcento(-.1), 0); bate(v.porcento(1, true), 100);
  bate(frase({}), 'Volta completa!'); bate(frase({ pontos: 18000 }), 'Volta de mestre!'); bate(frase({ novo: true, terminou: false, parte: .634 }), 'Novo recorde! Você fez 63% da volta, e os pontos valem.');
  bate(frase({ meta: 5000 }), 'Faltou 1 ponto para vencer o desafio. Tente de novo!'); bate(frase({ meta: 4000 }), 'Desafio vencido! Você passou os 4.000 pontos.');
  const a = v.criarAvisoDoTeto(480); bate(a(400), ''); bate(a(420), 'Falta 1 minuto para esta volta acabar'); bate(a(421), ''); a(1); bate(a(430), 'Falta 1 minuto para esta volta acabar');
}
console.log('ok  desafios e cartas');
} catch (e) { console.error('FALHOU: desafios e cartas:', e.message); process.exitCode = 1; }
