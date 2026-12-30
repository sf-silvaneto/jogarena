// Tempo jogado no dia e limite, guardados só neste aparelho.
// As chaves e a conta também existem em jogos/defenda-o-fogo/src/65-tempo.js e jogos/{drift-na-serra,drift-no-lago}/src/tempo.ts. Mude nos quatro.
import { useGuardado, useSementeDoDia } from './desafio';

const TEMPO = 'jogarena.tempo', LIMITE = 'jogarena.limite';
export const opcoes = [5, 10, 15, 30, 45, 60, 90, 120] as const;

export function porExtenso(minutos: number): string {
  if (minutos < 60) return minutos === 1 ? '1 minuto' : `${minutos} minutos`;
  const h = Math.floor(minutos / 60), m = minutos % 60;
  return `${h === 1 ? '1 hora' : `${h} horas`}${m ? ` e ${porExtenso(m)}` : ''}`;
}
/** Minutos completos jogados hoje. Nulo na página gerada. */
export function useMinutosDeHoje(): number | null {
  const [dia, segundos] = useGuardado(TEMPO).split(':').map(Number), hoje = useSementeDoDia();
  if (hoje === null) return null;
  return dia === hoje && segundos !== undefined && segundos > 0 ? Math.floor(segundos / 60) : 0;
}
/** Quanto falta hoje, em minutos, contando os que a pessoa já pediu a mais. Nulo sem limite ou na página gerada. */
export function useFalta(): { minutos: number; pediu: boolean } | null {
  const [dia, segundos, extra] = useGuardado(TEMPO).split(':').map(Number), hoje = useSementeDoDia(), limite = useLimite();
  if (hoje === null || !limite) return null;
  const s = dia === hoje && segundos ? segundos : 0, x = dia === hoje && extra ? extra : 0;
  return { minutos: Math.max(0, Math.ceil(((limite + x) * 60 - s) / 60)), pediu: x > 0 };
}
export function useLimite(): number {
  const m = Math.floor(Number(useGuardado(LIMITE)));
  return m > 0 && m <= 1440 ? m : 0;
}
/** Zero tira o limite. Devolve falso se o navegador não deixou guardar. */
export function escolherLimite(minutos: number): boolean {
  try {
    if (minutos) localStorage.setItem(LIMITE, String(minutos));
    else localStorage.removeItem(LIMITE);
  } catch {
    return false;
  }
  window.dispatchEvent(new Event('jogarena:guardado'));
  return true;
}
/** Para botão e anel: "45 min", "1 hora", "1h30". */
export function curto(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;
  const h = Math.floor(minutos / 60), m = minutos % 60;
  return m ? `${h}h${String(m).padStart(2, '0')}` : h === 1 ? '1 hora' : `${h} horas`;
}
