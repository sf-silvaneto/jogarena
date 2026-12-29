// O que o dono muda pelo painel sem publicar o site: jogos fora do ar, manutenção e aviso. Uma linha só no banco.
import type { Banco } from './banco.ts';

export interface Ajustes { /** Ids dos jogos fora do ar. */ fora: string[]; manutencao: boolean; /** O que a tela de manutenção diz. */ recado: string; /** Uma faixa no alto do site. */ aviso: string }
/** O que o site lê ao abrir. "presenteEm" é a hora do presente mais novo: o aparelho só pergunta por presentes quando ela muda. */
export interface RespostaSite extends Ajustes { ligado: boolean; presenteEm: number }
export const SEM_AJUSTES: RespostaSite = { ligado: false, fora: [], manutencao: false, recado: '', aviso: '', presenteEm: 0 };

const GUARDA = 30_000;
const lidos = new WeakMap<Banco, { ate: number; ajustes: RespostaSite }>();
/** Guarda por 30 segundos em cada servidor, para não ler o banco a cada página aberta. */
export async function lerAjustes(banco: Banco): Promise<RespostaSite> {
  const agora = Date.now(), antes = lidos.get(banco);
  if (antes && antes.ate > agora && antes.ate <= agora + GUARDA) return antes.ajustes;
  const r = await banco.prepare("SELECT (SELECT valor FROM ajustes WHERE chave = 'site') AS valor, (SELECT MAX(quando) FROM presentes) AS presente").first<{ valor: string | null; presente: number | null }>();
  const ajustes: RespostaSite = { ...SEM_AJUSTES, ...(JSON.parse(r?.valor ?? '{}') as Partial<Ajustes>), ligado: true, presenteEm: r?.presente ?? 0 };
  lidos.set(banco, { ate: agora + GUARDA, ajustes });
  return ajustes;
}
export const esquecerAjustes = (banco: Banco) => lidos.delete(banco);
