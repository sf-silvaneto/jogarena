// Hoje, semana, mês, ano e desde o começo, no horário de Brasília. Usado pelos mais jogados e pelo ranking.
export const PERIODOS = ['hoje', 'semana', 'mes', 'ano', 'tudo'] as const;
export type Periodo = (typeof PERIODOS)[number];

/** A chave de cada período em que o dia cai. A semana começa na segunda. */
export function chaves(dia: number): Record<Periodo, string> {
  const data = new Date(dia * 86_400_000).toISOString();
  return { hoje: `d${dia}`, semana: `s${dia - ((dia + 3) % 7)}`, mes: `m${data.slice(0, 7)}`, ano: `a${data.slice(0, 4)}`, tudo: 'tudo' };
}
