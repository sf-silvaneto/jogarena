// Testa o servidor do ranking sem navegador: regras, trapaca, limites e apagar.
import { abrirBanco } from './banco-local.mjs';
import { apelidoValido, sortearApelidos } from '../servidor/apelidos.ts';
import { apagarJogador, comecarPartida, diaDeHoje, enviarPontos, tempoMinimo, verRanking } from '../servidor/ranking.ts';

const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const relogio = Date.now; let agora = Date.parse('2027-01-10T15:00:00Z'); Date.now = () => agora;
const seg = n => { agora += n * 1000; };
let banco = abrirBanco();
async function pedir(fazer, corpo, { method = 'POST', ip = '1.1.1.1', cab = {}, env = { BANCO: banco } } = {}) {
  const request = new Request('https://jogarena.pages.dev/api/x', { method, headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, ...cab }, body: method === 'GET' ? undefined : typeof corpo === 'string' ? corpo : JSON.stringify(corpo) });
  const r = await fazer({ request, env }); return { status: r.status, ...(await r.json()) };
}
const cod = c => c.repeat(32), ver = () => pedir(verRanking, null, { method: 'GET' });
const comecar = () => pedir(comecarPartida, { semente: diaDeHoje(agora) });
async function jogar(quem, apelido, onda, dura = 600) { const { partida } = await comecar(); seg(dura); return pedir(enviarPontos, { partida, jogador: cod(quem), apelido, onda }); }

try {
  // Sem banco: tudo responde "desligado", sem erro.
  for (const [f, m] of [[verRanking, 'GET'], [comecarPartida, 'POST'], [enviarPontos, 'POST'], [apagarJogador, 'DELETE']]) { const r = await pedir(f, {}, { method: m, env: {} }); exigir(r.status === 200 && r.ligado === false, 'sem banco deveria estar desligado'); }
  exigir(sortearApelidos(3000).every(apelidoValido), 'apelido sorteado foi recusado');
  for (const a of ['Fulano', 'Tatu Veloz 24', 'Tatu Veloz 5', 'Tatu Veloz 420', 'tatu Veloz 42', 'Tatu Veloz 42 x', '<b>', '', null, 7, ['Tatu']]) exigir(!apelidoValido(a), `aceitou o apelido ${a}`);
  const tempos = { 5: 24, 10: 86, 15: 155, 20: 240 }; for (const [o, t] of Object.entries(tempos)) exigir(tempoMinimo(+o) < t * .75, `tempo minimo apertado na onda ${o}`);

  // Ordem: onda maior primeiro; no empate, quem chegou antes. Vale a melhor do dia.
  let r = await jogar('a', 'Tatu Veloz 42', 7); exigir(r.status === 201 && r.posicao === 1 && r.total === 1, 'primeira pontuacao: ' + JSON.stringify(r));
  r = await jogar('b', 'Boto Feliz 33', 7); exigir(r.posicao === 2, 'o empate deveria ficar com quem chegou antes');
  r = await jogar('b', 'Boto Feliz 33', 9); exigir(r.posicao === 1 && r.total === 2, 'a onda melhor nao subiu');
  r = await jogar('b', 'Boto Feliz 33', 3); exigir(r.onda === 9 && r.posicao === 1, 'uma onda pior apagou a melhor');
  let v = await ver(); exigir(v.total === 2 && v.lista[0].apelido === 'Boto Feliz 33' && v.lista[1].onda === 7 && !JSON.stringify(v).includes('jogador'), 'lista errada');

  // Nome ocupado nao gasta a partida.
  let p = (await comecar()).partida; seg(600);
  r = await pedir(enviarPontos, { partida: p, jogador: cod('c'), apelido: 'Tatu Veloz 42', onda: 5 }); exigir(r.status === 409 && r.erro.codigo === 'apelido-ocupado', 'aceitou nome repetido');
  r = await pedir(enviarPontos, { partida: p, jogador: cod('c'), apelido: 'Ema Legal 50', onda: 5 }); exigir(r.status === 201 && r.posicao === 3, 'o nome ocupado gastou a partida');
  r = await pedir(enviarPontos, { partida: p, jogador: cod('c'), apelido: 'Ema Legal 50', onda: 8 }); exigir(r.status === 409, 'a mesma partida valeu duas vezes');
  p = (await comecar()).partida; seg(600);
  const juntos = await Promise.all([1, 2, 3].map(() => pedir(enviarPontos, { partida: p, jogador: cod('c'), apelido: 'Ema Legal 50', onda: 6 }))); exigir(juntos.filter(x => x.status === 201).length === 1, 'envios juntos usaram a mesma partida');

  // Trapaca: rapido demais ou onda absurda some do ranking e nao apaga o que valia.
  r = await jogar('d', 'Quati Audaz 77', 30, 20); exigir(r.conferindo === true, 'pontuacao impossivel entrou');
  r = await jogar('b', 'Boto Feliz 33', 200, 3000); v = await ver(); exigir(v.lista[0].onda === 9 && v.total === 3, 'a suspeita mexeu no ranking');
  r = await jogar('d', 'Quati Audaz 77', 4); exigir(r.conferindo === false && r.onda === 4, 'a partida honesta depois da suspeita nao valeu');
  await banco.prepare("UPDATE pontos SET situacao = 'removida' WHERE apelido = 'Quati Audaz 77'").run();
  r = await jogar('d', 'Quati Audaz 77', 12); exigir(r.conferindo === true && (await ver()).total === 3, 'pontuacao removida voltou');

  // Envios estranhos.
  const ok = { partida: cod('9'), jogador: cod('a'), apelido: 'Tatu Veloz 42', onda: 3 };
  for (const [corpo, st, op] of [[ok, 409], ['{', 400], ['[]', 400], [{ ...ok, onda: 1.5 }, 400], [{ ...ok, onda: '3' }, 400], [{ ...ok, onda: 1000 }, 400], [{ ...ok, partida: "' OR 1=1" }, 400], [{ ...ok, apelido: 'Oi' }, 422], ['x'.repeat(2000), 413], [ok, 415, { cab: { 'content-type': 'text/plain' } }], [ok, 403, { cab: { origin: 'https://outro.site' } }]]) { r = await pedir(enviarPontos, corpo, op); exigir(r.status === st && r.erro?.mensagem, `esperava ${st}, veio ${r.status}`); }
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
  seg(9 * 86400); await comecar(); exigir((await contar('pontos')) === 0 && (await contar('partidas')) === 1 && (await contar('limites')) === 1, 'os dados vencidos nao foram apagados');
  // Limite por conexao, sem guardar o IP.
  let st; for (let i = 0; i < 601; i++) st = (await comecar()).status; exigir(st === 429, 'o limite nao segurou'); exigir((await pedir(comecarPartida, { semente: diaDeHoje(agora) }, { ip: '2.2.2.2' })).status === 201, 'o limite pegou outra conexao');
  exigir(!JSON.stringify((await banco.prepare('SELECT * FROM limites').all()).results).includes('1.1.1.1'), 'o IP foi guardado');
  console.log('ok  servidor do ranking');
} catch (e) { console.error('FALHOU: servidor do ranking:', e.message); process.exitCode = 1; } finally { Date.now = relogio; }
