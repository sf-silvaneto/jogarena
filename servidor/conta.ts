// Entrar com Google, para o progresso valer em todos os aparelhos. O Google confirma quem é, e pedimos só o "openid":
// chega um número de identificação, sem nome, e-mail nem foto. Guardamos o número embaralhado.
import { juntar, limpar, type Progresso } from '../jogos/comum/progresso.ts';
import type { Banco } from './banco.ts';
import { atender, codigoNovo, diaDeHoje, Falha, lerCorpo, limitar, responder, resumo, type Contexto } from './ranking.ts';

export interface RespostaConta { ligado: boolean; entrou: boolean; progresso?: Progresso }
const SESSAO = '__Host-jogarena', IDA = '__Host-jogarena-ida', DIAS_DE_SESSAO = 90, HORAS_EM_EMPRESTADO = 4;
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

export async function quem(request: Request, banco: Banco, agora: number): Promise<{ conta: string; chave: string } | null> {
  const token = lerBiscoito(request, SESSAO);
  if (!/^[0-9a-f]{32}$/.test(token)) return null;
  const chave = await resumo(`sessao|${token}`), s = await banco.prepare('SELECT conta FROM sessoes WHERE chave = ? AND validade > ?').bind(chave, agora).first<{ conta: string }>();
  return s && { conta: s.conta, chave };
}

export const entrar = atender(fechada, async ({ request, env }, banco) => {
  await limitar(banco, request, 'entrar', Date.now());
  const estado = codigoNovo(), nonce = codigoNovo(), segredo = codigoNovo() + codigoNovo();
  const desafio = base64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(segredo)));
  const q = new URLSearchParams({ client_id: env.GOOGLE_ID!, redirect_uri: volta(request), response_type: 'code', scope: 'openid', state: estado, nonce, code_challenge: desafio, code_challenge_method: 'S256', prompt: 'select_account' });
  return irPara(`https://accounts.google.com/o/oauth2/v2/auth?${q}`, biscoito(IDA, `${estado}.${nonce}.${segredo}${new URL(request.url).searchParams.get('emprestado') === '1' ? '.emprestado' : ''}`, 600));
}, { chave: 'CONTAS' });

/** O número da pessoa no Google. O id_token vem direto do Google, por conexão segura, então basta conferir para quem e quando foi feito. */
async function confirmar({ request, env }: Contexto, codigo: string, nonce: string, segredo: string): Promise<string> {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.GOOGLE_ID!, client_secret: env.GOOGLE_SEGREDO!, code: codigo, code_verifier: segredo, grant_type: 'authorization_code', redirect_uri: volta(request) }).toString(),
  });
  if (!r.ok) throw new Error(`o Google recusou a troca (${r.status})`);
  const { id_token } = (await r.json()) as { id_token?: string };
  const d = JSON.parse(atob((id_token?.split('.')[1] ?? '').replace(/-/g, '+').replace(/_/g, '/'))) as Record<string, unknown>;
  const certo = (d.iss === 'https://accounts.google.com' || d.iss === 'accounts.google.com') && d.aud === env.GOOGLE_ID && d.nonce === nonce && typeof d.exp === 'number' && d.exp * 1000 > Date.now();
  if (!certo || typeof d.sub !== 'string' || !d.sub || d.sub.length > 255) throw new Error('resposta do Google fora do esperado');
  return d.sub;
}
export const voltar = atender(fechada, async (c, banco) => {
  const { request } = c, q = new URL(request.url).searchParams, agora = Date.now(), dia = diaDeHoje(agora), limparIda = biscoito(IDA, '', 0);
  const [estado, nonce, segredo, emprestado] = lerBiscoito(request, IDA).split('.'), codigo = q.get('code');
  if (!estado || !nonce || !segredo || q.get('state') !== estado) return irPara('/progresso/#entrou=erro', limparIda);
  if (!codigo) return irPara('/progresso/#entrou=nao', limparIda); // a pessoa desistiu na tela do Google
  let conta: string;
  try { conta = await resumo(`google|${await confirmar(c, codigo, nonce, segredo)}`); }
  catch (e) { console.error('entrar:', e instanceof Error ? e.message : e); return irPara('/progresso/#entrou=erro', limparIda); }
  // Aparelho emprestado ou da escola: a entrada vence em poucas horas, e o cookie some ao fechar o navegador.
  const token = codigoNovo(), segundos = emprestado ? HORAS_EM_EMPRESTADO * 3600 : DIAS_DE_SESSAO * 86_400;
  await banco.batch([
    banco.prepare("INSERT INTO contas (id, progresso, vista) VALUES (?, '{}', ?) ON CONFLICT (id) DO UPDATE SET vista = excluded.vista").bind(conta, dia),
    banco.prepare('INSERT INTO sessoes (chave, conta, validade) VALUES (?, ?, ?)').bind(await resumo(`sessao|${token}`), conta, agora + segundos * 1000),
  ]);
  return irPara('/progresso/#entrou=sim', limparIda, biscoito(SESSAO, token, emprestado ? undefined : segundos));
}, { chave: 'CONTAS' });

export const verConta = atender(fechada, async ({ request }, banco) => responder({ ligado: true, entrou: !!(await quem(request, banco, Date.now())) } satisfies RespostaConta), { chave: 'CONTAS' });

/** Recebe o progresso do aparelho, junta com o da conta e devolve o resultado. Nunca troca um melhor por um pior. */
export const salvarConta = atender(fechada, async ({ request }, banco) => {
  const agora = Date.now(), corpo = await lerCorpo(request, 12000), s = await quem(request, banco, agora);
  if (!s) throw new Falha(401, 'saiu', 'Entre de novo para salvar.');
  await limitar(banco, request, 'salvar', agora);
  const c = await banco.prepare('SELECT progresso FROM contas WHERE id = ?').bind(s.conta).first<{ progresso: string }>();
  if (!c) throw new Falha(401, 'saiu', 'Entre de novo para salvar.');
  const progresso = juntar(limpar(JSON.parse(c.progresso)), limpar(corpo.progresso));
  await banco.prepare('UPDATE contas SET progresso = ?, vista = ? WHERE id = ?').bind(JSON.stringify(progresso), diaDeHoje(agora), s.conta).run();
  return responder({ ligado: true, entrou: true, progresso } satisfies RespostaConta);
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
