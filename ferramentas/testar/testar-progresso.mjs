// Testa sem navegador: juntar progressos, o codigo para outro aparelho e o login com Google.
import { abrirBanco } from '../banco-local.mjs';
const guardado = new Map();
globalThis.localStorage = { getItem: k => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, String(v)), removeItem: k => guardado.delete(k) };
const P = await import('../../jogos/comum/progresso.ts'), { registrar, diaDeHoje, dataDe } = await import('../../jogos/comum/album.ts'), { IDS } = await import('../../jogos/cadastro.ts');
const C = await import('../../servidor/conta.ts'), M = await import('../../servidor/mundos.ts'), K = await import('../../servidor/codigos.ts');
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); }, igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const H = diaDeHoje();
try {
  exigir(IDS.length > 3 && IDS.every(j => P.TETOS[j] > 0), 'jogo sem teto de recorde');
  // Um aparelho com de tudo vira codigo e volta igual.
  for (const [k, v] of [['defenda-o-fogo.recorde', 12], ['drift-na-serra.recorde', 18450], ['resgate-no-temporal.recorde', 9], ['desenhe-e-corra.recorde', 6100], ['samurai-saltador.recorde', 44], ['voo-na-costa.recorde', 1850], ['axolote-na-tinta.recorde', 1240], ['bike-na-ladeira.recorde', 3480], ['rasante-na-montanha.recorde', 3720], ['moto-a-mil.recorde', 5200], ['monstro-guloso.recorde', 4200], ['sinuca-do-caramelo.recorde', 1850], ['basquete-no-terraco.recorde', 47], ['golfe-das-capivaras.recorde', 410], ['trinca-do-toto.recorde', 12450], ['trinca-do-toto.fases', '3121'], ['pula-pula-nas-nuvens.recorde', 2450], ['skate-no-expediente.recorde', 6200], ['pedra-no-rio.recorde', 82], ['pingue-pongue-relampago.recorde', 2800], ['pesca-em-alto-mar.recorde', 430], ['vida-na-ilha.recorde', 900], ['duelo-de-dragoes.recorde', 4200], ['saltos-no-canion.recorde', 6200], ['do-lago-ao-farol.recorde', 6200], ['robos-no-subsolo.recorde', 5200], ['rali-na-chuva.recorde', 4300], ['kart-dos-bichos.recorde', 3100], ['manobras-na-neve.recorde', 2950], ['jogarena.favoritos', 'drift-na-serra,defenda-o-fogo'], ['jogarena.favoritos-em', H * 86400], ['jogarena.limite', 30], ['jogarena.avatar', 'onca.mar.coroa.ouro'], ['jogarena.avatar-em', H * 86400]]) localStorage.setItem(k, v);
  for (const d of [H - 2, H - 1, H]) { registrar('defenda-o-fogo', 12, d); registrar('drift-na-serra', 18450, d); }
  const a = P.lerDoAparelho(), cod = P.paraCodigo(a);
  exigir(a.vencidos === 6 && a.dias.length === 3 && a.cartas['dias-3'] && a.favoritos.join() === 'drift-na-serra,defenda-o-fogo', `leitura do aparelho: ${JSON.stringify(a)}`);
  exigir(igual(P.deCodigo(cod), a) && /^[\w-]+$/.test(cod), 'o codigo nao voltou igual');
  exigir(igual(P.deCodigo(`Meu progresso: https://jogarena.pages.dev/progresso/#codigo=${cod} `), a) && igual(P.deCodigo(cod.slice(0, 40) + '\n ' + cod.slice(40)), a), 'nao leu o link ou o codigo quebrado em linhas');
  // Com todas as cartas, o progresso ainda cabe no codigo e no envio.
  { const { BICHOS, CONQUISTAS } = await import('../../jogos/comum/album.ts'), tudo = P.limpar({ ...a, cartas: Object.fromEntries([...BICHOS, ...CONQUISTAS].map(c => [c.id, H])), dias: [...Array(60)].map((_, i) => H - i), meses: Object.fromEntries([...Array(24)].map((_, i) => [202500 + i % 12 + 1 + 100 * Math.floor(i / 12), 2 ** 31 - 1])), fases: '3'.repeat(1036) });
    exigir(Object.keys(tudo.cartas).length === BICHOS.length + CONQUISTAS.length && igual(P.deCodigo(P.paraCodigo(tudo)), tudo) && JSON.stringify({ progresso: tudo }).length < P.TAMANHO_MAXIMO && P.paraCodigo(tudo).length < P.TAMANHO_MAXIMO, `o progresso completo nao cabe: ${P.paraCodigo(tudo).length} ${JSON.stringify({ progresso: tudo }).length}`); }
  // Copia incompleta, trocada ou inventada nao passa, nem derruba a pagina.
  for (const t of ['', 'oi', cod.slice(0, -1), cod.slice(1), cod.replace(/[a-z]/, 'Z'), 'x'.repeat(9000), '<script>', `${cod}a`]) exigir(P.deCodigo(t) === null, `aceitou ${t.slice(0, 30)}`);
  const lixo = P.limpar({ recordes: { 'defenda-o-fogo': 1e9, 'drift-na-serra': '7', fuji: 3, 'resgate-no-temporal': -2 }, cartas: { capivara: H + 50, dragao: H, onca: H }, dias: [1, H, H, 'x', H + 9], vencidos: 1.5, hoje: { dia: H, jogos: ['defenda-o-fogo', 'x'] }, desafios: { 'defenda-o-fogo': { dia: H, valor: 1e7 }, __proto__: 1 }, favoritos: ['x', 'defenda-o-fogo', 'defenda-o-fogo'], favoritosEm: 1e15, meses: { 209913: 3, 202601: -1, 202602: 5, x: 1 }, avatar: '<b>', fases: 'x31' });
  exigir(P.limpar({ fases: '3190231' }).fases === '31' && P.limpar({ fases: '2'.repeat(9999) }).fases.length === 1036, 'fases inventadas passaram');
  exigir(P.juntar({ ...P.limpar({}), fases: '3121' }, { ...P.limpar({}), fases: '132' }).fases === '3321', 'as fases vencidas nao se juntaram pela melhor');
  exigir(igual(lixo, { recordes: {}, cartas: { onca: H }, dias: [H], vencidos: 0, hoje: { dia: H, jogos: ['defenda-o-fogo'] }, desafios: {}, favoritos: ['defenda-o-fogo'], favoritosEm: 0, meses: { 202602: 5, [dataDe(H).chave]: (dataDe(H).chave === '202602' ? 5 : 0) | 2 }, avatar: 'caramelo.uva.nada.papel', avatarEm: 0 }), `lixo passou: ${JSON.stringify(lixo)}`);
  for (const v of [null, 7, [], 'x', { recordes: [], cartas: 3, dias: {}, hoje: null }]) exigir(P.vazio(P.limpar(v)), 'dado estranho virou progresso');
  // Juntar fica com o melhor, em qualquer ordem, e repetir nao muda nada.
  const b = P.limpar({ recordes: { 'defenda-o-fogo': 7, 'drift-no-lago': 5000 }, cartas: { coruja: H - 5, 'defenda-o-fogo-5': H - 9 }, dias: [H - 5, H], vencidos: 2, hoje: { dia: H, jogos: ['drift-no-lago'] }, desafios: { 'defenda-o-fogo': { dia: H, valor: 14 }, 'drift-na-serra': { dia: H - 3, valor: 99999 } } });
  const ab = P.juntar(a, b), ba = P.juntar(b, a), solto = p => ({ ...p, cartas: Object.entries(p.cartas).sort(), recordes: Object.entries(p.recordes).sort(), desafios: Object.entries(p.desafios).sort(), favoritos: [...p.favoritos].sort(), meses: Object.entries(p.meses).sort() });
  exigir(igual(solto(ab), solto(ba)) && igual(solto(P.juntar(ab, b)), solto(ab)), 'a ordem ou a repeticao mudou o resultado');
  exigir(ab.recordes['defenda-o-fogo'] === 12 && ab.recordes['drift-no-lago'] === 5000 && ab.cartas.coruja && ab.cartas['defenda-o-fogo-5'] === H - 9 && ab.vencidos === 6 && ab.hoje.jogos.length === 3 && ab.desafios['defenda-o-fogo'].valor === 14 && ab.desafios['drift-na-serra'].dia === H, `juntou errado: ${JSON.stringify(ab)}`);
  exigir(ab.avatar === 'onca.mar.coroa.ouro' && ab.meses[dataDe(H - 5).chave] >> 7 & 1 && P.juntar(a, { ...b, avatar: 'boto.uva.nada.papel', avatarEm: a.avatarEm + 1 }).avatar.startsWith('boto'), 'avatar ou meses juntados errado');
  // Codigo de antes do album do mes, com nove campos, ainda abre.
  { const t = atob(cod.slice(0, -4).replace(/-/g, '+').replace(/_/g, '/')).split('|').slice(0, 9).join('|'), c = btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); let h = 2166136261; for (const x of c) h = Math.imul(h ^ x.charCodeAt(0), 16777619); const v = P.deCodigo(c + (h >>> 0).toString(36).padStart(7, '0').slice(-4)); exigir(v?.recordes['defenda-o-fogo'] === 12 && Object.keys(v.meses).length && v.avatar === '', 'o codigo antigo parou de abrir'); }
  exigir(P.juntar(a, { ...b, favoritos: ['drift-no-lago'], favoritosEm: a.favoritosEm + 1 }).favoritos.join() === 'drift-no-lago' && P.juntar({ ...a, favoritosEm: 0 }, { ...b, favoritos: ['drift-no-lago'] }).favoritos.length === 3, 'favoritos juntados errado');
  exigir(P.gravarNoAparelho(ab) && igual(solto(P.lerDoAparelho()), solto(ab)) && localStorage.getItem('jogarena.limite') === '30', 'gravar e ler nao bate, ou mexeu no limite de tempo');
  P.apagarDoAparelho(); exigir(P.vazio(P.lerDoAparelho()) && localStorage.getItem('jogarena.limite') === '30', 'apagar deixou sobras ou tirou o limite de tempo');

  // Login. O Google e imitado; o resto e o servidor de verdade.
  const banco = abrirBanco(), env = { BANCO: banco, CONTAS: 'ligado', GOOGLE_ID: 'id', GOOGLE_SEGREDO: 's' }, base = 'https://jogarena.pages.dev';
  let sub = '111', troca = {}, muda = {}, envios = 0, relogio = Date.now; const real = globalThis.fetch;
  globalThis.fetch = async (u, o) => { envios++; troca = Object.fromEntries(new URLSearchParams(o.body)); return muda.status ? new Response('{}', { status: muda.status }) : Response.json({ id_token: `x.${Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', aud: 'id', sub, nonce: troca.code, exp: Date.now() / 1000 + 60, ...muda })).toString('base64url')}.x` }); };
  const pedir = async (f, metodo, caminho, { corpo, cookie = '', cab = {}, e = env } = {}) => f({ env: e, request: new Request(base + caminho, { method: metodo, headers: { cookie, 'cf-connecting-ip': '1.1.1.1', ...(metodo === 'GET' ? {} : { 'content-type': 'application/json' }), ...cab }, body: metodo === 'GET' ? undefined : JSON.stringify(corpo ?? {}) }) });
  const cookies = r => Object.fromEntries(r.headers.getSetCookie().map(c => [c.split('=')[0], c.split(';')[0]]));
  async function ida(op = '') { const r = await pedir(C.entrar, 'GET', '/api/conta/entrar' + op); return { q: new URL(r.headers.get('location')).searchParams, r, cookie: cookies(r)['__Host-jogarena-ida'] }; }
  async function entrar(s = '111', op) { sub = s; const { q, cookie } = await ida(op), r = await pedir(C.voltar, 'GET', `/api/conta/volta?state=${q.get('state')}&code=${q.get('nonce')}`, { cookie }); return { r, cookie: cookies(r)['__Host-jogarena'], ida: cookie, q }; }
  for (const e of [{}, { BANCO: banco }, { ...env, CONTAS: 'nao' }, { ...env, GOOGLE_SEGREDO: '' }]) for (const [f, m] of [[C.verConta, 'GET'], [C.entrar, 'GET'], [C.voltar, 'GET'], [C.salvarConta, 'PUT']]) { const d = await (await pedir(f, m, '/api/conta', { e })).json(); exigir(d.ligado === false && !d.entrou, 'o login abriu sem estar ligado'); }
  const i = await ida(); exigir(i.r.status === 303 && i.q.get('scope') === 'openid' && i.q.get('code_challenge_method') === 'S256' && i.q.get('redirect_uri') === `${base}/api/conta/volta`, 'ida ao Google errada: so pode pedir openid');
  const l = await entrar(), sc = l.r.headers.getSetCookie().find(c => c.startsWith('__Host-jogarena='));
  exigir(l.r.headers.get('location') === '/progresso/#entrou=sim' && ['Secure', 'HttpOnly', 'SameSite=Lax', 'Path=/'].every(x => sc.includes(x)) && troca.client_secret === 's' && troca.code_verifier.length === 64, `volta do Google errada: ${l.r.headers.get('location')} ${sc}`);
  // Fraudes na volta: estado trocado, sem o cookie, resposta para outro site, vencida, com outro nonce ou recusada.
  envios = 0; for (const [cam, cookie] of [[`?state=errado&code=x`, i.cookie], [`?state=${i.q.get('state')}&code=x`, '']]) exigir((await pedir(C.voltar, 'GET', '/api/conta/volta' + cam, { cookie })).headers.get('location').endsWith('erro'), 'aceitou volta forjada'); exigir(!envios, 'falou com o Google numa volta forjada');
  const erro = console.error; console.error = () => {}; for (muda of [{ aud: 'outro' }, { exp: 1 }, { nonce: 'n' }, { iss: 'https://mau.com' }, { sub: '' }, { status: 400 }]) exigir((await entrar()).r.headers.get('location').endsWith('erro'), `aceitou ${JSON.stringify(muda)}`); muda = {}; console.error = erro;
  exigir((await pedir(C.voltar, 'GET', `/api/conta/volta?state=${i.q.get('state')}&error=access_denied`, { cookie: i.cookie })).headers.get('location').endsWith('nao'), 'desistir virou erro');
  // Dois aparelhos da mesma pessoa se juntam; outra pessoa nao ve nada.
  const salvar = async (cookie, progresso, op = {}) => { const r = await pedir(C.salvarConta, 'PUT', '/api/conta', { cookie, corpo: { progresso }, ...op }); return { status: r.status, ...(await r.json()) }; };
  exigir((await salvar(l.cookie, a)).progresso.recordes['defenda-o-fogo'] === 12, 'nao salvou');
  const l2 = await entrar(), r2 = await salvar(l2.cookie, b); exigir(r2.progresso.recordes['defenda-o-fogo'] === 12 && r2.progresso.recordes['drift-no-lago'] === 5000, 'o segundo aparelho nao juntou');
  const outro = await entrar('222'); exigir(P.vazio((await salvar(outro.cookie, {})).progresso), 'uma pessoa viu o progresso de outra');
  for (const c of ['', '__Host-jogarena=' + 'a'.repeat(32), "__Host-jogarena=' OR 1=1"]) exigir((await salvar(c, a)).status === 401, 'salvou sem entrar');
  exigir((await salvar(l.cookie, a, { cab: { origin: 'https://mau.com' } })).status === 403 && (await salvar(l.cookie, { x: 'x'.repeat(P.TAMANHO_MAXIMO + 1000) })).status === 413, 'aceitou envio de outro site ou gigante');
  exigir((await salvar(l.cookie, { recordes: { 'defenda-o-fogo': 1e9 } })).progresso.recordes['defenda-o-fogo'] === 12, 'recorde absurdo entrou');
  const tudo = JSON.stringify([(await banco.prepare('SELECT * FROM contas').all()).results, (await banco.prepare('SELECT * FROM sessoes').all()).results]);
  exigir(!tudo.includes('"111"') && !tudo.includes(l.cookie.split('=')[1]), 'o numero do Google ou o cookie foi guardado as claras');
  // A ilha e a pescaria: so entra quem partiu da versao certa, uma pessoa nao ve a da outra, e o que e impossivel ou vem com codigo fica fora.
  const ilha = (o = {}) => JSON.stringify({ v: 1, seed: 7, inv: [], vill: [], name: 'Ana', island: 'Lagoinha', coins: 1500, ...o }), mundo = async (cookie, corpo, resto = '') => { const r = await pedir(corpo ? M.salvarMundo : M.verMundos, corpo ? 'PUT' : 'GET', '/api/conta/mundos' + resto, { cookie, corpo }); return { status: r.status, ...(await r.json()) }; };
  exigir((await mundo('', { texto: ilha(), base: 0 })).status === 401 && (await mundo('')).status === 401, 'a ilha abriu sem entrar');
  exigir((await mundo(l.cookie, { texto: ilha(), base: 0 })).versao === 1 && (await mundo(l2.cookie, { texto: ilha({ coins: 9 }), base: 0 })).status === 409 && (await mundo(l2.cookie, { texto: ilha({ coins: 2000 }), base: 1 })).versao === 2 && (await mundo(l.cookie, { texto: ilha({ coins: 9 }), base: 1 })).status === 409, 'um aparelho passou por cima do outro');
  { const g = await mundo(l.cookie, null, '?mundo=vida-na-ilha'); exigir(g.versao === 2 && JSON.parse(g.texto).coins === 2000 && (await mundo(l.cookie)).versoes['vida-na-ilha'] === 2, 'a conta nao devolveu a ilha'); }
  exigir(!Object.keys((await mundo(outro.cookie)).versoes).length && (await mundo(outro.cookie, null, '?mundo=vida-na-ilha')).status === 404 && (await mundo(l.cookie, null, "?mundo=' OR 1=1")).status === 404, 'uma pessoa viu a ilha de outra');
  for (const ruim of [ilha({ coins: 1e12 }), ilha({ coins: -1 }), ilha({ coins: '5' }), ilha({ x: 'x'.repeat(400001) }), 'oi', '{}', 5]) exigir([400, 413].includes((await mundo(l.cookie, { texto: ruim, base: 2 })).status), 'aceitou ilha impossivel: ' + String(ruim).slice(0, 90));
  exigir((await mundo(outro.cookie, { texto: ilha({ island: '<img src=x>' }), base: 0 })).versao === 1 && !/[<>]/.test((await mundo(outro.cookie, null, '?mundo=vida-na-ilha')).texto), 'guardou codigo dentro da ilha');
  { const cria = await (await pedir(K.criarCodigo, 'POST', '/api/codigo', { corpo: { progresso: {}, mundos: [ilha(), 'lixo'] } })).json(), abre = async () => (await pedir(K.abrirCodigo, 'POST', '/api/codigo/abrir', { corpo: { codigo: cria.codigo } })).json(), veio = await abre(); exigir(veio.mundos.length === 1 && JSON.parse(veio.mundos[0]).island === 'Lagoinha' && (await abre()).erro && (await banco.prepare('SELECT COUNT(*) n FROM codigos_mundos').first()).n === 0, 'o codigo nao levou a ilha, ou deixou copia'); }
  // Sair vale so para aquele aparelho; apagar vale para todos.
  await pedir(C.sair, 'POST', '/api/conta/sair', { cookie: l.cookie }); exigir((await salvar(l.cookie, a)).status === 401 && (await salvar(l2.cookie, a)).status === 200, 'sair errado');
  exigir((await pedir(C.apagarConta, 'DELETE', '/api/conta', { cookie: l2.cookie, e: { BANCO: banco } })).status === 200 && (await salvar(l2.cookie, a)).status === 401, 'apagar nao funcionou com o login fechado');
  const n = async t => (await banco.prepare(`SELECT COUNT(*) n FROM ${t}`).first()).n; exigir((await n('contas')) === 1 && (await n('sessoes')) === 1 && (await n('mundos')) === 1, 'sobraram dados da conta apagada');
  // Sessao vence em 90 dias; conta parada some depois de um ano.
  const t0 = relogio(); Date.now = () => t0 + 91 * 86400000; exigir((await salvar(outro.cookie, a)).status === 401, 'a sessao nao venceu');
  // Em aparelho emprestado, vence em 4 horas e o cookie some com o navegador.
  Date.now = relogio; const emp = await entrar('333', '?emprestado=1'), ce = emp.r.headers.getSetCookie().find(c => c.startsWith('__Host-jogarena=')), t1 = relogio();
  exigir(!ce.includes('Max-Age') && sc.includes('Max-Age=7776000') && (await salvar(emp.cookie, a)).status === 200, `cookie do aparelho emprestado errado: ${ce}`); Date.now = () => t1 + 4 * 3600000 + 5000; exigir((await salvar(emp.cookie, a)).status === 401, 'a entrada em aparelho emprestado nao venceu');
  Date.now = () => t0 + 367 * 86400000; await ida(); exigir((await n('contas')) === 0 && (await n('sessoes')) === 0 && (await n('mundos')) === 0, 'a conta parada nao foi apagada'); Date.now = relogio; globalThis.fetch = real;
  console.log('ok  progresso, codigo e login');
} catch (e) { console.error('FALHOU: progresso:', e.message); process.exitCode = 1; }
