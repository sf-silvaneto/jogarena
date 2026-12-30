// O painel do dono: quem entra, o que cada acao muda e o que as pessoas veem no site. Primeiro so o servidor; depois, no navegador (precisa do Chrome).
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirBanco } from '../banco-local.mjs';
import { IDS, REGRAS } from '../../jogos/cadastro.ts';
import { diaDeHoje } from '../../jogos/comum/album.ts';
import { abrirPelaConta, entrar, entrarNoPainel, salvarConta, verConta, voltar } from '../../servidor/conta.ts';
import { contarErro, contarVisita, TETO_DE_GRAVACOES } from '../../servidor/contagem.ts';
import { contarJogada } from '../../servidor/jogadas.ts';
import { agirNoPainel, baixarPlanilha, verNomes, verNumeros, verPainel, verPessoas } from '../../servidor/painel.ts';
import { apagarJogador, comecarPartida, enviarPontos, verRanking } from '../../servidor/ranking.ts';
import { denunciar, verPresentes, verSite } from '../../servidor/site.ts';

const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const FOGO = 'defenda-o-fogo', SERRA = 'drift-na-serra', cod = c => c.repeat(32);

async function noServidor() {
  const banco = abrirBanco(), env = { BANCO: banco, RANKING: 'ligado', CONTAS: 'ligado', GOOGLE_ID: 'id', GOOGLE_SEGREDO: 's', DONO_EMAIL: ' Dono@Teste.local ' }, base = 'https://jogarena.pages.dev';
  const deVerdade = globalThis.fetch, relogio = Date.now; let agora = Date.parse('2027-01-10T15:00:00Z'), pessoa = {}; Date.now = () => agora;
  globalThis.fetch = async (_, o) => Response.json({ id_token: `x.${Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', aud: 'id', sub: '1', nonce: new URLSearchParams(o.body).get('code'), exp: agora / 1000 + 60, ...pessoa })).toString('base64url')}.x` });
  const crua = (f, metodo, caminho, corpo, { cookie = '', ip = '1.1.1.1', cab = {}, e = env } = {}) => f({ env: e, request: new Request(base + caminho, { method: metodo, headers: { cookie, 'cf-connecting-ip': ip, ...(metodo === 'GET' ? {} : { 'content-type': 'application/json' }), ...cab }, body: metodo === 'GET' ? undefined : JSON.stringify(corpo ?? {}) }) });
  const pedir = async (...a) => { const r = await crua(...a); return { status: r.status, ...(await r.json()) }; };
  const cookies = r => Object.fromEntries(r.headers.getSetCookie().map(c => [c.split('=')[0], c.split(';')[0]]));
  const login = async (dados, comeco = entrarNoPainel, e = env) => {
    pessoa = dados; const i = await crua(comeco, 'GET', '/api/painel/entrar', null, { e }), q = new URL(i.headers.get('location')).searchParams;
    const r = await crua(voltar, 'GET', `/api/conta/volta?state=${q.get('state')}&code=${q.get('nonce')}`, null, { cookie: cookies(i)['__Host-jogarena-ida'], e });
    return { q, r, para: r.headers.get('location'), cookie: cookies(r)['__Host-jogarena-painel'] ?? '', conta: cookies(r)['__Host-jogarena'] ?? '', aparelho: cookies(r)['__Host-jogarena-dono'] ?? '' };
  };
  const passar = s => { agora += s * 1000; };
  try {
    // So entra a conta do dono, com o e-mail confirmado pelo Google.
    const dono = { email: 'DONO@teste.local', email_verified: true };
    for (const [quem, d] of [['outro e-mail', { ...dono, email: 'outro@teste.local' }], ['e-mail nao confirmado', { ...dono, email_verified: false }], ['confirmado em texto', { ...dono, email_verified: 'false' }], ['sem e-mail', {}]]) { const x = await login(d); exigir(!x.cookie && x.para.endsWith('/painel/#entrou=nao'), `o painel abriu para ${quem}`); }
    for (const DONO_EMAIL of [undefined, '', '  ']) { const x = await login({ email: '', email_verified: true }, entrarNoPainel, { ...env, DONO_EMAIL }); exigir(!x.cookie, 'o painel abriu sem DONO_EMAIL'); }
    const l = await login(dono), cookie = l.cookie, sc = l.r.headers.getSetCookie().find(c => c.startsWith('__Host-jogarena-painel='));
    exigir(cookie && l.para.endsWith('/painel/') && l.q.get('scope') === 'openid email' && l.q.get('redirect_uri') === `${base}/api/conta/volta`, 'a entrada do dono falhou');
    exigir(/HttpOnly/.test(sc) && /Secure/.test(sc) && /SameSite=Strict/.test(sc), 'cookie do painel fraco');
    // A entrada comum do dono nao abre o painel, e a do painel nao cria conta de jogador.
    const comum = await login(dono, entrar); exigir(!comum.cookie && comum.conta && !(await pedir(verPainel, 'GET', '/api/painel', null, { cookie: comum.conta })).entrou, 'a conta comum abriu o painel');
    exigir(l.conta === '' && !(await pedir(verConta, 'GET', '/api/conta', null, { cookie })).entrou, 'o painel virou conta de jogador');
    const tabelas = (await banco.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all()).results; for (const { name } of tabelas) exigir(!/teste\.local/i.test(JSON.stringify((await banco.prepare(`SELECT * FROM ${name}`).all()).results)), `o e-mail ficou guardado em ${name}`);

    // Sem a entrada, nada responde e nada muda.
    for (const c of ['', comum.conta, '__Host-jogarena-painel=' + 'a'.repeat(32), "__Host-jogarena-painel=' OR 1=1"]) {
      const v = await pedir(verPainel, 'GET', '/api/painel', null, { cookie: c }); exigir(v.entrou === false && Object.keys(v).sort().join() === 'entrou,ligado,status', 'o painel mostrou dados a quem nao entrou');
      exigir((await pedir(verPessoas, 'GET', '/api/painel/pessoas?busca=', null, { cookie: c })).status === 401, 'a lista de pessoas abriu sem entrar');
      exigir((await pedir(agirNoPainel, 'POST', '/api/painel', { acao: 'ajustes', fora: [], manutencao: true }, { cookie: c })).status === 401, 'mudou o site sem entrar');
    }
    exigir((await crua(agirNoPainel, 'POST', '/api/painel', { acao: 'ajustes', fora: [], manutencao: true }, { cookie, cab: { origin: 'https://mau.com' } })).status >= 400, 'outro site mandou no painel');
    exigir(!(await pedir(verPainel, 'GET', '/api/painel', null, { cookie, e: { ...env, DONO_EMAIL: 'novo@teste.local' } })).entrou, 'trocar o dono nao derrubou o antigo');
    exigir((await pedir(verSite, 'GET', '/api/site')).manutencao === false, 'o site mudou sozinho');

    const agir = (corpo, e = {}) => pedir(agirNoPainel, 'POST', '/api/painel', corpo, { cookie, ...e }), site = () => pedir(verSite, 'GET', '/api/site');
    const comecar = jogo => pedir(comecarPartida, 'POST', '/api/partidas', { jogo, semente: diaDeHoje() });
    const jogar = async (c, apelido, pontos, dura = 900) => { const { partida } = await comecar(FOGO); passar(dura); return pedir(enviarPontos, 'POST', '/api/pontos', { partida, jogador: cod(c), apelido, pontos }); };
    const lista = async () => (await pedir(verRanking, 'GET', `/api/ranking?lista=${FOGO}&periodo=hoje`)).lista.map(x => `${x.apelido}:${x.pontos}`).join();

    // Jogos fora do ar e manutencao.
    let r = await agir({ acao: 'ajustes', fora: [FOGO, 'inventado'], manutencao: false, recado: '', aviso: '  Oi,\n turma! ' }); exigir(r.ajustes.fora.join() === FOGO && r.ajustes.aviso === 'Oi, turma!', `ajustes errados: ${JSON.stringify(r)}`);
    exigir((await site()).fora.join() === FOGO && (await comecar(FOGO)).status === 409 && (await comecar(SERRA)).status === 201, 'jogo fora do ar errado');
    exigir((await agir({ acao: 'ajustes', fora: IDS.filter(j => REGRAS[j].onde.celular) })).status === 400 && (await site()).fora.length === 1, 'deixou o celular sem jogo');
    await agir({ acao: 'ajustes', fora: [], manutencao: true, recado: 'Volto às 18h' }); r = await site(); exigir(r.manutencao && r.recado === 'Volto às 18h' && (await comecar(SERRA)).status === 409, 'manutencao errada');
    await agir({ acao: 'ajustes', fora: [], manutencao: false }); exigir((await comecar(FOGO)).status === 201, 'nao voltou da manutencao');

    // Denuncia: sem e-mail, uma por conexao, apelido e motivo por dia, e sem dizer quem mandou.
    await jogar('a', 'Tatu Veloz 42', 7); await jogar('b', 'Boto Feliz 33', 9);
    const den = (corpo, ip) => pedir(denunciar, 'POST', '/api/denuncias', corpo, { ip });
    exigir((await den({ apelido: 'Tatu Veloz 42', motivo: 'feio' })).status === 400 && (await den({ apelido: 'Ninguem 1', motivo: 'ofensa' })).status === 404, 'aceitou denuncia errada');
    for (const ip of ['1.1.1.1', '1.1.1.1', '2.2.2.2']) exigir((await den({ apelido: 'Tatu Veloz 42', motivo: 'ofensa' }, ip)).status === 201, 'a denuncia nao chegou');
    r = await pedir(verPainel, 'GET', '/api/painel', null, { cookie }); const tatu = r.denuncias[0]; exigir(r.denuncias.length === 1 && tatu.vezes === 2 && tatu.apelido === 'Tatu Veloz 42', `denuncias erradas: ${JSON.stringify(r.denuncias)}`);
    // Trocar o nome: o antigo nao volta, nem escrito de outro jeito.
    r = await agir({ acao: 'trocar-nome', quem: tatu.quem }); exigir(!r.denuncias.length && !(await lista()).includes('Tatu Veloz 42'), 'o nome nao trocou');
    for (const nome of ['Tatu Veloz 42', 'TATU veloz42']) exigir((await jogar('a', nome, 8)).status === 422, `o nome barrado voltou: ${nome}`);
    exigir((await jogar('a', 'Ema Legal 50', 8)).status === 201, 'quem teve o nome trocado nao joga mais');
    await agir({ acao: 'esconder', quem: tatu.quem }); exigir(await lista() === 'Boto Feliz 33:9', 'nao saiu do ranking'); await agir({ acao: 'mostrar', quem: tatu.quem }); exigir(await lista() === 'Boto Feliz 33:9,Ema Legal 50:8', 'nao voltou ao ranking');
    // Resultados: tirar e aceitar.
    r = await pedir(verPessoas, 'GET', '/api/painel/pessoas?busca=boto', null, { cookie }); exigir(r.pessoas.length === 1 && !(await pedir(verPessoas, 'GET', '/api/painel/pessoas?busca=%25', null, { cookie })).pessoas.length, 'busca errada');
    const boto = (await pedir(verPessoas, 'GET', `/api/painel/pessoas?quem=${r.pessoas[0].quem}`, null, { cookie })).resultados[0], qual = { quem: boto.quem, dia: boto.dia, jogo: boto.jogo };
    await agir({ acao: 'tirar', ...qual }); exigir(await lista() === 'Ema Legal 50:8', 'o resultado nao saiu'); await agir({ acao: 'aceitar', ...qual }); exigir(await lista() === 'Boto Feliz 33:9,Ema Legal 50:8', 'o resultado nao voltou');
    exigir((await jogar('c', 'Quati Audaz 77', 30, 20)).conferindo, 'o teste precisa de um resultado suspeito'); r = await pedir(verPainel, 'GET', '/api/painel', null, { cookie }); exigir(r.suspeitas.length === 1 && r.suspeitas[0].apelido === 'Quati Audaz 77', 'o suspeito nao chegou ao painel');

    // Presentes: para todos e para uma pessoa; cada um chega uma vez.
    const ver = async (c, desde = 0) => (await pedir(verPresentes, 'GET', `/api/presentes?desde=${desde}`, null, { cab: c ? { 'x-jogador': cod(c) } : {} })).presentes.map(p => p.carta).join();
    exigir((await agir({ acao: 'presentear', carta: 'nada' })).status === 400 && (await agir({ acao: 'presentear', carta: 'coruja', para: 'Ninguem 1' })).status === 404, 'presente errado passou');
    await agir({ acao: 'presentear', carta: 'coruja', recado: 'Feliz ano novo!' }); const antes = (await site()).presenteEm; passar(2); r = await agir({ acao: 'presentear', carta: `${FOGO}-20`, para: 'Boto Feliz 33' });
    exigir(antes > 0 && (await site()).presenteEm > antes && await ver('b') === `coruja,${FOGO}-20` && await ver('a') === 'coruja' && await ver('') === 'coruja' && await ver('b', antes) === `${FOGO}-20`, `os presentes foram para a pessoa errada ${JSON.stringify([antes,(await site()).presenteEm,await ver('b'),await ver('a'),await ver(''),await ver('b', antes)])}`);
    await agir({ acao: 'tirar-presente', id: r.presentes.find(p => !p.para).id }); exigir(await ver('a') === '', 'o presente cancelado ainda chega');
    // Apagar some com tudo da pessoa; a propria pessoa tambem consegue.
    await agir({ acao: 'apagar', quem: boto.quem }); exigir(await ver('b') === '' && await lista() === 'Ema Legal 50:8', 'apagar deixou sobras');
    await den({ apelido: 'Ema Legal 50', motivo: 'dados' }, '3.3.3.3'); await pedir(apagarJogador, 'DELETE', '/api/jogador', { jogador: cod('a') }); exigir((await banco.prepare('SELECT COUNT(*) n FROM denuncias').first()).n === 0, 'a denuncia ficou depois de a pessoa se apagar');
    exigir((await agir({ acao: 'explodir' })).status === 400, 'aceitou acao desconhecida');
    exigir(!(await banco.prepare("SELECT frase FROM historico WHERE frase LIKE '%Boto Feliz%' OR frase LIKE '%Ema Legal%'").all()).results.length, 'o apelido de quem se apagou ficou no historico');

    // Desfazer: cada acao volta ao que era, uma vez so.
    const painel = () => pedir(verPainel, 'GET', '/api/painel', null, { cookie }), ultimo = async () => (await painel()).historico[0], voltaAtras = async () => { const { id } = await ultimo(); return { id, ...(await agir({ acao: 'desfazer', id })) }; };
    await jogar('d', 'Arara Bonita 9', 9); await den({ apelido: 'Arara Bonita 9', motivo: 'ofensa' }, '4.4.4.4'); const arara = (await painel()).denuncias[0].quem;
    await agir({ acao: 'trocar-nome', quem: arara }); let d = await voltaAtras(); exigir(d.denuncias.length === 1 && d.denuncias[0].agora === 'Arara Bonita 9' && (await lista()).includes('Arara Bonita 9'), `desfazer a troca de nome errou: ${JSON.stringify(d.denuncias)}`);
    exigir((await agir({ acao: 'desfazer', id: d.id })).status === 409, 'desfez duas vezes'); exigir((await jogar('d', 'Arara Bonita 9', 10)).status === 201, 'o nome devolvido continuou barrado');
    for (const acao of ['esconder', 'resolver']) { await agir({ acao, quem: arara }); d = await voltaAtras(); exigir(d.denuncias.length === 1 && (await lista()).includes('Arara Bonita 9'), `desfazer ${acao} errou`); }
    await agir({ acao: 'ajustes', aviso: 'Oi' }); await agir({ acao: 'ajustes', fora: [FOGO] }); d = await voltaAtras(); exigir(d.ajustes.aviso === 'Oi' && !d.ajustes.fora.length, 'desfazer um ajuste mexeu em outro'); await agir({ acao: 'ajustes', aviso: '' });
    exigir((await agir({ acao: 'ajustes', aviso: '' })).historico[0].id === (await ultimo()).id && (await ultimo()).frase === 'Tirou o aviso', 'mudanca nenhuma entrou no historico');

    // Desfazer nao atropela o que veio depois, e mudancas ao mesmo tempo nao se perdem.
    await agir({ acao: 'ajustes', tirar: [FOGO] }); const doFogo = (await ultimo()).id; await agir({ acao: 'ajustes', tirar: [SERRA] }); d = await agir({ acao: 'desfazer', id: doFogo }); exigir(d.ajustes.fora.join() === SERRA, 'desfazer um jogo mexeu em outro'); await agir({ acao: 'ajustes', por: [SERRA] });
    await agir({ acao: 'ajustes', aviso: 'Primeiro' }); const primeiro = (await ultimo()).id; await agir({ acao: 'ajustes', aviso: 'Segundo' }); exigir((await agir({ acao: 'desfazer', id: primeiro })).status === 409 && (await painel()).ajustes.aviso === 'Segundo', 'desfazer apagou o que veio depois'); await agir({ acao: 'ajustes', aviso: '' });
    await Promise.all([agir({ acao: 'ajustes', aviso: 'Junto' }), agir({ acao: 'ajustes', destaque: FOGO }), agir({ acao: 'ajustes', tirar: [SERRA] })]); d = await painel(); exigir(d.ajustes.aviso === 'Junto' && d.ajustes.destaque === FOGO && d.ajustes.fora.join() === SERRA, 'mudancas ao mesmo tempo se perderam'); await agir({ acao: 'ajustes', aviso: '', destaque: '', por: [SERRA] });
    // Um resultado suspeito que saiu volta a esperar, sem entrar na lista; aceitar o que ja vale nao faz nada.
    { const v = await banco.prepare('SELECT jogador AS quem, dia, jogo FROM resultados WHERE jogador = ?').bind(arara).first(); await banco.prepare("UPDATE resultados SET situacao = 'suspeita' WHERE jogador = ?").bind(arara).run(); await banco.prepare('DELETE FROM recordes WHERE jogador = ?').bind(arara).run();
      const como = async () => (await banco.prepare('SELECT situacao FROM resultados WHERE jogador = ?').bind(arara).first()).situacao, na = async () => (await lista()).includes('Arara Bonita 9');
      await agir({ acao: 'tirar', ...v }); await voltaAtras(); exigir(await como() === 'suspeita' && !(await na()), 'desfazer pos um resultado suspeito na lista'); await agir({ acao: 'aceitar', ...v }); exigir(await como() === 'valida' && await na(), 'aceitar errou');
      const n = (await ultimo()).id; await agir({ acao: 'aceitar', ...v }); exigir((await ultimo()).id === n, 'aceitar o que ja vale entrou no historico'); await voltaAtras(); exigir(await como() === 'suspeita' && !(await na()), 'desfazer o aceite errou'); await agir({ acao: 'aceitar', ...v }); }

    // Palavras barradas: valem com acento, espaco e maiuscula, e o painel mostra quem ja tinha.
    exigir((await agir({ acao: 'barrar-palavra', texto: 'ar' })).status === 400, 'aceitou palavra curta demais'); await agir({ acao: 'barrar-palavra', texto: 'Aráva' }); await agir({ acao: 'barrar-palavra', texto: 'arara' });
    exigir((await jogar('e', 'A Rara Legal 7', 8)).status === 422, 'apelido com palavra barrada entrou'); let nomes = await pedir(verNomes, 'GET', '/api/painel/nomes', null, { cookie }); exigir(nomes.palavras.join() === 'arara,arava' && nomes.atingidos.map(x => x.apelido).join() === 'Arara Bonita 9', `palavras erradas: ${JSON.stringify(nomes)}`);
    await agir({ acao: 'liberar-palavra', texto: 'arara' }); exigir((await jogar('e', 'A Rara Legal 7', 8)).status === 201, 'a palavra liberada continuou barrada');

    // Agenda: muda sozinha na hora, nao aparece no site antes e o fim desfaz o comeco.
    const daqui = min => agora + min * 60_000; exigir((await agir({ acao: 'agendar', itens: [{ faz: 'aviso', texto: 'x', quando: agora - 1 }] })).status === 400 && (await agir({ acao: 'agendar', itens: [{ faz: 'tirar', quando: daqui(5) }] })).status === 400 && (await agir({ acao: 'agendar', itens: [{ faz: 'fechar', quando: daqui(9) }, { faz: 'abrir', quando: daqui(5) }] })).status === 400, 'agenda errada passou');
    await agir({ acao: 'agendar', itens: [{ faz: 'aviso', texto: 'Segredo de sexta', quando: daqui(10) }, { faz: 'sem-aviso', quando: daqui(20) }] }); await agir({ acao: 'agendar', itens: [{ faz: 'tirar', jogo: SERRA, quando: daqui(10) }] }); await agir({ acao: 'agendar', itens: [{ faz: 'destaque', jogo: FOGO, quando: daqui(10) }] });
    r = await site(); exigir(!r.aviso && !JSON.stringify(r).includes('Segredo') && !('agenda' in r), 'o site contou a agenda antes da hora');
    passar(601); r = await site(); exigir(r.aviso === 'Segredo de sexta' && r.fora.join() === SERRA && r.destaque === FOGO, `a agenda nao mudou o site: ${JSON.stringify(r)}`); passar(600); exigir((await site()).aviso === '' && (await painel()).ajustes.agenda.length === 0, 'o fim da agenda nao chegou');
    await agir({ acao: 'ajustes', fora: [], destaque: '' }); r = await site(); exigir(!r.aviso && !r.fora.length && !r.destaque, 'a agenda vencida voltou');
    for (const semSair of IDS.filter(j => REGRAS[j].onde.celular)) await agir({ acao: 'agendar', itens: [{ faz: 'tirar', jogo: semSair, quando: daqui(1) }] }); passar(61); r = await site(); exigir(IDS.some(j => REGRAS[j].onde.celular && !r.fora.includes(j)), 'a agenda deixou o celular sem jogo'); await agir({ acao: 'ajustes', fora: [] });

    // Ranking e login desligados, um de cada vez; o painel segue.
    await agir({ acao: 'ajustes', semRanking: true }); exigir((await comecar(FOGO)).ligado === false && (await pedir(verConta, 'GET', '/api/conta')).ligado, 'desligar o ranking errou'); await agir({ acao: 'ajustes', semRanking: false, semLogin: true });
    exigir((await comecar(FOGO)).status === 201 && (await pedir(verConta, 'GET', '/api/conta')).ligado === false && (await login(dono)).cookie, 'desligar o login errou'); { const x = await crua(entrar, 'GET', '/api/conta/entrar'); exigir(x.status === 200, 'o login desligado ainda leva ao Google'); } await agir({ acao: 'ajustes', semLogin: false });

    // Presente com data: chega na hora, nao atrasa os de agora e conta quem recebeu.
    await agir({ acao: 'presentear', carta: 'coruja', quando: daqui(60) }); await agir({ acao: 'presentear', carta: 'tatu' }); const visto = (await site()).presenteEm; exigir(visto <= agora && await ver('') === 'tatu', 'o presente agendado chegou antes ou atrasou o outro');
    passar(3601); exigir((await site()).presenteEm > visto && await ver('', visto) === 'coruja', 'o presente agendado nao chegou'); r = (await painel()).presentes; exigir(r.find(p => p.carta === 'coruja').receberam === 1 && r.find(p => p.carta === 'tatu').receberam === 1, `conta de quem recebeu errada: ${JSON.stringify(r)}`);

    // O botao do topo: a conta comum do dono abre o painel onde ele ja entrou pelo Google; em outro aparelho, a de outra pessoa e a de aparelho emprestado, nao.
    const conta = c => pedir(verConta, 'GET', '/api/conta', null, { cookie: c }), abrir = (c, e = {}) => crua(abrirPelaConta, 'POST', '/api/painel/abrir', {}, { cookie: c, ...e });
    const daqueleAparelho = `; ${l.aparelho}`, sozinha = (await login(dono, entrar)).conta; exigir(l.aparelho && (await conta(sozinha)).painel === 1 && (await abrir(sozinha)).status === 401 && !('pelaConta' in await pedir(verPainel, 'GET', '/api/painel', null, { cookie: sozinha })), 'a conta do dono abriu o painel em um aparelho novo');
    const minha = sozinha + daqueleAparelho; exigir((await pedir(verPainel, 'GET', '/api/painel', null, { cookie: minha })).pelaConta === true && !(await pedir(verPainel, 'GET', '/api/painel', null, { cookie: l.aparelho })).entrou && !(await pedir(verPainel, 'GET', '/api/painel', null, { cookie: l.aparelho.replace('-dono', '-painel') })).entrou, 'a marca do aparelho abriu o painel sozinha'); exigir((await conta(minha)).painel === 1 && (await pedir(salvarConta, 'PUT', '/api/conta', { progresso: {} }, { cookie: minha })).painel === 1, 'a conta do dono nao mostra o painel');
    { const x = await abrir(minha), novo = cookies(x)['__Host-jogarena-painel']; exigir(x.status === 200 && /SameSite=Strict/.test(x.headers.getSetCookie()[0]) && (await pedir(verPainel, 'GET', '/api/painel', null, { cookie: novo })).entrou, 'a conta do dono nao abriu o painel'); }
    const outra = (await login({ sub: '2' }, entrar)).conta + daqueleAparelho; exigir(!('painel' in await conta(outra)) && !('pelaConta' in await pedir(verPainel, 'GET', '/api/painel', null, { cookie: outra })) && (await abrir(outra)).status === 401 && (await abrir('')).status === 401, 'outra conta abriu o painel');
    pessoa = dono; const i = await crua(entrar, 'GET', '/api/conta/entrar?emprestado=1'), q = new URL(i.headers.get('location')).searchParams, emprestada = cookies(await crua(voltar, 'GET', `/api/conta/volta?state=${q.get('state')}&code=${q.get('nonce')}`, null, { cookie: cookies(i)['__Host-jogarena-ida'] }))['__Host-jogarena'] + daqueleAparelho;
    exigir((await conta(emprestada)).entrou && !('painel' in await conta(emprestada)) && (await abrir(emprestada)).status === 401, 'aparelho emprestado abriu o painel');
    exigir((await abrir(minha, { cab: { origin: 'https://mau.com' } })).status === 403 && (await abrir(minha, { e: { ...env, DONO_EMAIL: 'novo@teste.local' } })).status === 401, 'o painel abriu por outro site ou para o dono antigo');

    // Contagem: so somas, sem guardar nada de quem visitou, e so o que esta nas listas.
    for (const f of [verNumeros, verNomes, baixarPlanilha]) exigir((await crua(f, 'GET', '/api/painel/x?periodo=hoje&qual=ranking', null, { cookie: minha })).status === 401, `${f.name} abriu sem entrar no painel`);
    const comeco = Date.parse('2027-03-01T13:30:00Z'); agora = comeco; const c2 = (await login(dono)).cookie, UA = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36';
    const visita = (corpo, ip = '9.9.9.9') => pedir(contarVisita, 'POST', '/api/visitas', corpo, { ip, cab: { 'user-agent': UA } }), numeros = async p => pedir(verNumeros, 'GET', `/api/painel/numeros?periodo=${p}`, null, { cookie: c2 });
    exigir((await numeros('hoje')).total.visitas === 0 && (await numeros('sempre')).status === 400, 'numeros vazios errados');
    await visita({ pagina: '/', origem: 'whatsapp', nova: true }); await visita({ pagina: '/jogar/' + FOGO }); await visita({ pagina: '/inventada/nome-de-alguem', origem: 'maria@x.com' });
    r = await numeros('hoje'); exigir(r.total.visitas === 1 && r.total.pessoas === 1 && r.total.paginas === 3 && r.serie.length === 24 && r.serie[10].agora.visitas === 1 && r.serie[11].futuro && r.horas[10] === 1, `visitas erradas: ${JSON.stringify(r.total)}`);
    exigir(r.origens[0].item === 'whatsapp' && r.aparelhos[0].item === 'celular' && r.paginas.map(x => x.item).sort().join() === `/,/jogar/${FOGO}/,outra`, `detalhes errados: ${JSON.stringify([r.origens, r.aparelhos, r.paginas])}`);
    const erro = corpo => pedir(contarErro, 'POST', '/api/erros', corpo, { cab: { 'user-agent': UA } }); await erro({ pagina: `/jogar/${FOGO}/`, tipo: 'abrir', detalhe: 'TypeError jogo.js:1:20' }); await erro({ pagina: `/jogar/${FOGO}/`, tipo: 'abrir', detalhe: 'meu nome e Maria e moro na rua' }); exigir((await erro({ tipo: 'x' })).status === 400, 'erro desconhecido passou');
    r = (await pedir(verPainel, 'GET', '/api/painel', null, { cookie: c2 })).erros; exigir(r.length === 2 && r.some(e => e.detalhe === 'TypeError jogo.js:1:20' && e.aparelhos === 'Android com Chrome') && r.some(e => e.detalhe === ''), `erros errados: ${JSON.stringify(r)}`);
    exigir(!/Maria|maria@|nome-de-alguem|9\.9\.9\.9|Pixel/.test(JSON.stringify([(await banco.prepare('SELECT * FROM contagens').all()).results, (await banco.prepare('SELECT * FROM erros').all()).results, (await banco.prepare('SELECT * FROM limites').all()).results])), 'a contagem guardou o que nao devia');
    const jogada = corpo => pedir(contarJogada, 'POST', '/api/jogadas', corpo); await jogada({ jogo: FOGO }); await jogada({ jogo: FOGO, fim: true, segundos: 90, venceu: true }); exigir((await jogada({ jogo: FOGO, fim: true, segundos: -1 })).status === 400, 'tempo negativo passou'); await jogada({ jogo: SERRA, fim: true, segundos: 1e9 });
    r = await numeros('hoje'); { const f = r.jogos.find(j => j.jogo === FOGO), s = r.jogos.find(j => j.jogo === SERRA); exigir(f.comecou === 1 && f.terminou === 1 && f.venceu === 1 && f.segundos === 90 && s.segundos === 4 * 3600 && r.total.partidas === 1, `partidas erradas: ${JSON.stringify([f, s])}`); }
    // Dias depois: cada periodo soma o que cabe nele e compara ate a mesma hora.
    const por = (h, vezes) => banco.prepare("INSERT INTO contagens VALUES ('hora', ?, 'visitas', ?)").bind(Math.floor((h - 3 * 3_600_000) / 3_600_000), vezes).run(), DIA = 86_400_000;
    await por(comeco - 400 * DIA, 5); await por(comeco - 7 * DIA, 4); await por(comeco - 6 * DIA, 50); await por(comeco - 1 * DIA, 2); // 28 de fevereiro
    r = await numeros('7dias'); exigir(r.serie.length === 7 && r.total.visitas === 53 && r.compara && r.antes.visitas === 4, `7 dias errado: ${JSON.stringify([r.total, r.antes])}`);
    for (const [p, n, total] of [['30dias', 30, 57], ['12semanas', 12, 57], ['12meses', 12, 57], ['tudo', 15, 62]]) { r = await numeros(p); exigir(r.serie.length === n && r.total.visitas === total && r.serie.at(-1).agora.visitas === (p === '30dias' ? 1 : p === '12semanas' ? 1 : 1), `${p} errado: ${r.serie.length} ${JSON.stringify(r.total)} ${JSON.stringify(r.serie.at(-1))}`); }
    r = await numeros('hoje'); exigir(r.antes.visitas === 2 && r.serie[10].antes.visitas === 2, 'ontem errado');
    // Planilhas: abrem no Excel e nao viram formula.
    await banco.prepare("UPDATE perfis SET apelido = '=1+1;a' WHERE jogador = ?").bind(arara).run(); { const x = await crua(baixarPlanilha, 'GET', '/api/painel/planilha?qual=ranking', null, { cookie: c2 }), b = new Uint8Array(await x.arrayBuffer()), t = new TextDecoder().decode(b); exigir(b[0] === 0xef && b[1] === 0xbb && t.startsWith('data;jogo;') && t.includes(`;"'=1+1;a";`) && /attachment/.test(x.headers.get('content-disposition')), `planilha errada: ${t.slice(0, 200)}`); }
    for (const qual of ['visitas', 'paginas', 'jogos', 'erros']) { const x = await crua(baixarPlanilha, 'GET', `/api/painel/planilha?qual=${qual}`, null, { cookie: c2 }), t = await x.text(); exigir(x.status === 200 && t.split('\r\n').length > 2 && t.includes('2027-03-01'), `planilha ${qual} vazia`); } exigir((await crua(baixarPlanilha, 'GET', '/api/painel/planilha?qual=toString', null, { cookie: c2 })).status === 400, 'planilha inventada passou');
    // Muita visita nao pode gastar o banco que o ranking usa.
    await banco.prepare("UPDATE contagens SET vezes = ? WHERE tipo = 'hora' AND item = 'paginas' AND quando = (SELECT MAX(quando) FROM contagens WHERE tipo = 'hora')").bind(TETO_DE_GRAVACOES / 3).run(); passar(61); const total = (await numeros('hoje')).total.paginas; await visita({ pagina: '/' }, '8.8.8.8'); await jogada({ jogo: SERRA }); await erro({ tipo: 'parou' }); r = await numeros('hoje'); exigir(r.cheia && r.total.paginas === total && r.total.partidas === 1 && (await pedir(verPainel, 'GET', '/api/painel', null, { cookie: c2 })).erros.length === 2, 'passou do teto e continuou contando');
    agora = Date.parse('2027-01-10T20:00:00Z');

    // Sair e o prazo de 12 horas.
    const l2 = await login(dono); await agir({ acao: 'sair' }); exigir((await agir({ acao: 'resolver' })).status === 401 && (await pedir(verPainel, 'GET', '/api/painel', null, { cookie: l2.cookie })).entrou, 'sair errado');
    passar(12 * 3600 + 1); exigir(!(await pedir(verPainel, 'GET', '/api/painel', null, { cookie: l2.cookie })).entrou, 'a entrada do painel nao venceu');
  } finally { Date.now = relogio; globalThis.fetch = deVerdade; }
  console.log('ok  painel: servidor');
}

async function noNavegador() {
  const { chromium } = await import('playwright-core'), raiz = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), fotos = join(raiz, 'ferramentas', 'fotos'); mkdirSync(fotos, { recursive: true });
  const porta = 5211, base = `http://localhost:${porta}`, servidor = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', join(raiz, 'ferramentas', 'servidor.mjs')], { env: { ...process.env, PORT: String(porta) }, stdio: ['ignore', 'pipe', 'inherit'] });
  let nav; const erros = [];
  try {
    await new Promise((ok, nao) => { servidor.stdout.once('data', ok); servidor.once('exit', () => nao(new Error(`a porta ${porta} esta ocupada?`))); });
    nav = await chromium.launch({ channel: 'chrome' });
    const abrir = async viewport => { const c = await nav.newContext({ viewport, hasTouch: true }), p = await c.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', e => erros.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !m.text().startsWith('Failed to load')) erros.push(m.text()); }); return p; };
    // A contagem ignora navegador automatico; o de gente comum faz de conta que nao e um.
    const dono = await abrir({ width: 390, height: 844 }), gente = await abrir({ width: 1280, height: 800 });
    // O navegador repete /api/site por um minuto: aqui, cada visita pergunta de novo. Aberta duas vezes, para valer tambem o que ficou guardado.
    await gente.route('**/api/site', async rota => rota.fulfill({ response: await rota.fetch({ headers: { ...rota.request().headers(), 'cache-control': 'no-cache' } }) }));
    const visitar = async caminho => { const r = gente.waitForResponse('**/api/site'); await gente.goto(base + caminho); await r; };
    const daAba = nome => dono.locator('.abas button', { hasText: nome }).click(), certo = texto => dono.locator('.painel-do-dono .recado', { hasText: texto }).waitFor();
    const caber = async onde => {
      const x = await dono.evaluate(() => ({ sobra: document.documentElement.scrollWidth - innerWidth, pequenos: [...document.querySelectorAll('.painel-do-dono :is(button,select,textarea,input[type=text],input[type=datetime-local],label.marcar,a,summary)')].filter(e => e.checkVisibility() && e.getBoundingClientRect().height < 43.5).map(e => e.textContent.slice(0, 30)) }));
      exigir(x.sobra <= 0 && !x.pequenos.length, `${onde}: nao cabe ou tem alvo pequeno: ${JSON.stringify(x)}`); await dono.screenshot({ path: join(fotos, `painel-${onde}.png`), fullPage: true });
    };

    // Fechado, o painel so mostra a porta, e o codigo dele nem baixa.
    const baixou = []; dono.on('request', r => baixou.push(r.url()));
    await dono.goto(base + '/painel/'); await dono.getByRole('link', { name: 'Entrar com Google' }).waitFor(); await caber('porta');
    exigir(!baixou.some(u => u.includes('PainelDoDono')), 'o codigo do painel baixou antes de entrar');
    exigir(!(await dono.locator('.topo a, .rodape a').evaluateAll(l => l.map(a => a.getAttribute('href')))).includes('/painel/'), 'o site mostra o endereco do painel');

    // Uma pessoa entra no ranking e e denunciada pelo botao do ranking.
    await dono.evaluate(async ([jogo, dia]) => {
      const mandar = async (u, c) => (await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(c) })).json();
      const { partida } = await mandar('/api/partidas', { jogo, semente: dia }); await mandar('/api/pontos', { partida, jogador: 'b'.repeat(32), apelido: 'Boto Feliz 33', pontos: 1 });
    }, [FOGO, diaDeHoje()]);
    await visitar('/ranking/'); await gente.getByRole('button', { name: 'Denunciar um apelido' }).click();
    await gente.getByRole('button', { name: 'Enviar denúncia' }).click(); await gente.getByText('Escolha o apelido e o motivo.').waitFor();
    await gente.getByLabel('Qual apelido?').selectOption('Boto Feliz 33'); await gente.getByLabel('Ofende, ameaça ou discrimina').check(); await gente.locator('.denunciar').screenshot({ path: join(fotos, 'denunciar.png') });
    await gente.getByRole('button', { name: 'Enviar denúncia' }).click(); await gente.getByText('Uma pessoa vai olhar').waitFor();

    // O dono entra e troca o nome.
    await dono.getByRole('link', { name: 'Entrar com Google' }).click(); await dono.getByText('1 denúncia para olhar').click(); await dono.locator('.linhas', { hasText: 'Boto Feliz 33' }).waitFor(); await caber('denuncias');
    await dono.getByRole('button', { name: 'Trocar o nome' }).click(); await caber('certeza'); await dono.getByRole('button', { name: 'Sim' }).click(); await certo('Nome trocado'); await dono.getByText('Nenhuma denúncia').waitFor();
    // Desliga um jogo: sai de toda parte, e a pagina dele explica.
    await daAba('Jogos'); await caber('jogos'); await dono.locator('.chave', { hasText: REGRAS[FOGO].nome }).click(); await certo('saiu do ar');
    const some = async (caminho, seletor) => { await visitar(caminho); await gente.locator(seletor).first().waitFor(); await gente.waitForFunction(([s, n]) => ![...document.querySelectorAll(s)].some(e => e.textContent.includes(n)), [seletor, REGRAS[FOGO].nome]); };
    await some('/', '.figurinha'); await some('/ranking/', '.faixa button'); await some('/cartas/', 'main button');
    await visitar(`/jogos/${FOGO}/`); await gente.getByRole('heading', { name: 'Este jogo está fora do ar' }).waitFor(); await gente.screenshot({ path: join(fotos, 'jogo-fora.png') });
    await gente.goto(`${base}/jogar/${FOGO}/`); await gente.waitForURL(`**/jogos/${FOGO}/`);
    await visitar(`/jogos/${SERRA}/`); await gente.getByRole('heading', { level: 1 }).first().waitFor(); exigir(!await gente.locator('#fora-do-ar').count(), 'fechou o jogo errado');
    await dono.locator('.chave', { hasText: REGRAS[FOGO].nome }).click(); await certo('está no ar'); await visitar(`/jogos/${FOGO}/`); await gente.waitForFunction(() => !document.getElementById('fora-do-ar') && document.getElementById('raiz').checkVisibility());

    // Aviso, manutencao, a visita do dono com o site fechado e a volta.
    await daAba('Ajustes'); await caber('site'); await dono.getByLabel('Texto do aviso').fill('Jogo novo na sexta!'); await dono.getByRole('button', { name: 'Mostrar o aviso' }).click(); await certo('Aviso no ar');
    await visitar('/'); await gente.getByText('Jogo novo na sexta!').waitFor();
    await dono.getByLabel('O que a tela de manutenção diz').fill('Volto às 18h.'); await dono.getByRole('button', { name: 'Fechar para manutenção' }).click(); await dono.getByRole('button', { name: 'Sim' }).click(); await certo('Site em manutenção');
    exigir(await dono.getByLabel('Texto do aviso').inputValue() === 'Jogo novo na sexta!', 'fechar o site apagou o aviso');
    for (const c of ['/', '/cartas/', `/jogar/${SERRA}/`]) { await gente.goto(base + c); await gente.getByRole('heading', { name: 'Já voltamos!' }).waitFor(); await gente.getByText('Volto às 18h.').waitFor(); exigir(!await gente.locator('#raiz').isVisible(), `${c}: o site aparece por tras da manutencao`); }
    await gente.screenshot({ path: join(fotos, 'manutencao.png') });
    for (const c of ['/contato/', '/denuncias/', '/privacidade/', '/termos/']) { await visitar(c); exigir(await gente.locator('#raiz').isVisible() && !await gente.locator('#fora-do-ar').count(), `${c}: fechou na manutencao`); }
    await dono.getByRole('button', { name: 'Ver tudo aberto neste aparelho' }).click(); await dono.goto(base + '/'); await dono.locator('.palco').waitFor(); exigir(!await dono.locator('#fora-do-ar').count(), 'o dono nao ve o site por dentro');
    await dono.goto(base + '/painel/'); await dono.getByText('O site está em manutenção.').waitFor(); await daAba('Ajustes'); await dono.getByRole('button', { name: 'Voltar a ver como todo mundo' }).click(); await dono.getByRole('button', { name: 'Abrir o site' }).click(); await certo('Site aberto');
    await visitar('/'); await gente.waitForFunction(() => !document.getElementById('fora-do-ar')); await gente.locator('.palco').waitFor();

    // Presente para todos: chega uma vez, entra no album.
    await daAba('Presentes'); await dono.getByLabel('Carta', { exact: true }).selectOption('coruja'); await dono.getByLabel('Recado (opcional)').fill('Obrigado por jogar!'); await caber('presentes');
    await dono.getByRole('button', { name: 'Enviar presente' }).click(); await dono.getByRole('button', { name: 'Sim' }).click(); await certo('Presente enviado');
    await visitar('/'); await gente.getByRole('heading', { name: 'Você ganhou um presente!' }).waitFor(); await gente.getByText('Obrigado por jogar!').waitFor(); await gente.screenshot({ path: join(fotos, 'presente.png') });
    { const x = await gente.evaluate(() => { const c = document.querySelector('.presentes'), b = c.getBoundingClientRect(), f = c.querySelector('.acoes').getBoundingClientRect(), v = document.elementFromPoint(b.left + b.width / 2, b.bottom - 4); return { alto: b.height, botoes: f.bottom <= b.bottom, porCima: !c.contains(v) }; }); exigir(x.botoes && !x.porCima, `o cartao do presente esta cortado: ${JSON.stringify(x)}`); }
    exigir(await gente.evaluate(() => document.querySelector('.presentes img').naturalWidth > 0 && Object.keys(localStorage).some(c => localStorage[c].includes('coruja'))), 'o presente nao entrou no album ou veio sem figura');
    await visitar('/'); await gente.locator('.palco').waitFor(); await gente.waitForTimeout(300); exigir(!await gente.locator('.presentes').count(), 'o mesmo presente chegou duas vezes');
    // A pagina de um jogo mostra os mesmos avisos que as outras: o presente e o navegador que nao guarda nada.
    await gente.evaluate(() => localStorage.removeItem('jogarena.presentes')); await visitar('/jogos/defenda-o-fogo/'); await gente.getByRole('heading', { name: 'Você ganhou um presente!' }).waitFor();
    exigir(await gente.evaluate(() => { const c = document.querySelector('.presentes'), b = c.getBoundingClientRect(); return c.contains(document.elementFromPoint(b.left + b.width / 2, b.bottom - 4)) && document.documentElement.scrollWidth <= innerWidth; }), 'o presente fica cortado na pagina do jogo');
    await gente.screenshot({ path: join(fotos, 'presente-no-jogo.png') });
    { const x = await gente.context().newPage(); await x.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('bloqueado'); }; }); await x.goto(base + '/jogos/defenda-o-fogo/'); await x.locator('.sem-memoria').waitFor(); await x.close(); }

    // As outras abas abrem e cabem; sair fecha.
    await daAba('Ranking'); await caber('ranking'); await daAba('Apelidos'); await dono.getByRole('button', { name: 'Procurar' }).click(); await dono.getByRole('button', { name: 'Resultados' }).click(); await dono.locator('.dentro li').waitFor(); await caber('apelidos');
    // Uma pessoa entra pela busca e olha duas paginas: vira uma visita, uma pessoa e duas paginas.
    const visitante = await abrir({ width: 390, height: 844 }); await visitante.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
    const contou = async caminho => { const r = visitante.waitForResponse('**/api/visitas'); await visitante.goto(base + caminho, caminho === '/' ? { referer: 'https://www.google.com/' } : { referer: base + '/' }); exigir((await r).status() === 201, `${caminho}: a visita nao foi contada`); };
    await contou('/'); await contou('/cartas/'); await visitante.evaluate(() => dispatchEvent(new CustomEvent('jogarena:erro', { detail: { tipo: 'parou', erro: new TypeError('segredo') } }))); await visitante.waitForTimeout(300);
    await daAba('Visitas'); for (const [nome, n] of [['Visitas', 1], ['Pessoas', 1], ['Páginas abertas', 2]]) await dono.locator('.totais button', { hasText: nome }).locator('strong', { hasText: new RegExp(`^${n}$`) }).waitFor();
    await dono.getByText('Google e outras buscas').waitFor(); await dono.locator('.area-do-grafico').focus(); await dono.keyboard.press('End'); await dono.locator('.dica-do-grafico', { hasText: '1 visita' }).waitFor(); await caber('visitas');
    await daAba('Erros'); await dono.reload(); await dono.getByText('O jogo parou no meio').waitFor(); exigir(!(await dono.locator('main').innerText()).includes('segredo'), 'a frase do erro foi enviada'); await caber('erros');
    // Destaque, agenda, palavras, historico e planilhas.
    await daAba('Ajustes'); await dono.getByLabel('Jogo', { exact: true }).selectOption(SERRA); await dono.getByRole('button', { name: 'Guardar o destaque' }).click(); await certo('está em destaque'); await visitar('/'); await visitar('/'); await gente.locator('.palco h2', { hasText: REGRAS[SERRA].nome }).waitFor();
    await daAba('Agenda'); await dono.getByLabel('Texto do aviso').fill('Festa junina!'); await dono.getByLabel('Quando', { exact: true }).fill(new Date(Date.now() + 20 * 3_600_000).toISOString().slice(0, 16)); await dono.getByRole('button', { name: 'Agendar' }).click(); await certo('Agendado'); await dono.locator('.linhas', { hasText: 'Festa junina!' }).waitFor(); await caber('agenda');
    await daAba('Apelidos'); await dono.getByLabel('Nenhum apelido pode conter').fill('chatice'); await dono.getByRole('button', { name: 'Barrar' }).first().click(); await dono.getByRole('button', { name: 'Liberar chatice' }).waitFor();
    await daAba('Histórico'); await dono.locator('.linhas li', { hasText: 'chatice' }).getByRole('button', { name: 'Desfazer' }).click(); await certo('Desfeito'); await caber('historico');
    await daAba('Planilhas'); await caber('planilhas'); { const b = dono.waitForEvent('download'); await dono.getByRole('link', { name: 'Baixar Ranking' }).click(); exigir((await b).suggestedFilename() === 'jogarena-ranking.csv', 'a planilha nao baixou'); }
    // Sair volta a porta. Com a conta do dono conectada, o botao do topo entra em um toque, no celular e no computador.
    await dono.getByRole('button', { name: 'Sair do painel' }).click(); await dono.getByRole('link', { name: 'Entrar com Google' }).waitFor(); exigir(!await gente.locator('.ir-ao-painel').count(), 'quem nao e o dono ve o botao Painel');
    await dono.goto(base + '/api/conta/entrar'); await dono.locator('.ir-ao-painel').waitFor();
    // Saiu do painel: a primeira volta pede o Google; dali em diante, abre direto.
    await dono.locator('.ir-ao-painel').click(); await dono.getByText('Entre com o Google uma vez neste aparelho').waitFor(); await dono.getByRole('link', { name: 'Entrar com Google' }).click(); await dono.locator('.abas').waitFor(); await dono.context().clearCookies({ name: '__Host-jogarena-painel' }); await dono.goto(base + '/');
    { const x = await dono.evaluate(() => ({ sobra: document.documentElement.scrollWidth - innerWidth, alto: document.querySelector('.topo').offsetHeight })); exigir(x.sobra <= 0 && x.alto < 80, `o topo nao coube com o botao: ${JSON.stringify(x)}`); await dono.screenshot({ path: join(fotos, 'botao-painel.png') }); }
    await dono.locator('.ir-ao-painel').click(); await dono.locator('.abas').waitFor(); await dono.locator('.totais').waitFor(); await caber('resumo');
    await dono.getByRole('button', { name: 'Sair do painel' }).click(); await dono.getByRole('link', { name: 'Entrar com Google' }).waitFor(); exigir(!await dono.getByRole('button', { name: 'Abrir o painel' }).count(), 'sair do painel nao fechou o aparelho');
    exigir(!erros.length, `erros na pagina: ${erros.join(' | ')}`);
    console.log('ok  painel: navegador');
  } finally { await nav?.close(); servidor.kill(); }
}

try { await noServidor(); await noNavegador(); } catch (e) { console.error('FALHOU: painel:', e.stack ?? e); process.exit(1); }
