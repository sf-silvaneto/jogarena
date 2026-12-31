// Código curto para levar o progresso a outro aparelho, sem conta. Vale por um dia e uma vez só: quem abre leva, e ele some do banco.
import { limpar, vazio, type Progresso, TAMANHO_MAXIMO } from '../jogos/comum/progresso.ts';
import { lerMundo, MAIOR_NO_SERVIDOR, type MundoLido } from '../jogos/comum/mundos.ts';
import { atender, Falha, lerCorpo, limitar, responder } from './ranking.ts';

/** Sem vogais, para não formar palavra, e sem o que se confunde ao ler: 0, 1, 5, 8, B, L e S. */
const LETRAS = '234679CDFGHJKMNPQRTVWXZ', TAMANHO = 6;
export const HORAS_DO_CODIGO = 24;
export interface RespostaCodigo { ligado: boolean; codigo?: string; ate?: number; progresso?: Progresso; /** A ilha e a vida de pescador, como texto. */ mundos?: string[] }

function sortear(): string {
  let s = '';
  // 253 é múltiplo de 23: jogar fora o resto deixa todas as letras com a mesma chance.
  while (s.length < TAMANHO) for (const b of crypto.getRandomValues(new Uint8Array(TAMANHO))) if (b < 253 && s.length < TAMANHO) s += LETRAS[b % LETRAS.length];
  return s;
}
const arrumar = (v: unknown) => (typeof v === 'string' ? v.toUpperCase().replace(/[\s-]/g, '') : '');

export const criarCodigo = atender({ ligado: false } satisfies RespostaCodigo, async ({ request }, banco) => {
  const agora = Date.now(), corpo = await lerCorpo(request, TAMANHO_MAXIMO + MAIOR_NO_SERVIDOR * 4), progresso = limpar(corpo.progresso);
  const mundos = (Array.isArray(corpo.mundos) ? corpo.mundos.slice(0, 2) : []).map(t => (typeof t === 'string' && t.length <= MAIOR_NO_SERVIDOR ? lerMundo(t) : null)).filter((m): m is MundoLido => !!m);
  if (vazio(progresso) && !mundos.length) throw new Falha(400, 'vazio', 'Ainda não há progresso para levar.');
  await limitar(banco, request, 'criarCodigo', agora);
  const ate = agora + HORAS_DO_CODIGO * 3_600_000;
  await banco.batch([banco.prepare('DELETE FROM codigos WHERE ate < ?').bind(agora), banco.prepare('DELETE FROM codigos_mundos WHERE codigo NOT IN (SELECT codigo FROM codigos)')]);
  for (let i = 0; i < 5; i++) {
    const codigo = sortear();
    const r = await banco.prepare('INSERT INTO codigos (codigo, progresso, ate) VALUES (?, ?, ?) ON CONFLICT DO NOTHING RETURNING codigo').bind(codigo, JSON.stringify(progresso), ate).first<{ codigo: string }>();
    if (r && mundos.length) await banco.batch(mundos.map(m => banco.prepare('INSERT OR REPLACE INTO codigos_mundos (codigo, mundo, dados) VALUES (?, ?, ?)').bind(codigo, m.mundo, m.texto)));
    if (r) return responder({ ligado: true, codigo, ate } satisfies RespostaCodigo, 201);
  }
  throw new Error('sem código livre');
});

export const abrirCodigo = atender({ ligado: false } satisfies RespostaCodigo, async ({ request }, banco) => {
  const agora = Date.now(), codigo = arrumar((await lerCorpo(request)).codigo);
  // Conta antes de procurar: é o que impede alguém de testar códigos até achar um.
  await limitar(banco, request, 'abrirCodigo', agora);
  const r = /^[2-9A-Z]{6}$/.test(codigo) ? await banco.prepare('DELETE FROM codigos WHERE codigo = ? AND ate > ? RETURNING progresso').bind(codigo, agora).first<{ progresso: string }>() : null;
  if (!r) throw new Falha(404, 'codigo', 'Código não encontrado. Confira as letras ou crie outro: ele vale por um dia e só funciona uma vez.');
  const { results } = await banco.prepare('DELETE FROM codigos_mundos WHERE codigo = ? RETURNING dados').bind(codigo).all<{ dados: string }>();
  return responder({ ligado: true, progresso: limpar(JSON.parse(r.progresso)), mundos: results.map(m => m.dados) } satisfies RespostaCodigo);
});
