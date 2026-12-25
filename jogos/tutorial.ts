// Resumo e tutorial dentro do Poeira e do Cerejeira Drift. Abre sozinho so na primeira vez.
// Os textos ficam em tutoriais.json, que o site e o Brasa (67-tutorial.js) tambem usam.
import tutoriais from './tutoriais.json'

export type Modo = 'toque' | 'teclado' | 'controle'
const $ = (id: string) => document.getElementById(id)!

export function criarTutorial(jogo: 'poeira' | 'cerejeira' | 'mar-bravo', modo: () => Modo) {
  const dados = tutoriais[jogo], comandos: Partial<Record<Modo, string[][]>> = dados.comandos, chave = `${jogo}.tutorial`
  const el = $('tutorial'), ok = $('tt-ok')
  let depois: (() => void) | undefined, visto = false
  try { visto = localStorage.getItem(chave) === '1' } catch { /* aba anonima: mostra uma vez por visita */ }
  const criar = (tag: string, texto: string) => Object.assign(document.createElement(tag), { textContent: texto })
  $('tt-resumo').textContent = dados.resumo
  $('tt-passos').replaceChildren(...dados.passos.map(([titulo, texto]) => {
    const li = document.createElement('li')
    li.append(criar('strong', titulo), ' ', criar('span', texto))
    return li
  }))
  function fechar() {
    if (el.hidden) return
    el.hidden = true
    visto = true
    try { localStorage.setItem(chave, '1') } catch { /* idem */ }
    const f = depois
    depois = undefined
    f?.()
  }
  ok.addEventListener('click', fechar)
  // As teclas lidas aqui nao podem dirigir nem despausar o jogo que esta atras.
  el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); fechar() } })
  return {
    get aberto() { return !el.hidden },
    get visto() { return visto },
    fechar,
    focar() { ok.focus({ preventScroll: true }) },
    abrir(botao: string, aoFechar?: () => void) {
      depois = aoFechar
      ok.textContent = botao
      $('tt-comandos').replaceChildren(...(comandos[modo()] ?? comandos.teclado!).map(([tecla, acao]) => {
        const d = document.createElement('div')
        d.append(criar('dt', tecla), criar('dd', acao))
        return d
      }))
      el.hidden = false
      el.scrollTop = 0
      ok.focus({ preventScroll: true })
    }
  }
}
