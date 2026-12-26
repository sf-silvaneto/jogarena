// Mais jogados: quantas partidas de cada jogo começaram, por período. Nada aqui diz quem jogou.
import { IDS } from '../jogos/cadastro.ts';
import { chaves, PERIODOS, type Periodo } from './periodos.ts';
import { atender, cabe, diaDeHoje, Falha, lerCorpo, responder } from './ranking.ts';

export { chaves, type Periodo };
export interface Jogadas { jogo: string; vezes: number }
export interface RespostaJogadas { ligado: boolean; periodos: Record<Periodo, Jogadas[]> }

const vazio = (): Record<Periodo, Jogadas[]> => ({ hoje: [], semana: [], mes: [], ano: [], tudo: [] });

export const contarJogada = atender({ ligado: false }, async ({ request }, banco) => {
  const agora = Date.now(), { jogo } = await lerCorpo(request);
  if (!IDS.some(j => j === jogo)) throw new Falha(400, 'jogo', 'Jogo desconhecido.');
  // Uma conexão soma até um tanto por dia em cada jogo. Passou disso, a partida segue igual e só não entra na conta.
  if (!(await cabe(banco, request, 'jogadas', agora, jogo as string))) return responder({ ligado: true });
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
