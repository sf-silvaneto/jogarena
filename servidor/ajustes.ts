// O que o dono muda pelo painel sem publicar o site: jogos fora do ar, manutenção, aviso, destaque, ranking e login. Uma linha só no banco.
import { IDS, REGRAS, type Jogo } from '../jogos/cadastro.ts';
import type { Banco } from './banco.ts';

export const FAZERES = ['aviso', 'sem-aviso', 'fechar', 'abrir', 'tirar', 'por', 'destaque', 'sem-destaque'] as const;
export type Fazer = (typeof FAZERES)[number];
/** Uma mudança com hora marcada. "quando" é em milissegundos. */
export interface Agendado { id: string; quando: number; faz: Fazer; texto?: string; jogo?: Jogo }
export interface Ajustes {
  /** Ids dos jogos fora do ar. */ fora: Jogo[]; manutencao: boolean; /** O que a tela de manutenção diz. */ recado: string; /** Uma faixa no alto do site. */ aviso: string;
  /** O jogo que abre a página inicial. Vazio, o site escolhe. */ destaque: Jogo | ''; semRanking: boolean; semLogin: boolean; agenda: Agendado[];
}
/** O que o site lê ao abrir. A agenda não sai do servidor. "presenteEm" é a hora do presente mais novo: o aparelho só pergunta por presentes quando ela muda. */
export interface RespostaSite extends Omit<Ajustes, 'agenda'> { ligado: boolean; presenteEm: number }
const PADRAO: Ajustes = { fora: [], manutencao: false, recado: '', aviso: '', destaque: '', semRanking: false, semLogin: false, agenda: [] };
export const SEM_AJUSTES: RespostaSite = { ligado: false, fora: [], manutencao: false, recado: '', aviso: '', destaque: '', semRanking: false, semLogin: false, presenteEm: 0 };

/** O site precisa de um jogo para mostrar em qualquer aparelho. */
export const sobraJogo = (fora: readonly Jogo[]) => IDS.some(j => !fora.includes(j) && REGRAS[j].onde.celular);

/**
 * Como o site está nesta hora, com o que venceu na agenda já aplicado. Não grava nada: não há relógio no servidor, e cada leitura faz a conta.
 * O que venceu sai da agenda na próxima vez que o dono mudar algo.
 */
export function naHora(a: Ajustes, agora: number): Ajustes {
  const venceu = a.agenda.filter(x => x.quando <= agora).sort((x, y) => x.quando - y.quando);
  if (!venceu.length) return a;
  const r: Ajustes = { ...a, agenda: a.agenda.filter(x => x.quando > agora) };
  for (const { faz, texto = '', jogo } of venceu) {
    if (faz === 'aviso') r.aviso = texto;
    else if (faz === 'sem-aviso') r.aviso = '';
    else if (faz === 'fechar') { r.manutencao = true; if (texto) r.recado = texto; }
    else if (faz === 'abrir') r.manutencao = false;
    else if (faz === 'sem-destaque') r.destaque = '';
    else if (jogo && faz === 'por') r.fora = r.fora.filter(j => j !== jogo);
    else if (jogo && faz === 'destaque') r.destaque = jogo;
    else if (jogo && faz === 'tirar' && !r.fora.includes(jogo) && sobraJogo([...r.fora, jogo])) r.fora = [...r.fora, jogo];
  }
  return r;
}

const GUARDA = 30_000;
const lidos = new WeakMap<Banco, { ate: number; ajustes: Ajustes; presenteEm: number }>();
export interface AjustesLidos extends Ajustes { presenteEm: number }
/** Guarda por 30 segundos em cada servidor, para não ler o banco a cada página aberta. */
export async function lerAjustes(banco: Banco): Promise<AjustesLidos> {
  const agora = Date.now();
  let lido = lidos.get(banco);
  if (!lido || lido.ate <= agora || lido.ate > agora + GUARDA) {
    const r = await banco.prepare("SELECT (SELECT valor FROM ajustes WHERE chave = 'site') AS valor, (SELECT MAX(quando) FROM presentes WHERE quando <= ?) AS presente").bind(agora).first<{ valor: string | null; presente: number | null }>();
    lido = { ate: agora + GUARDA, ajustes: { ...PADRAO, ...(JSON.parse(r?.valor ?? '{}') as Partial<Ajustes>) }, presenteEm: r?.presente ?? 0 };
    lidos.set(banco, lido);
  }
  return { ...naHora(lido.ajustes, agora), presenteEm: lido.presenteEm };
}
export const esquecerAjustes = (banco: Banco) => lidos.delete(banco);
/** Muda a partir do que está no banco, e só grava se ninguém mudou no meio; se mudou, lê de novo e repete. `mudar` devolve nulo quando não há o que fazer. Falso se não conseguiu. */
export async function mudarSite(banco: Banco, mudar: (antes: Ajustes) => Ajustes | null): Promise<boolean> {
  for (let vez = 0; vez < 5; vez++) {
    const lido = await banco.prepare("SELECT valor FROM ajustes WHERE chave = 'site'").first<{ valor: string }>();
    const novo = mudar(naHora({ ...PADRAO, ...(JSON.parse(lido?.valor ?? '{}') as Partial<Ajustes>) }, Date.now()));
    if (!novo) return true;
    const valor = JSON.stringify(novo), gravou = await (lido ? banco.prepare("UPDATE ajustes SET valor = ? WHERE chave = 'site' AND valor = ? RETURNING 1 AS sim").bind(valor, lido.valor)
      : banco.prepare("INSERT INTO ajustes (chave, valor) VALUES ('site', ?) ON CONFLICT DO NOTHING RETURNING 1 AS sim").bind(valor)).first();
    esquecerAjustes(banco);
    if (gravou) return true;
  }
  return false;
}
