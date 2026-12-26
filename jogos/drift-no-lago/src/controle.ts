// Controle nas telas: direcional escolhe, A confirma, B volta e Start pausa.
import { vigiarQueda } from '../../comum/controle-caiu.ts'
import { passoNoVolume } from '../../comum/som-geral.ts'
import { $ } from './telas.ts'

export const naCorrida = { pausar() {}, continuar() {}, pista() {}, fecharTutorial() {}, sairDoReplay() {}, pular(_segundos: number) {} }

export const lerControle = () => (navigator.getGamepads ? [...navigator.getGamepads()].find(p => p?.connected) : null) ?? undefined
function telaAberta(): HTMLElement | null {
  if (!$('tutorial').hidden) return $('tutorial')
  if (!$('loading').hidden) return null
  return ['aviso', 'pausa', 'fim', 'replay'].map(id => $(id)).find(e => !e.hidden) ?? (document.body.classList.contains('mapping') ? $('tela') : null)
}

export function vigiarControle() {
  let antes: boolean[] = [], tela: HTMLElement | null = null, desde = 0, repete = 0
  const queda = vigiarQueda()
  function olhar(agora: number) {
    requestAnimationFrame(olhar)
    const p = lerControle(), b = p ? p.buttons.map(q => q.pressed) : [], novo = (i: number) => !!b[i] && !antes[i]
    const confirma = novo(0), fecha = novo(1), pausa = novo(9), pista = novo(3), novo14 = novo(14), novo15 = novo(15)
    const y = (p?.axes[1] ?? 0) + (b[13] ? 1 : 0) - (b[12] ? 1 : 0)
    let passo = 0
    if (Math.abs(y) < .5) repete = 0
    else if (agora > repete) { passo = Math.sign(y); repete = agora + 280 }
    antes = b
    const q = queda(!$('pausa').hidden)
    if (q.caiu) naCorrida.pausar()
    $('sem-controle').hidden = !q.avisa
    const atual = telaAberta()
    if (atual !== tela) { tela = atual; desde = agora }
    if (!p) return
    if (!tela) {
      if (!$('loading').hidden) return
      if (pausa) naCorrida.pausar()
      else if (pista) naCorrida.pista()
      return
    }
    if (tela.id === 'replay' && agora - desde >= 500) {
      if (novo14 || novo15) return naCorrida.pular(novo15 ? 5 : -5)
      if (fecha) return naCorrida.sairDoReplay()
    }
    if (passoNoVolume(Number(novo15) - Number(novo14))) return
    if (!passo && !confirma && !fecha && !pausa) return
    document.body.dataset.controle = ''
    if (agora - desde < 500) return // ninguem pula o resultado sem querer
    if (tela.id === 'tutorial' && fecha) return naCorrida.fecharTutorial()
    if (tela.id === 'pausa' && (pausa || fecha)) return naCorrida.continuar()
    // O navegador pode barrar a abertura do WhatsApp pelo controle.
    const l = [...tela.querySelectorAll<HTMLElement>('button, a[href], #volume')].filter(e => e.offsetParent && (e as HTMLAnchorElement).target !== '_blank')
    const i = l.indexOf(document.activeElement as HTMLElement)
    if (passo) l[(Math.max(0, i) + passo + l.length) % l.length]?.focus()
    else if (confirma) (l[i] ?? l[0])?.click()
  }
  requestAnimationFrame(olhar)
  addEventListener('pointerdown', () => { delete document.body.dataset.controle }, true)
}
