// Testa as regras de desafios, cartas e conquistas sem navegador.
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const guardado = new Map(); let quebrado = false;
globalThis.localStorage = { getItem: k => { if (quebrado) throw new Error('bloqueado'); return guardado.get(k) ?? null; }, setItem: (k, v) => { if (quebrado) throw new Error('bloqueado'); guardado.set(k, String(v)); } };
const A = await import('../jogos/album.ts');
const { diaDeHoje: doServidor } = await import('../servidor/ranking.ts');
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); }, raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const album = () => A.abrirGuardado(guardado.get('jogarena.album') ?? ''), D = 20816; // um dia da capivara
try {
  for (const h of ['2027-01-10T02:59:00Z', '2027-01-10T03:01:00Z']) exigir(A.diaDeHoje(Date.parse(h)) === doServidor(Date.parse(h)), 'o dia difere do servidor');
  for (const b of A.BICHOS) exigir(existsSync(join(raiz, 'public/img/cartas', b.id + '.svg')), `falta o desenho de ${b.id}`);
  exigir(new Set([...A.BICHOS, ...A.CONQUISTAS].map(c => c.id)).size === A.BICHOS.length + A.CONQUISTAS.length, 'ha cartas com o mesmo id');
  for (let d = D; d < D + 60; d++) {
    exigir(A.cartaDoDia(d) === A.BICHOS[A.BICHOS.findIndex((_, i) => A.voltaEm(i, d) === 0)], 'a carta de hoje nao e a que volta hoje');
    exigir(A.voltaEm(3, d) >= 0 && A.cartaDoDia(d + A.voltaEm(3, d)) === A.BICHOS[3], 'o aviso de quando a carta volta esta errado');
    for (const j of ['brasa', 'poeira', 'cerejeira', 'mar-bravo']) { const x = A.desafioDe(j, d); exigir(x.meta > 0 && x.largada >= 0 && x.largada < 1, `desafio de ${j} sem meta`); }
  }
  exigir(new Set([...Array(7)].map((_, i) => A.desafioDe('poeira', D + i).largada)).size === 7, 'as largadas da semana se repetem');

  // Perder nao da carta; vencer da, uma vez so. Partida livre nao conta para o dia.
  const meta = A.desafioDe('brasa', D).meta; let r = A.registrar('brasa', meta - 1, D);
  exigir(!r.venceu && !album().cartas.capivara && guardado.get('brasa.desafio') === `${D}:${meta - 1}`, 'perder deu carta');
  A.registrar('brasa', 1, D); exigir(guardado.get('brasa.desafio') === `${D}:${meta - 1}`, 'um resultado pior apagou o melhor');
  r = A.registrar('brasa', 4, null); exigir(!r.meta && !r.novas.length && !album().vencidos, 'a partida livre contou como desafio');
  r = A.registrar('brasa', meta, D); exigir(r.venceu && r.novas.join() === 'Capivara,Fogo aceso,Topei', `cartas da primeira vitoria: ${r.novas}`);
  r = A.registrar('brasa', meta + 1, D); exigir(r.venceu && !r.novas.length && album().vencidos === 1, 'a mesma vitoria contou duas vezes');
  r = A.registrar('poeira', 7000, D); exigir(r.novas.join() === 'Bronze na serra,Dose dupla' && album().vencidos === 2, `segunda vitoria do dia: ${r.novas}`);

  // Dias seguidos: faltar recomeca a conta, mas nenhuma carta some.
  A.registrar('poeira', 7000, D + 1); r = A.registrar('poeira', 7000, D + 2); exigir(r.novas.includes('Três dias'), 'tres dias nao contaram');
  exigir(A.diasSeguidos(album().dias, D + 3) === 3 && A.diasSeguidos(album().dias, D + 4) === 0, 'conta de dias seguidos errada');
  const antes = Object.keys(album().cartas).length; A.registrar('poeira', 7000, D + 9); exigir(A.diasSeguidos(album().dias, D + 9) === 1 && Object.keys(album().cartas).length >= antes, 'faltar tirou cartas');
  for (const i of [12, 20, 31]) r = A.registrar('poeira', 7000, D + i); exigir(r.novas.includes('Semana cheia'), 'sete dias com falta no meio nao contaram'); for (const i of [32, 33, 34]) A.registrar('poeira', 7000, D + i); exigir(album().cartas['desafio-10'], 'dez desafios nao contaram');

  // Recorde antigo vira carta; texto guardado estragado nao quebra; sem acesso ao aparelho, segue na memoria.
  guardado.set('cerejeira.recorde', '12000'); exigir(A.conferirRecordes() && album().cartas['cerejeira-prata'] && !album().cartas['cerejeira-ouro'] && !A.conferirRecordes(), 'o recorde antigo nao virou carta');
  for (const t of ['{', 'null', '[]', '7', '{"cartas":[],"dias":"x","hoje":3,"vencidos":"a"}', '{"hoje":{"dia":1}}']) { guardado.set('jogarena.album', t); exigir(A.registrar('brasa', 9, D).venceu, `quebrou com ${t}`); }
  quebrado = true; exigir(A.registrar('brasa', 9, D + 1).venceu, 'quebrou sem acesso ao aparelho'); quebrado = false;
  exigir(A.fraseDoResultado('brasa', { novas: [], meta: 0, venceu: false }) === '' && A.fraseDoResultado('poeira', { novas: [], meta: 4000, venceu: false }).includes('faça 4.000 pontos'), 'frase do resultado errada');
  exigir(decodeURIComponent(A.conviteDaCorrida('poeira', 5000, D)).endsWith(`/jogar/poeira/#meta=5000&dia=${D}`), 'convite sem o dia');
  for (const j of ['brasa', 'poeira', 'cerejeira', 'mar-bravo']) { const hoje = A.diaDeHoje(), t = A.cartaNoConvite(j, hoje); exigir(t.includes(A.lerValor(j, A.desafioDe(j, hoje).meta)) && t.includes(A.cartaDoDia(hoje).nome) && !A.cartaNoConvite(j, hoje - 1) && !A.cartaNoConvite(j, 0), 'a carta no convite esta errada: ' + j + t); }
  exigir(A.fraseDoResultado('mar-bravo', { novas: [], meta: 5, venceu: false }).includes('resgate 5 pescadores') && A.lerValor('mar-bravo', 1) === '1 pescador' && decodeURIComponent(A.conviteDoMar(5, D)).endsWith(`#meta=5&dia=${D}`), 'textos do Mar Bravo errados');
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
