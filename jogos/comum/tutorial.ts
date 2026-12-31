// Tutorial dentro dos jogos; Defenda o Fogo recebe este arquivo na montagem. Abre sozinho so na primeira vez, curto: a meta, o essencial e a saida.
// O texto completo abre em "Como jogar", no inicio e na pausa.
// Os textos ficam em tutoriais.json, que o site tambem usa.
import { colorir, metaDaPartida, type Jogo } from './album.ts'
import tutoriais from '../tutoriais.json'

export type Modo = 'toque' | 'teclado' | 'controle'
const $ = (id: string) => document.getElementById(id)!

export function criarTutorial(jogo: Jogo, modo: () => Modo) {
  const dados = tutoriais[jogo], comandos: Partial<Record<Modo, string[][]>> = dados.comandos, chave = `${jogo}.tutorial`
  const el = $('tutorial'), ok = $('tt-ok')
  let depois: (() => void) | undefined, visto = false
  try { visto = localStorage.getItem(chave) === '1' } catch { /* aba anonima: mostra uma vez por visita */ }
  const criar = (tag: string, texto: string) => Object.assign(document.createElement(tag), { textContent: texto })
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
  function mostrar(botao: string, aoFechar: (() => void) | undefined, curto: boolean, meta: ReturnType<typeof metaDaPartida>) {
    depois = aoFechar
    ok.textContent = botao
    $('tt-titulo').textContent = meta?.titulo ?? 'Como jogar'
    $('tt-meta').textContent = meta?.texto ?? ''
    $('tt-meta').hidden = !meta
    colorir($('tt-meta'))
    $('tt-resumo').textContent = curto ? dados.primeira : dados.resumo
    $('tt-passos').hidden = curto
    $('tt-mais').hidden = $('tt-sair').hidden = !curto
    $('tt-mais').textContent = modo() === 'teclado' ? 'Esc abre o menu, com mais dicas.' : 'Na pausa há mais dicas.'
    // canhoto (menu-de-pausa.ts): os botoes trocaram de lado, e os textos do toque acompanham
    const OUTRO: Record<string, string> = { esquerd: 'direit', direit: 'esquerd' }, trocado = modo() === 'toque' && document.body.classList.contains('canhoto')
    const lado = (s: string) => trocado ? s.replace(/esquerd|direit/g, q => OUTRO[q]!) : s
    $('tt-comandos').replaceChildren(...(comandos[modo()] ?? comandos.teclado!).filter(([tecla]) => !curto || dados.essenciais.includes(tecla)).map(([tecla, acao]) => {
      const d = document.createElement('div')
      d.append(criar('dt', lado(tecla)), criar('dd', lado(acao)))
      return d
    }))
    el.hidden = false
    $('tt-titulo').parentElement!.scrollTop = 0
    ok.focus({ preventScroll: true })
  }
  return {
    get aberto() { return !el.hidden },
    get visto() { return visto },
    fechar,
    focar() { ok.focus({ preventScroll: true }) },
    /** Antes da primeira partida. amigo e dia: ver metaDaPartida. */
    primeira(comecar: () => void, amigo: number, dia: number) { mostrar('Começar', comecar, true, metaDaPartida(jogo, amigo, dia)) },
    abrir(aoFechar: () => void) { mostrar('Voltar', aoFechar, false, null) }
  }
}
