// Entrar com Google, para o progresso valer em todos os aparelhos. O Google confirma quem é, e pedimos só o "openid":
// chega um número de identificação, sem nome, e-mail nem foto. Guardamos o número embaralhado.
// A entrada do painel é outra: pede também o e-mail, só para comparar com o do dono, e não o guarda. Volta pelo mesmo endereço, que é o cadastrado no Google.
import { juntar, limpar, type Progresso, TAMANHO_MAXIMO } from '../jogos/comum/progresso.ts';
import { lerAjustes } from './ajustes.ts';
import type { Banco, Consulta } from './banco.ts';
import { atender, codigoNovo, diaDeHoje, Falha, lerCorpo, limitar, responder, resumo, type Contexto } from './ranking.ts';

/** "painel" só existe para a conta do dono: quantas denúncias esperam por ele. */
export interface RespostaConta { ligado: boolean; entrou: boolean; progresso?: Progresso; painel?: number }
const SESSAO = '__Host-jogarena', IDA = '__Host-jogarena-ida', DIAS_DE_SESSAO = 90, HORAS_EM_EMPRESTADO = 4, PAINEL = '__Host-jogarena-painel', HORAS_DE_PAINEL = 12, APARELHO = '__Host-jogarena-dono';
const fechada = { ligado: false, entrou: false } satisfies RespostaConta;

/** Sem o prazo, o cookie some quando o navegador fecha. */
const biscoito = (nome: string, valor: string, segundos?: number) => `${nome}=${valor}; Path=/; ${segundos === undefined ? '' : `Max-Age=${segundos}; `}Secure; HttpOnly; SameSite=Lax`;
const lerBiscoito = (r: Request, nome: string) => r.headers.get('cookie')?.split(/;\s*/).find(c => c.startsWith(nome + '='))?.slice(nome.length + 1) ?? '';
function irPara(endereco: string, ...biscoitos: string[]): Response {
  const headers = new Headers({ location: endereco, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
  for (const b of biscoitos) headers.append('set-cookie', b);
  return new Response(null, { status: 303, headers });
}
function comBiscoito(r: Response, b: string): Response { r.headers.append('set-cookie', b); return r; }
const volta = (r: Request) => `${new URL(r.url).origin}/api/conta/volta`;
const base64url = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function quem(request: Request, banco: Banco, agora: number): Promise<{ conta: string; chave: string; validade: number } | null> {
  const token = lerBiscoito(request, SESSAO);
  if (!/^[0-9a-f]{32}$/.test(token)) return null;
  const chave = await resumo(`sessao|${token}`), s = await banco.prepare('SELECT conta, validade FROM sessoes WHERE chave = ? AND validade > ?').bind(chave, agora).first<{ conta: string; validade: number }>();
  return s && { ...s, chave };
}

/** "modo" volta junto com a pessoa, no cookie: vazio, "emprestado" ou "painel". */
async function irAoGoogle({ request, env }: Contexto, banco: Banco, escopo: string, modo: string): Promise<Response> {
  await limitar(banco, request, 'entrar', Date.now());
  const estado = codigoNovo(), nonce = codigoNovo(), segredo = codigoNovo() + codigoNovo();
  const desafio = base64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(segredo)));
  const q = new URLSearchParams({ client_id: env.GOOGLE_ID!, redirect_uri: volta(request), response_type: 'code', scope: escopo, state: estado, nonce, code_challenge: desafio, code_challenge_method: 'S256', prompt: 'select_account' });
  return irPara(`https://accounts.google.com/o/oauth2/v2/auth?${q}`, biscoito(IDA, `${estado}.${nonce}.${segredo}.${modo}`, 600));
}
export const entrar = atender(fechada, (c, banco) => irAoGoogle(c, banco, 'openid', new URL(c.request.url).searchParams.get('emprestado') === '1' ? 'emprestado' : ''), { chave: 'CONTAS' });
export const entrarNoPainel = atender(fechada, (c, banco) => irAoGoogle(c, banco, 'openid email', 'painel'), { chave: 'PAINEL' });

const emailDoDono = (env: Contexto['env']) => env.DONO_EMAIL?.trim().toLowerCase() ?? '';
/** O endereço entra na chave: trocar DONO_EMAIL derruba as sessões do dono anterior. */
const chaveDoPainel = (env: Contexto['env'], token: string) => resumo(`painel|${emailDoDono(env)}|${token}`);
export async function ehDono({ request, env }: Contexto, banco: Banco): Promise<boolean> {
  const token = lerBiscoito(request, PAINEL);
  if (!emailDoDono(env) || !/^[0-9a-f]{32}$/.test(token)) return false;
  return !!(await banco.prepare('SELECT 1 AS sim FROM sessoes_do_painel WHERE chave = ? AND validade > ?').bind(await chaveDoPainel(env, token), Date.now()).first());
}
/** Strict: nenhum outro site consegue usar a entrada do dono. */
const estrito = (nome: string, valor: string, segundos: number) => biscoito(nome, valor, segundos).replace('SameSite=Lax', 'SameSite=Strict');
/** Fica no aparelho em que o dono entrou no painel pelo Google. Sem ele, a conta conectada no site não basta: um computador da família com a conta aberta não vira chave do painel. */
const chaveDoAparelho = (env: Contexto['env'], token: string) => resumo(`aparelho|${emailDoDono(env)}|${token}`);
const contaDe = (numero: string) => resumo(`google|${numero}`);
/** A marca da conta do dono, embaralhada com o e-mail de DONO_EMAIL: trocar um dos dois faz a marca deixar de valer. */
const marcaDoDono = (env: Contexto['env'], conta: string) => resumo(`dono|${emailDoDono(env)}|${conta}`);
/** Abre a entrada do painel e anota no histórico como foi. */
async function criarSessaoDoPainel(env: Contexto['env'], banco: Banco, como: string, ...junto: Consulta[]): Promise<string> {
  const token = codigoNovo(), segundos = HORAS_DE_PAINEL * 3600, agora = Date.now();
  await banco.batch([...junto, banco.prepare('INSERT INTO sessoes_do_painel (chave, validade) VALUES (?, ?)').bind(await chaveDoPainel(env, token), agora + segundos * 1000),
    banco.prepare('INSERT INTO historico (quando, frase) VALUES (?, ?)').bind(agora, como)]);
  return estrito(PAINEL, token, segundos);
}
async function abrirPainel({ request, env }: Contexto, banco: Banco, pessoa: Pessoa, limparIda: string): Promise<Response> {
  if (!emailDoDono(env) || !pessoa.confirmado || pessoa.email.toLowerCase() !== emailDoDono(env)) return irPara('/painel/#entrou=nao', limparIda);
  // Só aqui o Google confirma o e-mail. A partir daqui, a conta comum do mesmo Google é reconhecida como a do dono, sem pedir o e-mail a ninguém no login comum.
  const marca = banco.prepare("INSERT INTO ajustes (chave, valor) VALUES ('dono', ?) ON CONFLICT (chave) DO UPDATE SET valor = excluded.valor").bind(await marcaDoDono(env, await contaDe(pessoa.numero)));
  const aparelho = codigoNovo(), segundos = DIAS_DE_SESSAO * 86_400, lembrar = [
    banco.prepare('DELETE FROM sessoes_do_painel WHERE chave = ?').bind(await chaveDoAparelho(env, lerBiscoito(request, APARELHO))),
    banco.prepare('INSERT INTO sessoes_do_painel (chave, validade) VALUES (?, ?)').bind(await chaveDoAparelho(env, aparelho), Date.now() + segundos * 1000),
  ];
  return irPara('/painel/', limparIda, await criarSessaoDoPainel(env, banco, 'Painel aberto pelo Google', marca, ...lembrar), estrito(APARELHO, aparelho, segundos));
}
/** Se esta entrada comum é a do dono. A de aparelho emprestado dura até 4 horas e nunca serve; por isso a de sempre também deixa de servir nas últimas 4 horas dela. */
async function contaDoDono(env: Contexto['env'], banco: Banco, s: { conta: string; validade: number }): Promise<boolean> {
  if (!emailDoDono(env) || s.validade <= Date.now() + HORAS_EM_EMPRESTADO * 3_600_000) return false;
  return !!(await banco.prepare("SELECT 1 AS sim FROM ajustes WHERE chave = 'dono' AND valor = ?").bind(await marcaDoDono(env, s.conta)).first());
}
const paraODono = async (env: Contexto['env'], banco: Banco, s: { conta: string; validade: number }): Promise<{ painel?: number }> =>
  (await contaDoDono(env, banco, s) ? { painel: (await banco.prepare('SELECT COUNT(*) AS n FROM denuncias').first<{ n: number }>())?.n ?? 0 } : {});
/** Se o botão "Painel" abre direto: a conta é a do dono, e ele já entrou no painel pelo Google neste aparelho. */
export async function podeAbrirPelaConta({ request, env }: Contexto, banco: Banco): Promise<boolean> {
  const agora = Date.now(), aparelho = lerBiscoito(request, APARELHO);
  if (!/^[0-9a-f]{32}$/.test(aparelho) || !(await banco.prepare('SELECT 1 AS sim FROM sessoes_do_painel WHERE chave = ? AND validade > ?').bind(await chaveDoAparelho(env, aparelho), agora).first())) return false;
  const s = await quem(request, banco, agora);
  return !!s && contaDoDono(env, banco, s);
}
/** POST /api/painel/abrir: troca a conta do dono, já conectada no site, por uma entrada no painel. */
export const abrirPelaConta = atender(fechada, async (c, banco) => {
  await lerCorpo(c.request);
  if (!(await podeAbrirPelaConta(c, banco))) throw new Falha(401, 'saiu', 'Entre com o Google para abrir o painel.');
  return comBiscoito(responder({ ligado: true, entrou: true } satisfies RespostaConta), await criarSessaoDoPainel(c.env, banco, 'Painel aberto pela conta conectada no site'));
}, { chave: 'PAINEL' });
/** Sair fecha de verdade: neste aparelho, o painel volta a pedir o Google. */
export async function fecharPainel({ request, env }: Contexto, banco: Banco): Promise<Response> {
  await banco.prepare('DELETE FROM sessoes_do_painel WHERE chave IN (?, ?)').bind(await chaveDoPainel(env, lerBiscoito(request, PAINEL)), await chaveDoAparelho(env, lerBiscoito(request, APARELHO))).run();
  return comBiscoito(comBiscoito(responder({ ligado: true, entrou: false }), estrito(PAINEL, '', 0)), estrito(APARELHO, '', 0));
}

/** O e-mail só vem na entrada do painel. */
interface Pessoa { numero: string; email: string; confirmado: boolean }
/** O número da pessoa no Google. O id_token vem direto do Google, por conexão segura, então basta conferir para quem e quando foi feito. */
async function confirmar({ request, env }: Contexto, codigo: string, nonce: string, segredo: string): Promise<Pessoa> {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.GOOGLE_ID!, client_secret: env.GOOGLE_SEGREDO!, code: codigo, code_verifier: segredo, grant_type: 'authorization_code', redirect_uri: volta(request) }).toString(),
  });
  if (!r.ok) throw new Error(`o Google recusou a troca (${r.status})`);
  const { id_token } = (await r.json()) as { id_token?: string };
  const d = JSON.parse(atob((id_token?.split('.')[1] ?? '').replace(/-/g, '+').replace(/_/g, '/'))) as Record<string, unknown>;
  const certo = (d.iss === 'https://accounts.google.com' || d.iss === 'accounts.google.com') && d.aud === env.GOOGLE_ID && d.nonce === nonce && typeof d.exp === 'number' && d.exp * 1000 > Date.now();
  if (!certo || typeof d.sub !== 'string' || !d.sub || d.sub.length > 255) throw new Error('resposta do Google fora do esperado');
  return { numero: d.sub, email: typeof d.email === 'string' ? d.email : '', confirmado: d.email_verified === true };
}
export const voltar = atender(fechada, async (c, banco) => {
  const { request } = c, q = new URL(request.url).searchParams, agora = Date.now(), dia = diaDeHoje(agora), limparIda = biscoito(IDA, '', 0);
  const [estado, nonce, segredo, modo] = lerBiscoito(request, IDA).split('.'), codigo = q.get('code'), pagina = modo === 'painel' ? '/painel/' : '/progresso/';
  if (!estado || !nonce || !segredo || q.get('state') !== estado) return irPara(`${pagina}#entrou=erro`, limparIda);
  if (!codigo) return irPara(`${pagina}#entrou=nao`, limparIda); // a pessoa desistiu na tela do Google
  let pessoa: Pessoa;
  try { pessoa = await confirmar(c, codigo, nonce, segredo); }
  catch (e) { console.error('entrar:', e instanceof Error ? e.message : e); return irPara(`${pagina}#entrou=erro`, limparIda); }
  if (modo === 'painel') return abrirPainel(c, banco, pessoa, limparIda);
  if ((await lerAjustes(banco)).semLogin) return irPara(`${pagina}#entrou=erro`, limparIda);
  // Aparelho emprestado ou da escola: a entrada vence em poucas horas, e o cookie some ao fechar o navegador.
  const conta = await contaDe(pessoa.numero), emprestado = modo === 'emprestado', token = codigoNovo(), segundos = emprestado ? HORAS_EM_EMPRESTADO * 3600 : DIAS_DE_SESSAO * 86_400;
  await banco.batch([
    banco.prepare("INSERT INTO contas (id, progresso, vista) VALUES (?, '{}', ?) ON CONFLICT (id) DO UPDATE SET vista = excluded.vista").bind(conta, dia),
    banco.prepare('INSERT INTO sessoes (chave, conta, validade) VALUES (?, ?, ?)').bind(await resumo(`sessao|${token}`), conta, agora + segundos * 1000),
  ]);
  return irPara('/progresso/#entrou=sim', limparIda, biscoito(SESSAO, token, emprestado ? undefined : segundos));
}, { chave: 'PAINEL' }); // o painel volta por aqui mesmo com o login desligado

export const verConta = atender(fechada, async ({ request, env }, banco) => {
  const s = await quem(request, banco, Date.now());
  return responder({ ligado: true, entrou: !!s, ...(s ? await paraODono(env, banco, s) : {}) } satisfies RespostaConta);
}, { chave: 'CONTAS' });

/** Recebe o progresso do aparelho, junta com o da conta e devolve o resultado. Nunca troca um melhor por um pior. */
export const salvarConta = atender(fechada, async ({ request, env }, banco) => {
  const agora = Date.now(), corpo = await lerCorpo(request, TAMANHO_MAXIMO), s = await quem(request, banco, agora);
  if (!s) throw new Falha(401, 'saiu', 'Entre de novo para salvar.');
  await limitar(banco, request, 'salvar', agora);
  const c = await banco.prepare('SELECT progresso FROM contas WHERE id = ?').bind(s.conta).first<{ progresso: string }>();
  if (!c) throw new Falha(401, 'saiu', 'Entre de novo para salvar.');
  const progresso = juntar(limpar(JSON.parse(c.progresso)), limpar(corpo.progresso));
  await banco.prepare('UPDATE contas SET progresso = ?, vista = ? WHERE id = ?').bind(JSON.stringify(progresso), diaDeHoje(agora), s.conta).run();
  return responder({ ligado: true, entrou: true, progresso, ...(await paraODono(env, banco, s)) } satisfies RespostaConta);
}, { chave: 'CONTAS' });

// Sair e apagar funcionam também com o login fechado, para ninguém ficar preso.
export const sair = atender(fechada, async ({ request }, banco) => {
  await lerCorpo(request);
  const s = await quem(request, banco, Date.now());
  if (s) await banco.prepare('DELETE FROM sessoes WHERE chave = ?').bind(s.chave).run();
  return comBiscoito(responder({ ligado: true, entrou: false } satisfies RespostaConta), biscoito(SESSAO, '', 0));
});
export const apagarConta = atender(fechada, async ({ request }, banco) => {
  await lerCorpo(request);
  const s = await quem(request, banco, Date.now());
  if (!s) throw new Falha(401, 'saiu', 'Entre de novo para apagar a conta.');
  await banco.batch([banco.prepare('DELETE FROM contas WHERE id = ?').bind(s.conta), banco.prepare('DELETE FROM mundos WHERE conta = ?').bind(s.conta), banco.prepare('DELETE FROM sessoes WHERE conta = ?').bind(s.conta)]);
  return comBiscoito(responder({ ligado: true, entrou: false } satisfies RespostaConta), biscoito(SESSAO, '', 0));
});
