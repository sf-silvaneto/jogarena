// A ilha de Vida na Ilha e a vida de pescador na conta: uma cópia de cada, com número de versão.
// Quem envia diz de que versão partiu. Se a conta já está em outra, nada é trocado, e o site pergunta qual fica.
import { ehMundo, lerMundo, MAIOR_NO_SERVIDOR, type Mundo } from '../jogos/comum/mundos.ts';
import { quem } from './conta.ts';
import { atender, Falha, lerCorpo, limitar, responder } from './ranking.ts';

export interface RespostaMundos { ligado: boolean; versoes?: Partial<Record<Mundo, number>>; texto?: string; versao?: number }
const fechada = { ligado: false } satisfies RespostaMundos;
const saiu = () => new Falha(401, 'saiu', 'Entre de novo para salvar.');

/** Sem `mundo`, só os números de versão; com ele, o que está guardado. */
export const verMundos = atender(fechada, async ({ request }, banco) => {
  const s = await quem(request, banco, Date.now()), mundo = new URL(request.url).searchParams.get('mundo');
  if (!s) throw saiu();
  if (mundo === null) {
    const { results } = await banco.prepare('SELECT mundo, versao FROM mundos WHERE conta = ?').bind(s.conta).all<{ mundo: Mundo; versao: number }>();
    return responder({ ligado: true, versoes: Object.fromEntries(results.map(r => [r.mundo, r.versao])) } satisfies RespostaMundos);
  }
  const r = ehMundo(mundo) ? await banco.prepare('SELECT dados, versao FROM mundos WHERE conta = ? AND mundo = ?').bind(s.conta, mundo).first<{ dados: string; versao: number }>() : null;
  if (!r) throw new Falha(404, 'mundo', 'Não há nada guardado aqui.');
  return responder({ ligado: true, texto: r.dados, versao: r.versao } satisfies RespostaMundos);
}, { chave: 'CONTAS' });

export const salvarMundo = atender(fechada, async ({ request }, banco) => {
  const agora = Date.now(), corpo = await lerCorpo(request, MAIOR_NO_SERVIDOR * 2), s = await quem(request, banco, agora);
  if (!s) throw saiu();
  await limitar(banco, request, 'mundos', agora);
  const lido = typeof corpo.texto === 'string' && corpo.texto.length <= MAIOR_NO_SERVIDOR ? lerMundo(corpo.texto) : null, base = corpo.base;
  if (!lido || typeof base !== 'number' || !Number.isInteger(base) || base < 0) throw new Falha(400, 'mundo', 'Envio em formato errado.');
  // Uma instrução só: dois aparelhos ao mesmo tempo não passam um por cima do outro.
  const r = base
    ? await banco.prepare('UPDATE mundos SET dados = ?, versao = versao + 1 WHERE conta = ? AND mundo = ? AND versao = ? RETURNING versao').bind(lido.texto, s.conta, lido.mundo, base).first<{ versao: number }>()
    : await banco.prepare('INSERT INTO mundos (conta, mundo, dados, versao) VALUES (?, ?, ?, 1) ON CONFLICT DO NOTHING RETURNING versao').bind(s.conta, lido.mundo, lido.texto).first<{ versao: number }>();
  if (!r) throw new Falha(409, 'mudou', 'A conta já tem outra versão.');
  return responder({ ligado: true, versao: r.versao } satisfies RespostaMundos);
}, { chave: 'CONTAS' });
