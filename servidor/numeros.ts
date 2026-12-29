// Os números do painel, tirados das somas de contagem.ts. O banco já devolve tudo somado por hora, dia, semana ou mês: o servidor gratuito tem pouco tempo por pedido.
import { IDS } from '../jogos/cadastro.ts';
import type { Banco } from './banco.ts';
import { contagemCheia, horaDeHoje } from './contagem.ts';

export const PERIODOS_DO_PAINEL = ['hoje', '7dias', '30dias', '12semanas', '12meses', 'tudo'] as const;
export type PeriodoDoPainel = (typeof PERIODOS_DO_PAINEL)[number];
export type Grao = 'hora' | 'dia' | 'semana' | 'mes';
export const MEDIDAS = ['visitas', 'pessoas', 'paginas', 'partidas'] as const;
export type Medida = (typeof MEDIDAS)[number];
export type Medidas = Record<Medida, number>;
/** "chave" é a hora, o dia, a segunda-feira da semana (os três contados desde 1970) ou o mês (ano x 12 + mês, de 0 a 11). */
export interface Ponto { chave: number; agora: Medidas; antes?: Medidas; /** Ainda não aconteceu. */ futuro?: true }
export interface Item { item: string; vezes: number }
export interface NumerosDoJogo { jogo: string; comecou: number; antes: number; terminou: number; venceu: number; segundos: number; /** Partidas de todo o tempo, desde antes deste painel. */ sempre: number }
export interface RespostaNumeros {
  ligado: boolean; periodo?: PeriodoDoPainel; grao?: Grao; /** O dia em que a contagem começou. Nulo antes da primeira visita. */ desde?: number | null; /** Se o período anterior inteiro já tinha contagem, para a comparação ser justa. */ compara?: boolean;
  /** A contagem de hoje passou do que cabe no plano gratuito e parou. */ cheia?: boolean;
  serie?: Ponto[]; total?: Medidas; antes?: Medidas; /** Visitas em cada uma das 24 horas do dia, somadas no período. */ horas?: number[]; /** Quantos dias o período já tem com contagem. */ dias?: number;
  paginas?: Item[]; aparelhos?: Item[]; origens?: Item[]; jogos?: NumerosDoJogo[];
}

const nada = (): Medidas => ({ visitas: 0, pessoas: 0, paginas: 0, partidas: 0 });
const segunda = (dia: number) => dia - ((dia + 3) % 7);
const mesDe = (dia: number) => { const d = new Date(dia * 86_400_000); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
const comecoDoMes = (mes: number) => Date.UTC(Math.floor(mes / 12), mes % 12, 1) / 86_400_000;
/** A mesma conta em SQL. "quando" já está no relógio de Brasília. */
const GRUPO: Record<Grao, string> = {
  hora: 'quando', dia: 'quando / 24', semana: 'quando / 24 - (quando / 24 + 3) % 7',
  mes: "CAST(strftime('%Y', quando * 3600, 'unixepoch') AS INTEGER) * 12 + CAST(strftime('%m', quando * 3600, 'unixepoch') AS INTEGER) - 1",
};
const faixa = (de: number, ate: number, passo = 1) => Array.from({ length: Math.max(0, Math.floor((ate - de) / passo) + 1) }, (_, i) => de + i * passo);

/** O mesmo dia do ano anterior. Em 29 de fevereiro, o dia 28. */
const umAnoAntes = (dia: number) => { const mes = mesDe(dia) - 12; return Math.min(comecoDoMes(mes) + dia - comecoDoMes(mes + 12), comecoDoMes(mes + 1) - 1); };

/** De que hora a que hora, em que passo, e quantas horas atrás fica o período de comparação. */
function janela(periodo: PeriodoDoPainel, hora: number, primeira: number) {
  const dia = Math.floor(hora / 24), mes = mesDe(dia);
  if (periodo === 'hoje') return { de: dia * 24, grao: 'hora' as Grao, chaves: faixa(dia * 24, dia * 24 + 23), atras: 24 };
  if (periodo === '7dias' || periodo === '30dias') { const n = periodo === '7dias' ? 7 : 30; return { de: (dia - n + 1) * 24, grao: 'dia' as Grao, chaves: faixa(dia - n + 1, dia), atras: n * 24 }; }
  if (periodo === '12semanas') { const s = segunda(dia); return { de: (s - 77) * 24, grao: 'semana' as Grao, chaves: faixa(s - 77, s, 7), atras: 84 * 24 }; }
  if (periodo === '12meses') { const de = comecoDoMes(mes - 11); return { de: de * 24, grao: 'mes' as Grao, chaves: faixa(mes - 11, mes), atras: (de - comecoDoMes(mes - 23)) * 24 }; }
  const d0 = Math.floor(primeira / 24);
  return dia - d0 < 62 ? { de: d0 * 24, grao: 'dia' as Grao, chaves: faixa(d0, dia), atras: 0 } : { de: d0 * 24, grao: 'mes' as Grao, chaves: faixa(mesDe(d0), mes), atras: 0 };
}

export async function contarNumeros(banco: Banco, periodo: PeriodoDoPainel, agora: number): Promise<RespostaNumeros> {
  const hora = horaDeHoje(agora), dia = Math.floor(hora / 24), primeira = (await banco.prepare("SELECT MIN(quando) AS h FROM contagens WHERE tipo = 'hora'").first<{ h: number | null }>())?.h ?? null;
  const { de, grao, chaves, atras } = janela(periodo, hora, primeira ?? hora), deDia = Math.floor(de / 24), compara = atras > 0 && primeira !== null && primeira <= de - atras;
  // Onde o período anterior estava nesta mesma hora.
  const ate = periodo === '12meses' ? umAnoAntes(dia) * 24 + (hora % 24) : hora - atras;
  const todos = async <T>(sql: string, ...v: (string | number)[]) => (await banco.prepare(sql).bind(...v).all<T>()).results;
  const porPasso = (a: number, b: number) => todos<{ chave: number; item: Medida; vezes: number }>(`SELECT ${GRUPO[grao]} AS chave, item, SUM(vezes) AS vezes FROM contagens WHERE tipo = 'hora' AND quando BETWEEN ? AND ? AND item <> 'gravacoes' GROUP BY 1, 2`, a, b);
  const porItem = (tipo: string) => todos<Item>('SELECT item, SUM(vezes) AS vezes FROM contagens WHERE tipo = ? AND quando BETWEEN ? AND ? GROUP BY item ORDER BY 2 DESC, 1', tipo, deDia, dia);
  const [atual, passado, passadoInteiro, porHora, paginas, aparelhos, origens, doJogo, jogosAntes, sempre, cheia] = await Promise.all([
    porPasso(de, hora),
    // Até a mesma hora: comparar um dia pela metade com um dia inteiro sempre pareceria queda.
    compara ? todos<{ item: Medida; vezes: number }>("SELECT item, SUM(vezes) AS vezes FROM contagens WHERE tipo = 'hora' AND quando BETWEEN ? AND ? AND item <> 'gravacoes' GROUP BY item", de - atras, ate) : [],
    compara ? porPasso(de - atras, de - 1) : [],
    todos<{ h: number; vezes: number }>("SELECT quando % 24 AS h, SUM(vezes) AS vezes FROM contagens WHERE tipo = 'hora' AND quando BETWEEN ? AND ? AND item = 'visitas' GROUP BY 1", de, hora),
    porItem('pagina'), porItem('aparelho'), porItem('origem'),
    todos<{ tipo: 'comecou' | 'terminou' | 'venceu' | 'segundos'; item: string; vezes: number }>("SELECT tipo, item, SUM(vezes) AS vezes FROM contagens WHERE tipo IN ('comecou', 'terminou', 'venceu', 'segundos') AND quando BETWEEN ? AND ? GROUP BY tipo, item", deDia, dia),
    compara ? todos<Item>("SELECT item, SUM(vezes) AS vezes FROM contagens WHERE tipo = 'comecou' AND quando BETWEEN ? AND ? GROUP BY item", deDia - atras / 24, Math.floor(ate / 24)) : [],
    todos<{ item: string; vezes: number }>("SELECT jogo AS item, vezes FROM jogadas WHERE periodo = 'tudo'"),
    contagemCheia(banco, agora),
  ]);
  const agrupar = (linhas: { chave: number; item: Medida; vezes: number }[]) => { const m = new Map<number, Medidas>(); for (const l of linhas) { const x = m.get(l.chave) ?? nada(); x[l.item] = l.vezes; m.set(l.chave, x); } return m; };
  const porChave = agrupar(atual), antes = agrupar(passadoInteiro), recuo = chaves.length * (grao === 'semana' ? 7 : 1), ultima = grao === 'hora' ? hora : Infinity;
  const serie = chaves.map((chave): Ponto => ({ chave, agora: porChave.get(chave) ?? nada(), ...(compara ? { antes: antes.get(chave - recuo) ?? nada() } : {}), ...(chave > ultima ? { futuro: true as const } : {}) }));
  const total = nada(), totalAntes = nada();
  for (const p of serie) for (const m of MEDIDAS) total[m] += p.agora[m];
  for (const l of passado) totalAntes[l.item] = l.vezes;
  const horas = Array<number>(24).fill(0); for (const l of porHora) horas[l.h] = l.vezes;
  const de4 = (tipo: string, jogo: string) => doJogo.find(l => l.tipo === tipo && l.item === jogo)?.vezes ?? 0, acha = (l: Item[], jogo: string) => l.find(x => x.item === jogo)?.vezes ?? 0;
  return {
    ligado: true, periodo, grao, desde: primeira === null ? null : Math.floor(primeira / 24), compara, cheia, serie, total, ...(compara ? { antes: totalAntes } : {}), horas,
    dias: primeira === null ? 0 : dia - Math.max(deDia, Math.floor(primeira / 24)) + 1, paginas, aparelhos, origens,
    jogos: IDS.map(jogo => ({ jogo, comecou: de4('comecou', jogo), antes: acha(jogosAntes, jogo), terminou: de4('terminou', jogo), venceu: de4('venceu', jogo), segundos: de4('segundos', jogo), sempre: acha(sempre, jogo) }))
      .sort((a, b) => b.comecou - a.comecou || b.sempre - a.sempre),
  };
}

/** Escrito para a planilha já dentro do banco: o servidor gratuito tem 10 ms por pedido, e montar milhares de linhas aqui passaria disso.
 * Um apelido começado por "=" viraria fórmula ao abrir a planilha. O ponto e vírgula é como o Excel em português separa. */
const seguro = (c: string) => `'"' || CASE WHEN substr(${c}, 1, 1) IN ('=', '+', '-', '@', char(9), char(13)) THEN '''' ELSE '' END || replace(${c}, '"', '""') || '"'`;
const soma = (coluna: string, ...itens: string[]) => itens.map(i => `SUM(CASE ${coluna} WHEN '${i}' THEN vezes ELSE 0 END)`).join(', ');
/** Título, colunas e o resto da consulta. */
const PLANILHAS: Record<string, [titulo: string, colunas: string, resto: string]> = {
  visitas: ['data;hora;visitas;pessoas;paginas;partidas', `date(quando * 3600, 'unixepoch'), quando % 24, ${soma('item', ...MEDIDAS)}`, "FROM contagens WHERE tipo = 'hora' GROUP BY quando ORDER BY quando DESC"],
  paginas: ['data;tipo;item;vezes', "date(quando * 86400, 'unixepoch'), tipo, item, vezes", "FROM contagens WHERE tipo IN ('pagina', 'aparelho', 'origem') ORDER BY quando DESC, tipo, vezes DESC"],
  jogos: ['data;jogo;comecaram;terminaram;venceram;segundos', `date(quando * 86400, 'unixepoch'), item, ${soma('tipo', 'comecou', 'terminou', 'venceu', 'segundos')}`, "FROM contagens WHERE tipo IN ('comecou', 'terminou', 'venceu', 'segundos') GROUP BY quando, item ORDER BY quando DESC, item"],
  ranking: ['data;jogo;apelido;pontos;segundos;situacao', `date(dia * 86400, 'unixepoch'), jogo, ${seguro('apelido')}, pontos, segundos, CASE removida WHEN 1 THEN 'pessoa fora do ranking' ELSE situacao END`, 'FROM resultados JOIN perfis USING (jogador) ORDER BY dia DESC, jogo, pontos DESC'],
  erros: ['data;pagina;tipo;detalhe;aparelho;vezes', `date(dia * 86400, 'unixepoch'), pagina, tipo, ${seguro('detalhe')}, aparelho, vezes`, 'FROM erros ORDER BY dia DESC, vezes DESC'],
};
export const LINHAS_DA_PLANILHA = 15_000;
export async function fazerPlanilha(banco: Banco, qual: string): Promise<string | null> {
  if (!Object.hasOwn(PLANILHAS, qual)) return null;
  const [titulo, colunas, resto] = PLANILHAS[qual]!, nomes = titulo.split(';').map((_, i) => `c${i}`);
  const r = await banco.prepare(`WITH t(${nomes.join(', ')}) AS (SELECT ${colunas} ${resto} LIMIT ${LINHAS_DA_PLANILHA + 1})
    SELECT COUNT(*) AS n, group_concat(linha, char(13, 10)) AS texto FROM (SELECT ${nomes.join(" || ';' || ")} AS linha FROM t LIMIT ${LINHAS_DA_PLANILHA + 1})`).first<{ n: number; texto: string | null }>();
  const cortou = (r?.n ?? 0) > LINHAS_DA_PLANILHA ? 'Esta planilha traz só as linhas mais novas. As mais antigas não couberam.\r\n' : '';
  // A marca do começo diz ao Excel que os acentos estão em UTF-8.
  return `\uFEFF${titulo}\r\n${r?.texto ? `${r.texto}\r\n` : ''}${cortou}`;
}
