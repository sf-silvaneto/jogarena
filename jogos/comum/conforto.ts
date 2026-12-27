// Menos movimento e luzes: uma escolha so, no site (Meu progresso), que vale para todos os jogos. Sem escolha, vale a do aparelho.
// Defenda o Fogo recebe este arquivo pela montagem; por isso, sem import aqui.
const CALMO = 'jogarena.calmo'
/** As opcoes da pausa de cada jogo. Quem mexe nelas depois decide so aquele jogo. */
const DOS_JOGOS = ['defenda-o-fogo.claroes', 'resgate-no-temporal.raios', 'resgate-no-temporal.suave', 'samurai-saltador.balanco', 'voo-na-costa.balanco', 'axolote-na-tinta.balanco', 'bike-na-ladeira.balanco', 'rasante-na-montanha.balanco', 'manobras-na-neve.balanco', 'kart-dos-bichos.balanco', 'rali-na-chuva.balanco', 'robos-no-subsolo.tremor', 'do-lago-ao-farol.balanco', 'saltos-no-canion.balanco', 'duelo-de-dragoes.balanco']

export function menosMovimento(): boolean {
  let v = ''
  try { v = localStorage.getItem(CALMO) ?? '' } catch { /* aba anonima: fica a escolha do aparelho */ }
  return v ? v === '1' : matchMedia('(prefers-reduced-motion: reduce)').matches
}
/** Vale para todos: apaga as escolhas antigas de cada jogo. Falso se o navegador nao deixou guardar. */
export function escolherMovimento(menos: boolean): boolean {
  try { localStorage.setItem(CALMO, menos ? '1' : '0'); for (const c of DOS_JOGOS) localStorage.removeItem(c); return true } catch { return false }
}
