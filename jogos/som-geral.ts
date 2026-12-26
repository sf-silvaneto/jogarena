// Som desligado e volume de 0 a 100% escolhidos em um jogo valem para todos. Defenda o Fogo recebe este arquivo na montagem.
const CHAVE = 'jogarena.mudo'
const ler = (c: string): string => { try { return localStorage.getItem(c) ?? '' } catch { return '' } }
const gravar = (c: string, v: string): void => { try { localStorage.setItem(c, v) } catch { /* aba anonima: vale so agora */ } }
/** Antes cada jogo guardava o seu: quem ja tinha desligado em algum continua sem som. */
export const comecaMudo = (): boolean => ler(CHAVE) ? ler(CHAVE) === '1' : ['brasa', 'poeira', 'mar-bravo'].some(j => ler(`${j}.mudo`) === '1')

// Ate dezembro de 2026 eram tres niveis com nome. O numero ao lado soa igual.
const ANTIGOS: Record<string, number> = { alto: 100, 'médio': 65, baixo: 40 }
const PASSO = 5
/** O zero nao fica guardado: ele e o som desligado, e ligar de novo volta ao volume de antes. */
export function lerVolume(texto: string): number {
  const n = ANTIGOS[texto] ?? (texto ? Number(texto) : 100)
  return Number.isFinite(n) ? Math.min(100, Math.max(PASSO, Math.round(n))) : 100
}
let volume = lerVolume(ler('jogarena.volume'))
/** Quanto do som passa: 1 em 100%. Ao quadrado, porque o ouvido acha 50% quase igual a 100% quando a conta e direta. */
export const volumeGeral = (): number => (volume / 100) ** 2

let previa: AudioContext | undefined
/** Um toque curto no volume escolhido: na pausa o jogo esta calado, e sem isto nao da para comparar. */
function amostraDoSom(): void {
  if (typeof AudioContext === 'undefined') return
  try {
    const c = previa ??= new AudioContext(); void c.resume().catch(() => { /* sem som, sem amostra */ })
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + .02
    o.type = 'triangle'; o.frequency.value = 620; g.gain.setValueAtTime(Math.max(.0006, .3 * volumeGeral()), t); g.gain.exponentialRampToValueAtTime(.0005, t + .25)
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + .26); o.onended = () => { void c.suspend().catch(() => { /* ja parou */ }) }
  } catch { /* sem som */ }
}

/** Liga o volume da pausa, o botao de som da abertura e a tecla M. ajustar recebe se fica mudo; o volume sai de volumeGeral. */
export function ligarSom(som: { readonly mudo: boolean; ajustar(mudo: boolean): void }): { alternar(): void } {
  const e = (id: string) => document.getElementById(id)!, campo = e('volume') as HTMLInputElement, botao = e('som'), inicio = e('som-inicio')
  const pintar = () => {
    const v = som.mudo ? 0 : volume
    campo.value = String(v); campo.style.setProperty('--v', String(v)); campo.setAttribute('aria-valuetext', `${v}%`); e('volume-valor').textContent = `${v}%`
    botao.setAttribute('aria-pressed', String(!som.mudo)); inicio.setAttribute('aria-pressed', String(!som.mudo)); inicio.textContent = `Som: ${som.mudo ? 'desligado' : `${v}%`}`
  }
  const mudar = (mudo: boolean) => { som.ajustar(mudo); gravar(CHAVE, mudo ? '1' : '0'); pintar() }
  const alternar = () => mudar(!som.mudo)
  for (const b of [botao, inicio]) b.addEventListener('click', () => { alternar(); if (!som.mudo) amostraDoSom() })
  campo.addEventListener('input', () => { const v = Number(campo.value); if (v) { volume = lerVolume(String(v)); gravar('jogarena.volume', String(volume)) } mudar(!v) })
  campo.addEventListener('change', () => { if (!som.mudo) amostraDoSom() })
  addEventListener('keydown', ev => { if (ev.code !== 'KeyM' || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return; alternar() })
  pintar()
  return { alternar }
}

/** Direcional para os lados, com o volume escolhido: de 10 em 10. Falso se o foco esta em outro lugar. */
export function passoNoVolume(lado: number): boolean {
  const campo = document.activeElement
  if (!lado || !(campo instanceof HTMLInputElement) || campo.id !== 'volume') return false
  campo.value = String(Number(campo.value) + lado * 10)
  for (const ev of ['input', 'change']) campo.dispatchEvent(new Event(ev))
  return true
}
