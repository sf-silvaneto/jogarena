// Mais jogados: quantas partidas de cada jogo começaram, por período. Nada aqui diz quem jogou.
import { atender, diaDeHoje, Falha, lerCorpo, limitar, responder } from './ranking.ts';

/** Os mesmos ids de site/src/jogos.ts; o teste confere. */
export const JOGOS = ['brasa', 'poeira', 'cerejeira', 'mar-bravo'] as const;
export const PERIODOS = ['hoje', 'semana', 'mes', 'ano', 'tudo'] as const;
export type Periodo = (typeof PERIODOS)[number];
export interface Jogadas { jogo: string; vezes: number }
export interface RespostaJogadas { ligado: boolean; periodos: Record<Periodo, Jogadas[]> }

/** A chave de cada período em que o dia cai, no horário de Brasília. A semana começa na segunda. */
export function chaves(dia: number): Record<Periodo, string> {
  const data = new Date(dia * 86_400_000).toISOString();
  return { hoje: `d${dia}`, semana: `s${dia - ((dia + 3) % 7)}`, mes: `m${data.slice(0, 7)}`, ano: `a${data.slice(0, 4)}`, tudo: 'tudo' };
}
const vazio = (): Record<Periodo, Jogadas[]> => ({ hoje: [], semana: [], mes: [], ano: [], tudo: [] });

export const contarJogada = atender({ ligado: false }, async ({ request }, banco) => {
  const agora = Date.now(), { jogo } = await lerCorpo(request);
  if (!JOGOS.some(j => j === jogo)) throw new Falha(400, 'jogo', 'Jogo desconhecido.');
  await limitar(banco, request, 'jogadas', agora);
  const dia = diaDeHoje(agora);
  await banco.batch([
    ...Object.values(chaves(dia)).map(p => banco.prepare('INSERT INTO jogadas (periodo, jogo, vezes) VALUES (?, ?, 1) ON CONFLICT (periodo, jogo) DO UPDATE SET vezes = vezes + 1').bind(p, jogo as string)),
    // Dias passados já estão somados na semana, no mês e no ano.
    banco.prepare("DELETE FROM jogadas WHERE periodo >= 'd' AND periodo < 'e' AND periodo <> ?").bind(`d${dia}`),
  ]);
  return responder({ ligado: true }, 201);
});

export const verJogadas = atender({ ligado: false, periodos: vazio() } satisfies RespostaJogadas, async (_, banco) => {
  const porPeriodo = chaves(diaDeHoje(Date.now())), periodos = vazio();
  const { results } = await banco.prepare('SELECT periodo, jogo, vezes FROM jogadas WHERE periodo IN (?, ?, ?, ?, ?) ORDER BY vezes DESC, jogo').bind(...Object.values(porPeriodo)).all<Jogadas & { periodo: string }>();
  for (const p of PERIODOS) periodos[p] = results.filter(r => r.periodo === porPeriodo[p]).map(({ jogo, vezes }) => ({ jogo, vezes }));
  return responder({ ligado: true, periodos } satisfies RespostaJogadas);
});
