// O painel do dono: quem entra, o que cada acao muda e o que as pessoas veem no site. Primeiro so o servidor; depois, no navegador (precisa do Chrome).
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirBanco } from '../banco-local.mjs';
import { IDS, REGRAS } from '../../jogos/cadastro.ts';
import { diaDeHoje } from '../../jogos/comum/album.ts';
import { entrar, entrarNoPainel, verConta, voltar } from '../../servidor/conta.ts';
import { agirNoPainel, verPainel, verPessoas } from '../../servidor/painel.ts';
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
    return { q, r, para: r.headers.get('location'), cookie: cookies(r)['__Host-jogarena-painel'] ?? '', conta: cookies(r)['__Host-jogarena'] ?? '' };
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
    await agir({ acao: 'presentear', carta: 'coruja', recado: 'Feliz ano novo!' }); const antes = (await site()).presenteEm; r = await agir({ acao: 'presentear', carta: `${FOGO}-20`, para: 'Boto Feliz 33' });
    exigir(antes > 0 && (await site()).presenteEm > antes && await ver('b') === `coruja,${FOGO}-20` && await ver('a') === 'coruja' && await ver('') === 'coruja' && await ver('b', antes) === `${FOGO}-20`, 'os presentes foram para a pessoa errada');
    await agir({ acao: 'tirar-presente', id: r.presentes.find(p => !p.para).id }); exigir(await ver('a') === '', 'o presente cancelado ainda chega');
    // Apagar some com tudo da pessoa; a propria pessoa tambem consegue.
    await agir({ acao: 'apagar', quem: boto.quem }); exigir(await ver('b') === '' && await lista() === 'Ema Legal 50:8', 'apagar deixou sobras');
    await den({ apelido: 'Ema Legal 50', motivo: 'dados' }, '3.3.3.3'); await pedir(apagarJogador, 'DELETE', '/api/jogador', { jogador: cod('a') }); exigir((await banco.prepare('SELECT COUNT(*) n FROM denuncias').first()).n === 0, 'a denuncia ficou depois de a pessoa se apagar');
    exigir((await agir({ acao: 'explodir' })).status === 400, 'aceitou acao desconhecida');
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
    const dono = await abrir({ width: 390, height: 844 }), gente = await abrir({ width: 1280, height: 800 });
    // O navegador repete /api/site por um minuto: aqui, cada visita pergunta de novo. Aberta duas vezes, para valer tambem o que ficou guardado.
    await gente.route('**/api/site', async rota => rota.fulfill({ response: await rota.fetch({ headers: { ...rota.request().headers(), 'cache-control': 'no-cache' } }) }));
    const visitar = async caminho => { const r = gente.waitForResponse('**/api/site'); await gente.goto(base + caminho); await r; };
    const daAba = nome => dono.locator('.abas button', { hasText: nome }).click(), certo = texto => dono.locator('.painel-do-dono .recado', { hasText: texto }).waitFor();
    const caber = async onde => {
      const x = await dono.evaluate(() => ({ sobra: document.documentElement.scrollWidth - innerWidth, pequenos: [...document.querySelectorAll('.painel-do-dono :is(button,select,textarea,input[type=text],label.marcar,a.botao)')].filter(e => e.checkVisibility() && e.getBoundingClientRect().height < 43.5).map(e => e.textContent.slice(0, 30)) }));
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
    await dono.getByRole('link', { name: 'Entrar com Google' }).click(); await dono.locator('.linhas', { hasText: 'Boto Feliz 33' }).waitFor(); await caber('denuncias');
    await dono.getByRole('button', { name: 'Trocar o nome' }).click(); await caber('certeza'); await dono.getByRole('button', { name: 'Sim' }).click(); await certo('Nome trocado'); await dono.getByText('Nenhuma denúncia').waitFor();
    // Desliga um jogo: sai de toda parte, e a pagina dele explica.
    await daAba('Jogos'); await caber('jogos'); await dono.locator('.chave', { hasText: REGRAS[FOGO].nome }).click(); await certo('saiu do ar');
    const some = async (caminho, seletor) => { await visitar(caminho); await gente.locator(seletor).first().waitFor(); await gente.waitForFunction(([s, n]) => ![...document.querySelectorAll(s)].some(e => e.textContent.includes(n)), [seletor, REGRAS[FOGO].nome]); };
    await some('/', '.elenco button'); await some('/', '.figurinha'); await some('/ranking/', '.faixa button'); await some('/cartas/', 'main button');
    await visitar(`/jogos/${FOGO}/`); await gente.getByRole('heading', { name: 'Este jogo está fora do ar' }).waitFor(); await gente.screenshot({ path: join(fotos, 'jogo-fora.png') });
    await gente.goto(`${base}/jogar/${FOGO}/`); await gente.waitForURL(`**/jogos/${FOGO}/`);
    await visitar(`/jogos/${SERRA}/`); await gente.getByRole('heading', { level: 1 }).first().waitFor(); exigir(!await gente.locator('#fora-do-ar').count(), 'fechou o jogo errado');
    await dono.locator('.chave', { hasText: REGRAS[FOGO].nome }).click(); await certo('está no ar'); await visitar(`/jogos/${FOGO}/`); await gente.waitForFunction(() => !document.getElementById('fora-do-ar') && document.getElementById('raiz').checkVisibility());

    // Aviso, manutencao, a visita do dono com o site fechado e a volta.
    await daAba('Site'); await caber('site'); await dono.getByLabel('Texto do aviso').fill('Jogo novo na sexta!'); await dono.getByRole('button', { name: 'Mostrar o aviso' }).click(); await certo('Aviso no ar');
    await visitar('/'); await gente.getByText('Jogo novo na sexta!').waitFor();
    await dono.getByLabel('O que a tela de manutenção diz').fill('Volto às 18h.'); await dono.getByRole('button', { name: 'Fechar para manutenção' }).click(); await dono.getByRole('button', { name: 'Sim' }).click(); await certo('Site em manutenção');
    exigir(await dono.getByLabel('Texto do aviso').inputValue() === 'Jogo novo na sexta!', 'fechar o site apagou o aviso');
    for (const c of ['/', '/cartas/', `/jogar/${SERRA}/`]) { await gente.goto(base + c); await gente.getByRole('heading', { name: 'Já voltamos!' }).waitFor(); await gente.getByText('Volto às 18h.').waitFor(); exigir(!await gente.locator('#raiz').isVisible(), `${c}: o site aparece por tras da manutencao`); }
    await gente.screenshot({ path: join(fotos, 'manutencao.png') });
    for (const c of ['/contato/', '/denuncias/', '/privacidade/', '/termos/']) { await visitar(c); exigir(await gente.locator('#raiz').isVisible() && !await gente.locator('#fora-do-ar').count(), `${c}: fechou na manutencao`); }
    await dono.getByRole('button', { name: 'Ver tudo aberto neste aparelho' }).click(); await dono.goto(base + '/'); await dono.locator('.palco').waitFor(); exigir(!await dono.locator('#fora-do-ar').count(), 'o dono nao ve o site por dentro');
    await dono.goto(base + '/painel/'); await dono.getByText('O site está em manutenção.').waitFor(); await daAba('Site'); await dono.getByRole('button', { name: 'Voltar a ver como todo mundo' }).click(); await dono.getByRole('button', { name: 'Abrir o site' }).click(); await certo('Site aberto');
    await visitar('/'); await gente.waitForFunction(() => !document.getElementById('fora-do-ar')); await gente.locator('.palco').waitFor();

    // Presente para todos: chega uma vez, entra no album.
    await daAba('Presentes'); await dono.getByLabel('Carta', { exact: true }).selectOption('coruja'); await dono.getByLabel('Recado (opcional)').fill('Obrigado por jogar!'); await caber('presentes');
    await dono.getByRole('button', { name: 'Enviar presente' }).click(); await dono.getByRole('button', { name: 'Sim' }).click(); await certo('Presente enviado');
    await visitar('/'); await gente.getByRole('heading', { name: 'Você ganhou um presente!' }).waitFor(); await gente.getByText('Obrigado por jogar!').waitFor(); await gente.screenshot({ path: join(fotos, 'presente.png') });
    { const x = await gente.evaluate(() => { const c = document.querySelector('.presentes'), b = c.getBoundingClientRect(), f = c.querySelector('.acoes').getBoundingClientRect(), v = document.elementFromPoint(b.left + b.width / 2, b.bottom - 4); return { alto: b.height, botoes: f.bottom <= b.bottom, porCima: !c.contains(v) }; }); exigir(x.botoes && !x.porCima, `o cartao do presente esta cortado: ${JSON.stringify(x)}`); }
    exigir(await gente.evaluate(() => document.querySelector('.presentes img').naturalWidth > 0 && Object.keys(localStorage).some(c => localStorage[c].includes('coruja'))), 'o presente nao entrou no album ou veio sem figura');
    await visitar('/'); await gente.locator('.palco').waitFor(); await gente.waitForTimeout(300); exigir(!await gente.locator('.presentes').count(), 'o mesmo presente chegou duas vezes');

    // As outras abas abrem e cabem; sair fecha.
    await daAba('Ranking'); await caber('ranking'); await daAba('Apelidos'); await dono.getByRole('button', { name: 'Procurar' }).click(); await dono.getByRole('button', { name: 'Resultados' }).click(); await dono.locator('.dentro li').waitFor(); await caber('apelidos');
    await daAba('Números'); await caber('numeros'); await dono.getByRole('button', { name: 'Sair do painel' }).click(); await dono.getByRole('link', { name: 'Entrar com Google' }).waitFor();
    exigir(!erros.length, `erros na pagina: ${erros.join(' | ')}`);
    console.log('ok  painel: navegador');
  } finally { await nav?.close(); servidor.kill(); }
}

try { await noServidor(); await noNavegador(); } catch (e) { console.error('FALHOU: painel:', e.stack ?? e); process.exit(1); }
