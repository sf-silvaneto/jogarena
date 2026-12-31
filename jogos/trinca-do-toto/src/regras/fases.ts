// As 1.036 fases de Rufus Crush: 36 feitas a mao pelo autor e 1.000 geradas e afinadas por ele. fases.txt sai de ferramentas/fases-do-toto.mjs: nao edite a mao.
import texto from './fases.txt?raw';

export type Objetivo = { e: 'pontos'; n: number } | { e: 'peca'; tipo: number; n: number } | { e: 'lama' } | { e: 'ossos'; n: number } | { e: 'caixas' };
export interface Fase { /** No facil, no normal e no dificil. */ jogadas: [number, number, number]; paleta: number[]; objetivos: Objetivo[]; desenho: string; /** Pontos para duas e tres patinhas. */ patas: [number, number]; dica: number }

const linhas = texto.trim().split('\n'), lidas = new Map<number, Fase>();
export const FASES = linhas.length, POR_CAPITULO = 6, CAPITULOS = Math.ceil(FASES / POR_CAPITULO);
export type Lugar = 'quintal' | 'parque' | 'lago' | 'lama' | 'casa' | 'noite';
const LUGARES: Lugar[] = ['quintal', 'parque', 'lago', 'lama', 'casa', 'noite'];
export const capituloDe = (fase: number) => Math.floor(fase / POR_CAPITULO);
/** Todo dia do Totó passa pelos seis lugares. O ultimo capitulo e curto, e e a hora de dormir. */
export const lugarDo = (capitulo: number): Lugar => capitulo === CAPITULOS - 1 ? 'noite' : LUGARES[capitulo % 6]!;
export const diaDo = (capitulo: number) => Math.floor(capitulo / 6) + 1;

function objetivo(t: string): Objetivo {
  if (t === 'L') return { e: 'lama' }; if (t === 'C') return { e: 'caixas' }; if (t[0] === 'P') return { e: 'pontos', n: +t.slice(1) }; if (t[0] === 'O') return { e: 'ossos', n: +t.slice(1) };
  const [tipo, n] = t.split(':').map(Number); return { e: 'peca', tipo: tipo!, n: n! };
}
export function faseDe(n: number): Fase {
  let f = lidas.get(n); if (f) return f; const [jogadas, paleta, objetivos, desenho, patas, dica] = linhas[n]!.split('|') as [string, string, string, string, string, string];
  f = { jogadas: jogadas.split(',').map(Number) as Fase['jogadas'], paleta: [...paleta].map(Number), objetivos: objetivos.split(' ').map(objetivo), desenho, patas: patas.split(',').map(Number) as Fase['patas'], dica: +dica }; lidas.set(n, f); return f;
}
