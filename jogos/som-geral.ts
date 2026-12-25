// Som desligado em um jogo vale para todos. O Brasa tem a propria copia em 72-ui.js.
const CHAVE = 'jogarena.mudo'
const ler = (c: string): string => { try { return localStorage.getItem(c) ?? '' } catch { return '' } }
/** Antes cada jogo guardava o seu: quem ja tinha desligado em algum continua sem som. */
export const comecaMudo = (): boolean => ler(CHAVE) ? ler(CHAVE) === '1' : ['brasa', 'poeira', 'mar-bravo'].some(j => ler(`${j}.mudo`) === '1')
export function guardarMudo(mudo: boolean): void { try { localStorage.setItem(CHAVE, mudo ? '1' : '0') } catch { /* aba anonima: vale so agora */ } }
