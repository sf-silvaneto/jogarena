// Som desligado e volume escolhidos em um jogo valem para todos. O Brasa tem a propria copia em 72-ui.js.
const CHAVE = 'jogarena.mudo'
const ler = (c: string): string => { try { return localStorage.getItem(c) ?? '' } catch { return '' } }
/** Antes cada jogo guardava o seu: quem ja tinha desligado em algum continua sem som. */
export const comecaMudo = (): boolean => ler(CHAVE) ? ler(CHAVE) === '1' : ['brasa', 'poeira', 'mar-bravo'].some(j => ler(`${j}.mudo`) === '1')
export function guardarMudo(mudo: boolean): void { try { localStorage.setItem(CHAVE, mudo ? '1' : '0') } catch { /* aba anonima: vale so agora */ } }

const NIVEIS = [['alto', 1], ['médio', .45], ['baixo', .15]] as const
let nivel = Math.max(0, NIVEIS.findIndex(n => n[0] === ler('jogarena.volume')))
/** Quanto do som passa: 1 no alto. */
export const volumeGeral = (): number => NIVEIS[nivel]![1]
export const textoDoSom = (mudo: boolean): string => `Som: ${mudo ? 'desligado' : NIVEIS[nivel]![0]}`
/** Alto, médio, baixo, desligado e alto de novo. Devolve se ficou mudo. */
export function proximoSom(mudo: boolean): boolean {
  if (mudo) { nivel = 0; mudo = false } else if (nivel < NIVEIS.length - 1) nivel++; else mudo = true
  guardarMudo(mudo); try { localStorage.setItem('jogarena.volume', NIVEIS[nivel]![0]) } catch { /* aba anonima: vale so agora */ }
  return mudo
}
let previa: AudioContext | undefined
/** Um toque curto no volume escolhido: na pausa o jogo esta calado, e sem isto nao da para comparar. */
export function amostraDoSom(): void {
  if (typeof AudioContext === 'undefined') return
  try {
    const c = previa ??= new AudioContext(); void c.resume().catch(() => { /* sem som, sem amostra */ })
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + .02
    o.type = 'triangle'; o.frequency.value = 620; g.gain.setValueAtTime(.3 * volumeGeral(), t); g.gain.exponentialRampToValueAtTime(.0005, t + .25)
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + .26); o.onended = () => { void c.suspend().catch(() => { /* ja parou */ }) }
  } catch { /* sem som */ }
}
/** Liga os botoes de som da pausa e da abertura e a tecla M. */
export function ligarBotoesDeSom(som: { readonly mudo: boolean; trocar(): void; alternar(): void }): void {
  const botoes = ['som', 'som-inicio'].map(id => document.getElementById(id)!)
  const pintar = () => { for (const b of botoes) { b.textContent = textoDoSom(som.mudo); b.setAttribute('aria-pressed', String(!som.mudo)) } }
  for (const b of botoes) b.addEventListener('click', () => { som.trocar(); if (!som.mudo) amostraDoSom(); pintar() })
  addEventListener('keydown', e => { if (e.code !== 'KeyM' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; som.alternar(); pintar() })
  pintar()
}
