// Testa o servidor do ranking sem navegador: regras, trapaca, limites e apagar.
import { abrirBanco } from '../banco-local.mjs';
import { conferirNome, sortearApelidos } from '../../jogos/comum/apelidos.ts';
import { abrirCodigo, criarCodigo } from '../../servidor/codigos.ts';
import { chaves, contarJogada, verJogadas } from '../../servidor/jogadas.ts';
import { desafioDe } from '../../jogos/comum/album.ts';
import { apagarJogador, comecarPartida, diaDeHoje, enviarPontos, rede, resumo, tempoMinimo, verRanking } from '../../servidor/ranking.ts';

const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const relogio = Date.now; let agora = Date.parse('2027-01-10T15:00:00Z'); Date.now = () => agora;
const seg = n => { agora += n * 1000; };
let banco = abrirBanco();
async function pedir(fazer, corpo, { method = 'POST', ip = '1.1.1.1', cab = {}, env = { BANCO: banco, RANKING: 'ligado' }, url = '' } = {}) {
  const request = new Request('https://jogarena.pages.dev/api/x' + url, { method, headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, ...cab }, body: method === 'GET' ? undefined : typeof corpo === 'string' ? corpo : JSON.stringify(corpo) });
  const r = await fazer({ request, env }); return { status: r.status, ...(await r.json()) };
}
const cod = c => c.repeat(32), ver = async (aba = 'defenda-o-fogo', periodo = 'hoje', primeiros = '') => { const r = await pedir(verRanking, null, { method: 'GET', url: `?lista=${aba}&periodo=${periodo}&primeiros=${primeiros}` }); return { ...r, total: r.lista.length }; };
const comecar = jogo => pedir(comecarPartida, { jogo, semente: diaDeHoje(agora) });
async function jogar(quem, apelido, pontos, dura = 600, jogo = 'defenda-o-fogo') { const { partida } = await comecar(jogo); seg(dura); return pedir(enviarPontos, { partida, jogador: cod(quem), apelido, pontos }); }

try {
  // Sem banco: tudo responde "desligado", sem erro.
  for (const [f, m] of [[verRanking, 'GET'], [comecarPartida, 'POST'], [enviarPontos, 'POST'], [apagarJogador, 'DELETE'], [verJogadas, 'GET'], [contarJogada, 'POST']]) { const r = await pedir(f, {}, { method: m, env: {} }); exigir(r.status === 200 && r.ligado === false, 'sem banco deveria estar desligado'); }
  exigir(sortearApelidos(3000).every(a => conferirNome(a).nome === a), 'apelido sorteado foi recusado');
  for (const [a, n] of [['  Rei   do Drift ', 'Rei do Drift'], ['João 7', 'João 7'], ['Aviador', 'Aviador'], ['Temporada 7', 'Temporada 7'], ['Culinária', 'Culinária'], ['Computador', 'Computador'], ['Tatu Veloz 24', 'Tatu Veloz 24'], ...['Pica-Pau 7', 'Pikachu', 'Rei da Pista', 'Analista', 'Enviado', 'Macaco Louco', 'Duda', 'Kaká', 'Yasmin', 'Barbosa', 'Peru Frito', 'Anna Bia', 'Dona Cutia', 'Escolhido', 'Zapeador', 'Picanha', 'Bombeiro', 'Dragão Negro', 'Lula Gigante', 'Cumbuca', 'Sextou', 'Paulo', 'Rolando', 'Bundesliga', 'Lobo Branco', 'Pedra Rocha', 'Ana Veloz', 'Rei Leão 7', 'Torres de Fogo', 'Lucas 10'].map(x => [x, x])]) exigir(conferirNome(a).nome === n, `recusou o nome ${a}`);
  for (const a of ['Zé', 'x'.repeat(21), 'p0rra', 'caraaalho', 'C-u', 'm e r d a', 'eu p u t a', 'Karalho', 'V1ad0', 'puuuta', 'B0c3ta', 'mata viado', 'Nazista 7', 'Maconheiro', 'Kuzao', 'Pika 10', 'Fuuuck', 'Staff', 'Ana Silva', 'João Pedro Santos', 'Silva Neto', 'Pedro Rocha', 'Maria Souza 7', 'Lucas da Costa', 'Bia Lopes Dias', 'Insta da Bia', 'Zap Zap', 'Escola do Bairro', 'Rei do pcc', 'v1ado', 'Admin 1', 'Jogarena', '<b>oi', 'oi@x.com', 'Ana 2010', 'A 11987654321', '12 34', 'Rei 88', 'Р\u0430ulo', 'a\u202eb c', '', null, 7, ['Tatu']]) exigir(conferirNome(a).motivo, `aceitou o nome ${a}`);
  const tempos = { 5: 24, 10: 86, 15: 155, 20: 240 }; for (const [o, t] of Object.entries(tempos)) exigir(tempoMinimo(+o) < t * .75, `tempo minimo apertado na onda ${o}`);

  // Ordem: onda maior primeiro; no empate, quem chegou antes. Vale a melhor do dia.
  let r = await jogar('a', 'Tatu Veloz 42', 7); exigir(r.status === 201 && r.posicao === 1 && r.total === 1, 'primeira pontuacao: ' + JSON.stringify(r));
  r = await jogar('b', 'Boto Feliz 33', 7); exigir(r.posicao === 2, 'o empate deveria ficar com quem chegou antes');
  r = await jogar('b', 'Boto Feliz 33', 9); exigir(r.posicao === 1 && r.total === 2, 'a onda melhor nao subiu');
  r = await jogar('b', 'Boto Feliz 33', 3); exigir(r.pontos === 9 && r.posicao === 1, 'uma onda pior apagou a melhor');
  let v = await ver(); exigir(v.total === 2 && v.lista[0].apelido === 'Boto Feliz 33' && v.lista[1].pontos === 7 && !JSON.stringify(v).includes('jogador'), 'lista errada');

  // Nome ocupado nao gasta a partida.
  let p = (await comecar()).partida; seg(600);
  r = await pedir(enviarPontos, { partida: p, jogador: cod('c'), apelido: 'Tatu Veloz 42', onda: 5 }); exigir(r.status === 409 && r.erro.codigo === 'apelido-ocupado', 'aceitou nome repetido');
  r = await pedir(enviarPontos, { partida: p, jogador: cod('c'), apelido: 'Ema Legal 50', onda: 5 }); exigir(r.status === 201 && r.posicao === 3, 'o nome ocupado gastou a partida');
  r = await pedir(enviarPontos, { partida: p, jogador: cod('c'), apelido: 'Ema Legal 50', onda: 8 }); exigir(r.status === 409, 'a mesma partida valeu duas vezes');
  p = (await comecar()).partida; seg(600);
  const juntos = await Promise.all([1, 2, 3].map(() => pedir(enviarPontos, { partida: p, jogador: cod('c'), apelido: 'Ema Legal 50', onda: 6 }))); exigir(juntos.filter(x => x.status === 201).length === 1, 'envios juntos usaram a mesma partida');

  // Trapaca: rapido demais ou onda absurda some do ranking e nao apaga o que valia.
  r = await jogar('d', 'Quati Audaz 77', 30, 20); exigir(r.conferindo === true, 'pontuacao impossivel entrou');
  r = await jogar('b', 'Boto Feliz 33', 200, 3000); v = await ver(); exigir(v.lista[0].pontos === 9 && v.total === 3, 'a suspeita mexeu no ranking');
  r = await jogar('d', 'Quati Audaz 77', 4); exigir(r.conferindo === false && r.pontos === 4, 'a partida honesta depois da suspeita nao valeu');
  await banco.prepare("UPDATE perfis SET removida = 1 WHERE apelido = 'quati audaz 77'").run();
  r = await jogar('d', 'Quati Audaz 77', 12); exigir(r.conferindo === true && (await ver()).total === 3, 'pontuacao removida voltou');

  // Envios estranhos.
  const ok = { partida: cod('9'), jogador: cod('a'), apelido: 'Tatu Veloz 42', onda: 3 };
  for (const [corpo, st, op] of [[ok, 409], ['{', 400], ['[]', 400], [{ ...ok, onda: 1.5 }, 400], [{ ...ok, onda: '3' }, 400], [{ ...ok, onda: 1000000 }, 400], [{ ...ok, partida: "' OR 1=1" }, 400], [{ ...ok, apelido: 'Oi' }, 422], ['x'.repeat(2000), 413], [ok, 415, { cab: { 'content-type': 'text/plain' } }], [ok, 403, { cab: { origin: 'https://outro.site' } }]]) { r = await pedir(enviarPontos, corpo, op); exigir(r.status === st && r.erro?.mensagem, `esperava ${st}, veio ${r.status}`); }
  exigir((await pedir(comecarPartida, { semente: 77 })).status === 409, 'aceitou mapa de outro dia');

  // Apagar: so com o codigo certo.
  await pedir(apagarJogador, { jogador: cod('e') }, { method: 'DELETE' }); exigir((await ver()).total === 3, 'apagou pontos de outra pessoa');
  await pedir(apagarJogador, { jogador: cod('a') }, { method: 'DELETE' }); exigir((await ver()).total === 2, 'nao apagou');

  // Partida que atravessa a meia-noite conta no dia em que comecou. O ranking novo nasce vazio.
  agora = Date.parse('2027-01-11T02:50:00Z'); const dia = diaDeHoje(agora); p = (await comecar()).partida; seg(1200);
  r = await pedir(enviarPontos, { partida: p, jogador: cod('f'), apelido: 'Onça Firme 60', onda: 10 }); exigir(r.dia === dia && r.posicao === 1, 'a virada do dia perdeu a partida');
  exigir((await ver()).total === 0, 'o ranking nao zerou');
  const contar = async t => (await banco.prepare(`SELECT COUNT(*) n FROM ${t}`).first()).n;
  await comecar(); exigir((await contar('sais')) === 1, 'o sal de ontem continuou');
  seg(9 * 86400); await comecar(); exigir((await contar('rodadas')) === 1 && (await contar('perfis')) > 0 && (await contar('limites')) === 1, 'os dados vencidos nao foram apagados');
  // Limite por conexao, sem guardar o IP.
  let st; for (let i = 0; i < 601; i++) st = (await comecar()).status; exigir(st === 429, 'o limite nao segurou'); exigir((await pedir(comecarPartida, { semente: diaDeHoje(agora) }, { ip: '2.2.2.2' })).status === 201, 'o limite pegou outra conexao');
  exigir(!JSON.stringify((await banco.prepare('SELECT * FROM limites').all()).results).includes('1.1.1.1'), 'o IP foi guardado');
  // So o banco, sem RANKING: conta os jogos e apaga pontos, mas o ranking continua fechado.
  const soBanco = { env: { BANCO: abrirBanco() } };
  for (const [f, m, c] of [[verRanking, 'GET'], [comecarPartida, 'POST', { semente: diaDeHoje(agora) }], [enviarPontos, 'POST', ok]]) { const x = await pedir(f, c, { method: m, ...soBanco }); exigir(x.status === 200 && x.ligado === false, 'o ranking abriu sem RANKING=ligado'); }
  exigir((await pedir(contarJogada, { jogo: 'defenda-o-fogo' }, soBanco)).ligado && (await pedir(verJogadas, null, { method: 'GET', ...soBanco })).periodos.hoje[0].vezes === 1 && (await pedir(apagarJogador, { jogador: cod('a') }, { method: 'DELETE', ...soBanco })).ligado, 'so com o banco, os mais jogados ou o apagar nao funcionam');
  // Codigo curto: vai e volta, aceita minuscula e espaco, vence em um dia, some do banco e nao da para ficar chutando.
  { const eu = { recordes: { 'defenda-o-fogo': 12 }, cartas: { onca: diaDeHoje(agora) } }, c = await pedir(criarCodigo, { progresso: eu }, soBanco);
    exigir(c.status === 201 && /^[2-9A-Z]{6}$/.test(c.codigo), 'codigo errado: ' + JSON.stringify(c));
    const x = await pedir(abrirCodigo, { codigo: c.codigo.slice(0, 3).toLowerCase() + ' ' + c.codigo.slice(3) }, soBanco); exigir(x.progresso.recordes['defenda-o-fogo'] === 12 && x.progresso.cartas.onca, 'o codigo nao trouxe o progresso');
    exigir((await pedir(abrirCodigo, { codigo: c.codigo }, soBanco)).status === 404, 'o codigo abriu duas vezes');
    const d = await pedir(criarCodigo, { progresso: eu }, soBanco);
    exigir((await pedir(criarCodigo, { progresso: {} }, soBanco)).status === 400 && (await pedir(criarCodigo, {}, { env: {} })).ligado === false && (await pedir(abrirCodigo, {}, { env: {} })).ligado === false, 'codigo vazio ou sem banco');
    for (const t of ['ZZZZZZ', '', null, "' OR 1=1", 'x'.repeat(50)]) exigir((await pedir(abrirCodigo, { codigo: t }, soBanco)).status === 404, 'abriu um codigo inventado');
    let u; for (let i = 0; i < 61; i++) u = await pedir(abrirCodigo, { codigo: 'ZZZZZZ' }, { ...soBanco, ip: '9.9.9.9' }); exigir(u.status === 429, 'deu para chutar codigos sem limite');
    seg(86401); exigir((await pedir(abrirCodigo, { codigo: d.codigo }, soBanco)).status === 404, 'o codigo nao venceu'); exigir((await soBanco.env.BANCO.prepare('SELECT COUNT(*) n FROM codigos').first()).n === 0, 'o codigo vencido continuou no banco'); }
  // Avatar e nome: aparecem na lista, trocam sem melhorar a onda, e o que nao existe vira o inicial. Apagar tira os dois.
  { const antes = banco; banco = abrirBanco(); const env = { BANCO: banco, RANKING: 'ligado' }, eu = 'a'.repeat(32), um = async (apelido, avatar, onda) => { const { partida } = await pedir(comecarPartida, { semente: diaDeHoje(agora) }, { env }); seg(60); return pedir(enviarPontos, { partida, jogador: eu, apelido, onda, avatar }, { env }); }, lista = async () => (await pedir(verRanking, null, { method: 'GET', env, url: '?lista=defenda-o-fogo' })).lista;
    await um('Tatu Bom', 'onca.mar.coroa.ouro', 6); let l = await lista(); exigir(l[0].avatar === 'onca.mar.coroa.ouro', `avatar fora da lista: ${JSON.stringify(l)}`);
    await um('Tatu Melhor', '<script>', 3); l = await lista(); exigir(l.length === 1 && l[0].apelido === 'Tatu Melhor' && l[0].pontos === 6 && l[0].avatar === 'caramelo.uva.nada.papel', `troca de nome errada: ${JSON.stringify(l)}`);
    await pedir(apagarJogador, { jogador: eu }, { method: 'DELETE', env }); exigir((await banco.prepare('SELECT COUNT(*) n FROM perfis').first()).n === 0 && !(await lista()).length, 'o avatar ficou depois de apagar'); banco = antes; }
  // Um ranking por jogo e o geral: bater a meta vale 100, o dobro vale 200 e e o maximo por jogo. Um nome para todos.
  { const antes = banco; banco = abrirBanco(); const d = diaDeHoje(agora), m = j => desafioDe(j, d).meta;
    let r = await jogar('a', 'Ana Drift', m('drift-na-serra'), 200, 'drift-na-serra'); exigir(r.posicao === 1 && r.pontos === m('drift-na-serra') && r.geral.pontos === 100, 'drift-na-serra: ' + JSON.stringify(r));
    r = await jogar('b', 'Boto Mar', m('resgate-no-temporal') * 2, 200, 'resgate-no-temporal'); exigir(r.posicao === 1 && r.total === 1 && r.geral.posicao === 1 && r.geral.pontos === 200, 'mar bravo: ' + JSON.stringify(r));
    r = await jogar('a', 'Ana Veloz', m('drift-no-lago') * 5, 200, 'drift-no-lago'); exigir(r.geral.pontos === 300 && r.geral.posicao === 1 && r.geral.total === 2, 'o geral nao somou ou passou do maximo: ' + JSON.stringify(r));
    const g = await ver('geral'); exigir(g.lista[0].apelido === 'Ana Veloz' && g.lista[0].jogos === 2 && !('jogador' in g.lista[0]) && (await ver('drift-na-serra')).lista[0].apelido === 'Ana Veloz' && !(await ver()).total, 'listas trocadas: ' + JSON.stringify(g));
    exigir((await jogar('c', 'ana veloz', 5)).erro?.codigo === 'apelido-ocupado', 'o mesmo nome entrou por outro jogo'); exigir((await comecar('xadrez')).status === 400, 'aceitou jogo sem ranking');
    exigir((await jogar('c', 'Rapida', 59000, 60, 'drift-na-serra')).conferindo && (await jogar('c', 'Rapida', 41, 600, 'resgate-no-temporal')).conferindo && (await jogar('c', 'Rapida', 17, 60, 'resgate-no-temporal')).conferindo && (await jogar('c', 'Rapida', 10001, 120, 'desenhe-e-corra')).conferindo && (await jogar('c', 'Rapida', 7000, 40, 'desenhe-e-corra')).conferindo && (await jogar('c', 'Rapida', 151, 150, 'samurai-saltador')).conferindo && (await jogar('c', 'Rapida', 90, 60, 'samurai-saltador')).conferindo && (await jogar('c', 'Rapida', 2810, 150, 'voo-na-costa')).conferindo && (await jogar('c', 'Rapida', 2000, 30, 'voo-na-costa')).conferindo && (await jogar('c', 'Rapida', 10000, 400, 'axolote-na-tinta')).conferindo && (await jogar('c', 'Rapida', 1200, 20, 'axolote-na-tinta')).conferindo && (await jogar('c', 'Rapida', 6600, 200, 'bike-na-ladeira')).conferindo && (await jogar('c', 'Rapida', 4000, 40, 'bike-na-ladeira')).conferindo && (await jogar('c', 'Rapida', 7100, 230, 'rasante-na-montanha')).conferindo && (await jogar('c', 'Rapida', 4000, 70, 'rasante-na-montanha')).conferindo && (await jogar('c', 'Rapida', 8100, 90, 'manobras-na-neve')).conferindo && (await jogar('c', 'Rapida', 4000, 30, 'manobras-na-neve')).conferindo && (await jogar('c', 'Rapida', 9100, 150, 'kart-dos-bichos')).conferindo && (await jogar('c', 'Rapida', 4500, 40, 'kart-dos-bichos')).conferindo && (await jogar('c', 'Rapida', 8100, 150, 'rali-na-chuva')).conferindo && (await jogar('c', 'Rapida', 7000, 40, 'rali-na-chuva')).conferindo && (await jogar('c', 'Rapida', 400000, 3600, 'robos-no-subsolo')).conferindo && (await jogar('c', 'Rapida', 20000, 60, 'robos-no-subsolo')).conferindo && (await jogar('c', 'Rapida', 10100, 300, 'do-lago-ao-farol')).conferindo && (await jogar('c', 'Rapida', 9000, 50, 'do-lago-ao-farol')).conferindo && (await jogar('c', 'Rapida', 10100, 300, 'saltos-no-canion')).conferindo && (await jogar('c', 'Rapida', 9000, 40, 'saltos-no-canion')).conferindo && (await jogar('c', 'Rapida', 41000, 300, 'duelo-de-dragoes')).conferindo && (await jogar('c', 'Rapida', 15000, 40, 'duelo-de-dragoes')).conferindo && (await jogar('c', 'Rapida', 6500, 300, 'vida-na-ilha')).conferindo && (await jogar('c', 'Rapida', 3000, 40, 'vida-na-ilha')).conferindo && (await jogar('c', 'Rapida', 6500, 300, 'pesca-em-alto-mar')).conferindo && (await jogar('c', 'Rapida', 1500, 30, 'pesca-em-alto-mar')).conferindo && (await jogar('c', 'Rapida', 8100, 200, 'moto-a-mil')).conferindo && (await jogar('c', 'Rapida', 7900, 25, 'moto-a-mil')).conferindo && (await jogar('c', 'Rapida', 8100, 200, 'monstro-guloso')).conferindo && (await jogar('c', 'Rapida', 4000, 5, 'monstro-guloso')).conferindo, 'resultado impossivel entrou');
    exigir((await jogar('d', 'Craque', 24000, 150, 'drift-no-lago')).conferindo === false && (await jogar('d', 'Craque', 17, 170, 'resgate-no-temporal')).conferindo === false && (await jogar('d', 'Craque', 10000, 95, 'desenhe-e-corra')).conferindo === false && (await jogar('d', 'Craque', 1400, 45, 'desenhe-e-corra')).conferindo === false && (await jogar('d', 'Craque', 141, 116, 'samurai-saltador')).conferindo === false && (await jogar('d', 'Craque', 2770, 67, 'voo-na-costa')).conferindo === false && (await jogar('d', 'Craque', 1300, 45, 'axolote-na-tinta')).conferindo === false && (await jogar('d', 'Craque', 5800, 86, 'bike-na-ladeira')).conferindo === false && (await jogar('d', 'Craque', 5700, 165, 'rasante-na-montanha')).conferindo === false && (await jogar('d', 'Craque', 5600, 66, 'manobras-na-neve')).conferindo === false && (await jogar('d', 'Craque', 6500, 95, 'kart-dos-bichos')).conferindo === false && (await jogar('d', 'Craque', 7500, 95, 'rali-na-chuva')).conferindo === false && (await jogar('d', 'Craque', 9000, 150, 'robos-no-subsolo')).conferindo === false && (await jogar('d', 'Craque', 8000, 115, 'do-lago-ao-farol')).conferindo === false && (await jogar('d', 'Craque', 8000, 78, 'saltos-no-canion')).conferindo === false && (await jogar('d', 'Craque', 25000, 182, 'duelo-de-dragoes')).conferindo === false && (await jogar('d', 'Craque', 2200, 182, 'vida-na-ilha')).conferindo === false && (await jogar('d', 'Craque', 860, 242, 'pesca-em-alto-mar')).conferindo === false && (await jogar('d', 'Craque', 7900, 95, 'moto-a-mil')).conferindo === false && (await jogar('d', 'Craque', 4200, 30, 'monstro-guloso')).conferindo === false, 'barrou resultado possivel');
    await pedir(apagarJogador, { jogador: cod('a') }, { method: 'DELETE' }); exigir(!(await ver('drift-na-serra')).total && !(await ver('geral')).lista.some(l => l.apelido === 'Ana Veloz'), 'apagar deixou pontos em outro jogo'); banco = antes; }
  // Semana, mes e desde o comeco: nos jogos vale o melhor; no geral, a soma dos dias. Um ano sem enviar apaga tudo.
  { const antes = banco, era = agora; banco = abrirBanco(); const em = t => { agora = Date.parse(t); }, m = () => desafioDe('drift-na-serra', diaDeHoje(agora)).meta, val = async (l, p) => (await ver(l, p)).lista.map(x => `${x.apelido}:${x.pontos}`).join();
    em('2027-01-30T15:00:00Z'); await jogar('a', 'Ana', m() * 2, 200, 'drift-na-serra'); const melhor = m() * 2; // sabado
    em('2027-01-31T15:00:00Z'); await jogar('a', 'Ana', m(), 200, 'drift-na-serra'); await jogar('b', 'Bia', m() + 100, 200, 'drift-na-serra');
    exigir(await val('geral', 'semana') === 'Ana:300,Bia:' + Math.floor((m() + 100) * 100 / m()) && (await val('drift-na-serra', 'mes')).startsWith(`Ana:${melhor},`) && (await val('drift-na-serra', 'hoje')).startsWith('Bia:'), 'semana errada: ' + await val('geral', 'semana'));
    em('2027-02-01T15:00:00Z'); await jogar('a', 'Ana', m(), 200, 'drift-na-serra'); // segunda, mes novo
    exigir(await val('geral', 'semana') === 'Ana:100' && await val('geral', 'mes') === 'Ana:100' && (await val('geral', 'tudo')).startsWith('Ana:400,') && (await val('drift-na-serra', 'tudo')).startsWith(`Ana:${melhor},`), 'a virada da semana e do mes: ' + await val('geral', 'tudo'));
    exigir((await jogar('c', 'BIA', 5)).erro?.codigo === 'apelido-ocupado', 'o nome de ontem foi tomado'); exigir((await pedir(verRanking, null, { method: 'GET', url: '?periodo=ano' })).status === 400 && (await pedir(verRanking, null, { method: 'GET', url: '?lista=xadrez' })).status === 400, 'aceitou periodo que nao existe');
    exigir((await jogar('c', 'Caio', 61, 9000)).conferindo && !(await ver()).total, 'a suspeita entrou'); await banco.prepare("UPDATE resultados SET situacao = 'aceita' WHERE situacao = 'suspeita' AND jogador = (SELECT jogador FROM perfis WHERE apelido = 'Caio')").run(); exigir(await val('defenda-o-fogo', 'tudo') === 'Caio:61' && await val('defenda-o-fogo', 'hoje') === 'Caio:61', 'aceitar no painel nao pos nas listas');
    for (const [i, q] of [...'def9'].entries()) await jogar(q, 'Pessoa ' + 'ABCD'[i], 5); const v = await ver('defenda-o-fogo', 'hoje', 5); exigir(v.total === 5 && !v.mais, 'cinco primeiros: ' + JSON.stringify(v)); await jogar('8', 'Pessoa E', 5); exigir((await ver('defenda-o-fogo', 'hoje', 5)).mais, 'nao disse que ha mais gente');
    em('2028-01-31T15:00:00Z'); await jogar('b', 'Bia', 5); em('2028-02-05T15:00:00Z'); await comecar(); exigir((await val('geral', 'tudo')).startsWith('Bia:') && !(await val('geral', 'tudo')).includes('Ana') && (await banco.prepare('SELECT COUNT(*) n FROM resultados').first()).n === 2 && (await banco.prepare("SELECT COUNT(*) n FROM recordes WHERE periodo LIKE 'd%'").first()).n === 0, 'a limpeza de um ano errou: ' + await val('geral', 'tudo')); banco = antes; agora = era; }
  // Quem esta fora dos primeiros ve o proprio lugar e quanto falta. So com o codigo certo, e sem mostrar o codigo de ninguem.
  { const antes = banco; banco = abrirBanco(); for (const [q, n, o] of [['1', 'Uma', 20], ['2', 'Dois', 18], ['3', 'Tres', 16], ['4', 'Quatro', 14], ['5', 'Cinco', 12], ['6', 'Seis', 9], ['7', 'Sete', 9], ['8', 'Oito', 4]]) await jogar(q, n, o, 1200);
    const eu = async (q, n = 5, l = 'defenda-o-fogo') => (await pedir(verRanking, null, { method: 'GET', url: `?lista=${l}&primeiros=${n}`, cab: q ? { 'x-jogador': q } : {} })), diz = r => r.eu && [r.eu.apelido, r.eu.posicao, r.eu.pontos, r.eu.faltam].join();
    const r = await eu(cod('8')); exigir(diz(r) === 'Oito,8,4,6' && r.lista.length === 5 && r.mais && !/jogador|quando/.test(JSON.stringify(r)), 'a minha posicao: ' + JSON.stringify(r));
    exigir(diz(await eu(cod('7'))) === 'Sete,7,9,1' && diz(await eu(cod('6'))) === 'Seis,6,9,4', 'empate: ' + diz(await eu(cod('7'))) + ' ' + diz(await eu(cod('6'))));
    exigir((await eu(cod('8'), 5, 'geral')).eu?.posicao === 8, 'geral sem a minha posicao'); for (const q of [cod('5'), cod('9'), '', 'x', "' OR 1"]) exigir(!(await eu(q)).eu, `mostrou posicao para ${q}`); exigir(!(await eu(cod('8'), 10)).eu, 'repetiu quem ja esta na lista');
    await banco.prepare("UPDATE perfis SET removida = 1 WHERE apelido IN ('Dois', 'Oito')").run(); exigir(!(await eu(cod('8'))).eu && diz(await eu(cod('7'))) === 'Sete,6,9,1', 'contou quem foi retirado'); banco = antes; }
  // O banco que ja existia, so com o Defenda o Fogo: os pontos e as partidas abertas passam para o formato novo, uma vez so.
  { const antes = banco; banco = abrirBanco(); const d = diaDeHoje(agora), eu = await resumo('jogarena|' + cod('a'));
    for (const q of [`CREATE TABLE partidas (id TEXT PRIMARY KEY, dia INTEGER NOT NULL, inicio INTEGER NOT NULL, usada INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID`, `CREATE TABLE pontos (dia INTEGER NOT NULL, jogador TEXT NOT NULL, apelido TEXT NOT NULL, onda INTEGER NOT NULL CHECK (onda BETWEEN 1 AND 999), segundos INTEGER NOT NULL, quando INTEGER NOT NULL, situacao TEXT NOT NULL, PRIMARY KEY (dia, jogador)) WITHOUT ROWID`,
      `CREATE UNIQUE INDEX pontos_apelido ON pontos (dia, apelido)`, `CREATE TABLE aparencias (dia INTEGER NOT NULL, jogador TEXT NOT NULL, avatar TEXT NOT NULL, PRIMARY KEY (dia, jogador)) WITHOUT ROWID`,
      `INSERT INTO partidas VALUES ('${cod('5')}', ${d}, ${agora}, 0)`, `INSERT INTO pontos VALUES (${d}, '${eu}', 'Tatu Antigo', 9, 300, ${agora}, 'valida'), (${d}, 'x', 'Sem Avatar', 7, 300, ${agora}, 'valida'), (${d}, 'y', 'Retirado', 8, 300, ${agora}, 'removida')`, `INSERT INTO aparencias VALUES (${d}, '${eu}', 'onca.mar.coroa.ouro')`]) await banco.prepare(q).run();
    const v = await ver(); exigir(v.total === 2 && v.lista[0].apelido === 'Tatu Antigo' && v.lista[0].pontos === 9 && v.lista[0].avatar === 'onca.mar.coroa.ouro' && v.lista[1].avatar === 'caramelo.uva.nada.papel', 'os pontos antigos se perderam: ' + JSON.stringify(v));
    seg(600); const r = await pedir(enviarPontos, { partida: cod('5'), jogador: cod('a'), apelido: 'Tatu Antigo', onda: 12 }); exigir(r.status === 201 && r.pontos === 12 && (await ver()).total === 2, 'a partida aberta na troca se perdeu: ' + JSON.stringify(r));
    exigir((await banco.prepare('SELECT COUNT(*) n FROM pontos').first()).n === 0, 'os pontos antigos ficaram em dobro'); const g = await ver('geral', 'tudo'); exigir(g.lista[0].pontos === 200 || g.lista[0].pontos === Math.floor(1200 / desafioDe('defenda-o-fogo', d).meta), 'geral dos antigos: ' + JSON.stringify(g)); { const era = agora; seg(8 * 86400); await comecar(); exigir((await ver('geral', 'tudo')).lista.map(l => l.apelido).join() === 'Tatu Antigo', 'quem entrou com a regra antiga nao saiu em sete dias'); agora = era; } banco = antes; }
  // Os jogos ja tiveram outros codigos: ranking, contagem e contas guardados com eles passam para os de hoje.
  { const antes = banco; banco = abrirBanco(); const d = diaDeHoje(agora); await jogar('a', 'Tatu Antigo', 9);
    for (const q of [`UPDATE resultados SET jogo = 'brasa'`, `UPDATE recordes SET lista = 'brasa' WHERE lista = 'defenda-o-fogo'`, `INSERT INTO jogadas VALUES ('teste', 'mar-bravo', 4), ('teste', 'poeira', 2)`,
      `INSERT INTO contas VALUES ('c', '{"recordes":{"brasa":12,"mar-bravo":7},"cartas":{"cerejeira-prata":${d},"mar-bronze":${d}},"hoje":{"dia":${d},"jogos":["poeira"]},"avatar":"onca.mar.coroa.brasas"}', ${d})`]) await banco.prepare(q).run();
    const { preparar } = await import('../../servidor/banco.ts'), de = banco; await preparar({ prepare: s => de.prepare(s), batch: c => de.batch(c) });
    const v = await ver(), j = (await banco.prepare(`SELECT group_concat(jogo) x FROM (SELECT jogo FROM jogadas WHERE periodo = 'teste' ORDER BY jogo)`).first()).x, c = (await banco.prepare('SELECT progresso FROM contas').first()).progresso;
    exigir(v.total === 1 && v.lista[0].pontos === 9 && j === 'drift-na-serra,resgate-no-temporal', `codigos antigos no banco: ${JSON.stringify(v)} ${j}`);
    exigir(c === `{"recordes":{"defenda-o-fogo":12,"resgate-no-temporal":7},"cartas":{"drift-no-lago-prata":${d},"resgate-no-temporal-bronze":${d}},"hoje":{"dia":${d},"jogos":["drift-na-serra"]},"avatar":"onca.mar.coroa.brasas"}`, 'conta com codigos antigos: ' + c); banco = antes; }
  // Uma conexao nao enche o ranking: quarenta pessoas novas por dia. Quem ja entrou continua melhorando. Em IPv6, vale a casa inteira.
  { const antes = banco; banco = abrirBanco(); let ultimo; const env = { BANCO: banco, RANKING: 'ligado' }, um = async (i, ip) => { const { partida } = await pedir(comecarPartida, { semente: diaDeHoje(agora) }, { ip, env }); seg(30); return pedir(enviarPontos, { partida, jogador: i.toString(16).padStart(32, '0'), apelido: `Turma ${String.fromCharCode(65 + i % 26)}Z${String.fromCharCode(65 + Math.floor(i / 26))}`, onda: 3 }, { ip, env }); };
    for (let i = 0; i < 41; i++) ultimo = await um(i, `2001:db8:1:2::${(i + 1).toString(16)}`); const total = (await banco.prepare('SELECT COUNT(*) n FROM perfis').first()).n; exigir(ultimo.status === 429 && total === 40, `uma conexao pos ${total} nomes: ${JSON.stringify(ultimo)}`);
    exigir((await um(5, '2001:db8:1:2::9')).status === 201 && (await um(200, '2001:db8:1:3::9')).status === 201, 'barrou quem ja estava ou outra casa'); banco = antes; }
  // Resultado alto: quinze pessoas por conexao entram direto; as outras esperam conferencia. Quem ja entrou melhora, e resultado comum entra.
  { const antes = banco; banco = abrirBanco(); const meta = desafioDe('defenda-o-fogo', diaDeHoje(agora)).meta, alto = Math.ceil(meta * 1.5), nome = i => `Turma ${String.fromCharCode(65 + i % 26)}`, manda = async (i, pontos, ip) => { const { partida } = await pedir(comecarPartida, { semente: diaDeHoje(agora) }, { ip }); seg(600); return pedir(enviarPontos, { partida, jogador: (i + 1).toString(16).padStart(32, '0'), apelido: nome(i), pontos }, { ip }); };
    for (let i = 0; i < 15; i++) exigir((await manda(i, alto, '4.4.4.4')).conferindo === false, `o resultado alto ${i + 1} nao entrou`);
    exigir((await manda(15, alto, '4.4.4.4')).conferindo && (await manda(15, alto + 1, '4.4.4.4')).conferindo, 'uma conexao passou do teto de resultados altos');
    exigir((await manda(3, alto + 2, '4.4.4.4')).posicao === 1 && (await manda(16, meta, '4.4.4.4')).conferindo === false && (await manda(17, alto, '5.5.5.5')).conferindo === false, 'barrou quem ja entrou, resultado comum ou outra conexao');
    exigir((await ver()).total === 17, 'a lista contou quem espera conferencia'); banco = antes; }
  // Trocar de nome no ranking: cinco vezes por dia para cada pessoa. Repetir o nome nao conta, e no dia seguinte volta.
  { const antes = banco, era = agora; banco = abrirBanco(); const nomes = ['Tatu Um', 'Tatu Dois', 'Tatu Tres', 'Tatu Quatro', 'Tatu Cinco', 'Tatu Seis']; let r; for (const n of [nomes[0], ...nomes, nomes[5]]) { r = await jogar('a', n, 5); exigir(r.status === 201, `a troca para ${n} foi barrada: ${JSON.stringify(r)}`); }
    r = await jogar('a', 'Tatu Sete', 9); exigir(r.status === 429 && /5 vezes/.test(r.erro.mensagem) && (await ver()).lista[0].apelido === 'Tatu Seis', 'a sexta troca passou: ' + JSON.stringify(r));
    exigir((await jogar('a', 'Tatu Seis', 9)).status === 201 && (await jogar('b', 'Boto Novo', 5)).status === 201 && (await jogar('b', 'Boto Outro', 5)).status === 201, 'o limite de uma pessoa pegou outra, ou segurou os pontos'); seg(86400); exigir((await jogar('a', 'Tatu Sete', 5)).status === 201, 'o limite de trocas nao zerou no outro dia'); banco = antes; agora = era; }
  exigir(rede('1.2.3.4') === '1.2.3.4' && rede('2001:db8::1') === '2001:db8:0:0' && rede('2001:0db8:1:2:3:4:5:6') === '2001:db8:1:2', 'rede errada');
  // Mais jogados: soma por periodo no horario de Brasilia, com a semana comecando na segunda.
  const as = t => { agora = Date.parse(t); }, contar1 = (jogo, op) => pedir(contarJogada, { jogo }, op), total = async p => Object.fromEntries((await pedir(verJogadas, null, { method: 'GET' })).periodos[p].map(l => [l.jogo, l.vezes]));
  as('2026-12-28T02:59:00Z'); const domingo = chaves(diaDeHoje(agora)); as('2026-12-28T03:01:00Z'); const segunda = chaves(diaDeHoje(agora));
  exigir(domingo.semana !== segunda.semana && segunda.semana === `s${diaDeHoje(agora)}` && segunda.mes === 'm2026-12' && segunda.ano === 'a2026', 'a semana nao comecou na segunda');
  as('2026-12-31T20:00:00Z'); await contar1('defenda-o-fogo'); await contar1('defenda-o-fogo'); exigir((await contar1('drift-na-serra')).status === 201, 'nao contou'); exigir((await total('hoje'))['defenda-o-fogo'] === 2, 'contagem de hoje errada');
  as('2027-01-01T02:30:00Z'); exigir((await total('hoje'))['defenda-o-fogo'] === 2, 'o ano virou no horario errado');
  as('2027-01-01T15:00:00Z'); exigir(!(await total('hoje'))['defenda-o-fogo'] && !(await total('mes'))['defenda-o-fogo'] && !(await total('ano'))['defenda-o-fogo'] && (await total('semana'))['defenda-o-fogo'] === 2 && (await total('tudo'))['defenda-o-fogo'] === 2, 'os periodos nao viraram');
  await contar1('drift-na-serra'); await contar1('drift-na-serra'); const lista = (await pedir(verJogadas, null, { method: 'GET' })).periodos.tudo; exigir(lista[0].jogo === 'drift-na-serra' && lista[0].vezes === 3 && lista[1].vezes === 2, 'ordem errada');
  exigir((await banco.prepare("SELECT COUNT(*) n FROM jogadas WHERE periodo LIKE 'd%'").first()).n === 1, 'os dias passados nao foram apagados');
  for (const j of ['fuji', '', null, 3, ['defenda-o-fogo']]) exigir((await contar1(j)).status === 400, `contou o jogo ${j}`);
  exigir((await contar1('defenda-o-fogo', { cab: { origin: 'https://outro.com' } })).status === 403, 'contou de outro site');
  // Uma conexao soma ate 60 por dia em cada jogo; insistir nao da erro nem muda nada, e outro jogo tem a propria conta.
  const vezes = async jogo => (await banco.prepare("SELECT vezes FROM jogadas WHERE periodo = 'tudo' AND jogo = ?").bind(jogo).first())?.vezes ?? 0, tinha = await vezes('defenda-o-fogo'), tinhaLago = await vezes('drift-no-lago');
  for (let i = 0; i < 70; i++) exigir((await contar1('defenda-o-fogo', { ip: '3.3.3.3' })).ligado, 'a contagem cheia deu erro'); await contar1('drift-no-lago', { ip: '3.3.3.3' });
  exigir(await vezes('defenda-o-fogo') === tinha + 60 && await vezes('drift-no-lago') === tinhaLago + 1, `a conexao somou ${await vezes('defenda-o-fogo') - tinha}`);
  console.log('ok  servidor do ranking');
} catch (e) { console.error('FALHOU: servidor do ranking:', e.message); process.exitCode = 1; } finally { Date.now = relogio; }
