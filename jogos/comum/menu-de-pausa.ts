// O que os menus dos jogos fazem em comum. O que aparece neles fica em ferramentas/montar/telas.mjs. Defenda o Fogo recebe este arquivo na montagem
// e usa as setas; o estado e a pergunta antes de encerrar dele ficam em 65-tempo.js.
// Todos mostram, na ordem: Continuar, Recomeçar, Encerrar, Como jogar, Sair e as opções. O desenho, comum à abertura, ao tutorial e ao resultado, fica em telas.css.
import './telas.css'

const $ = (id: string) => document.getElementById(id)!

/** Como está a partida e o que falta: o número em destaque, o que ele conta e a meta do dia, a do amigo ou o recorde. */
export function mostrarEstado(numero: string, conta: string, meta: string): void {
  const p = $('pausa-estado'), b = document.createElement('b'), s = document.createElement('span')
  b.textContent = numero; s.textContent = meta
  p.replaceChildren(b, ` ${conta}`, s); p.hidden = false
}
/** A segunda linha do estado. deHoje: a meta é a do desafio de hoje. */
export const linhaDaMeta = (meta: string, deHoje: boolean, recorde: string): string => meta ? `${deHoje ? 'Meta de hoje' : 'Meta'}: ${meta}` : recorde && `Seu recorde: ${recorde}`

/** Setas para cima e para baixo andam pelos botões da tela aberta: tutorial, pausa, resultado ou abertura. O Enter já é do navegador, e as setas para os lados mudam o volume. */
export function setasNasTelas() {
  const telas = ['tutorial', 'pausa', 'fim', 'tela'].map(id => document.getElementById(id)).filter(e => e !== null)
  telaCheia(telas); canhoto()
  // O item embaixo do mouse ganha a faixa, como no teclado. Só com o mouse andando: parado, um menu que muda de altura não troca a escolha.
  let onde = ''
  for (const t of telas) t.addEventListener('pointermove', e => { const antes = onde; onde = `${e.screenX},${e.screenY}`; if (e.pointerType === 'mouse' && antes && antes !== onde) (e.target as HTMLElement).closest<HTMLElement>('.p-lista > button, .p-lista > a')?.focus({ preventScroll: true }) })
  // Na captura, porque o tutorial segura as teclas dele.
  addEventListener('keydown', e => {
    const passo = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0, tela = passo ? telas.find(t => t.getClientRects().length) : undefined
    if (!tela) return
    const l = [...tela.querySelectorAll<HTMLElement>('button, a[href], .volume, #rk-nome')].filter(b => b.offsetParent), i = l.indexOf(document.activeElement as HTMLElement)
    if (l.length < 2) return // so o Voltar: a seta rola o texto
    e.preventDefault()
    l[i < 0 ? 0 : (i + passo + l.length) % l.length]?.focus()
  }, true)
  // Fora da partida, o Esc volta para a Jogarena, como o botao da tela. Na captura: o Esc que fecha a pausa, o tutorial ou o replay encontra outra tela aberta e nao sai.
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement && e.target.type === 'text') return
    const tela = telas.find(t => t.getClientRects().length), sair = tela?.querySelector<HTMLElement>('#voltar, #fim-sair')
    if (sair) { e.preventDefault(); sair.click() }
  }, true)
}

/** Botões trocados de lado, para canhotos. Vale em todos os jogos, e a chave só aparece em tela de toque. O espelho fica em telas.css. */
function canhoto() {
  const b = document.getElementById('canhoto'), CHAVE = 'jogarena.canhoto'
  let ligado = false
  try { ligado = localStorage.getItem(CHAVE) === 'sim' } catch { /* sem guardar, vale só nesta partida */ }
  const pintar = () => { document.body.classList.toggle('canhoto', ligado); b?.setAttribute('aria-pressed', String(ligado)) }
  if (!b || !document.querySelector('#toque, #touch, .pp-touch, [data-toque]') || !matchMedia('(pointer:coarse)').matches) return
  b.hidden = false; pintar()
  b.addEventListener('click', () => { ligado = !ligado; pintar(); try { localStorage.setItem(CHAVE, ligado ? 'sim' : 'nao') } catch { /* idem */ } })
}

/** Tela cheia, na pausa. A chave só aparece onde o navegador permite: no iPhone, não. */
function telaCheia(telas: HTMLElement[]) {
  const b = document.getElementById('tela-cheia')
  type Velho = { webkitFullscreenEnabled?: boolean; webkitFullscreenElement?: Element; webkitExitFullscreen?(): void; webkitRequestFullscreen?(): void }
  const d = document as Document & Velho, raiz = document.documentElement as HTMLElement & Velho
  if (!b || !(d.fullscreenEnabled || d.webkitFullscreenEnabled) || (navigator as Navigator & { standalone?: boolean }).standalone) return
  const cheia = () => !!(d.fullscreenElement || d.webkitFullscreenElement)
  // A tela cheia do teclado (F11) é do navegador: a página percebe, mas não consegue desligar. Por isso o jogo atende o F11 e liga a dele, que a chave desliga.
  // Quem já chegou em tela cheia, com o F11 apertado em outra página, vê a chave ligada e como sair.
  const teclado = matchMedia('(display-mode: fullscreen)'), sair = document.createElement('small')
  sair.textContent = /Mac/.test(navigator.platform) ? 'Para sair, aperte Control, Command e F.' : 'Para sair, aperte F11.'
  const pintar = () => {
    const f11 = teclado.matches && !cheia()
    b.setAttribute('aria-pressed', String(cheia() || f11))
    if (f11) b.querySelector('span')!.append(sair); else sair.remove()
  }
  b.hidden = false; pintar(); teclado.addEventListener?.('change', pintar)
  /** Diz se deu certo. Recusado pelo navegador, tudo fica como estava. */
  const trocar = async () => {
    try {
      if (cheia()) { await (d.exitFullscreen ?? d.webkitExitFullscreen)!.call(d); return true }
      await (raiz.requestFullscreen ? raiz.requestFullscreen({ navigationUI: 'hide' }) : raiz.webkitRequestFullscreen!())
    } catch { return false }
    // Onde o navegador deixa, o Esc chega ao jogo: abre a pausa sem sair da tela cheia. Segurar o Esc continua saindo.
    try { await (navigator as Navigator & { keyboard?: { lock?(teclas: string[]): Promise<void> } }).keyboard?.lock?.(['Escape']) } catch { /* o Esc sai da tela cheia, e a pausa abre em mudou() */ }
    return true
  }
  b.addEventListener('click', () => { if (!teclado.matches || cheia()) void trocar() })
  let recusou = false // depois de uma recusa, o F11 volta a ser só do navegador
  addEventListener('keydown', async e => {
    if (e.key !== 'F11' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || recusou || teclado.matches && !cheia()) return
    e.preventDefault(); recusou = !await trocar()
  }, true)
  const mudou = () => {
    pintar()
    // Sem a trava do Esc, o navegador gasta a tecla para sair da tela cheia, e o jogo não a recebe: a pausa abre daqui. Defenda o Fogo não tem este botão e cuida disso em 72-ui.js.
    const pausar = document.getElementById('pausar')
    if (!cheia() && pausar?.getClientRects().length && !telas.some(t => t.getClientRects().length)) pausar.click()
  }
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, mudou)
}

/** Encerrar pergunta antes, no próprio botão. Com o limite do dia esgotado, vai direto. A pergunta fica até a pessoa ir para outro item ou fechar o menu. */
export function encerrarComCerteza(direto: () => boolean, encerrar: () => void) {
  const b = $('encerrar'), nome = b.textContent!
  let perguntou = false
  const desistir = () => { perguntou = false; b.textContent = nome }
  b.addEventListener('click', () => {
    if (!direto() && !perguntou) { perguntou = true; b.textContent = 'Encerrar mesmo?'; return }
    desistir()
    encerrar()
  })
  // Perder o foco nao serve de sinal: no iPhone, o segundo toque tira o foco do botao antes de valer, e a pergunta voltava ao comeco.
  const outro = (e: Event) => { if (perguntou && !b.contains(e.target as Node)) desistir() }
  addEventListener('pointerdown', outro, true); addEventListener('focusin', outro, true)
  new MutationObserver(() => { if (perguntou && $('pausa').hidden) desistir() }).observe($('pausa'), { attributes: true, attributeFilter: ['hidden'] })
}

/** Nos jogos que nao usam o mouse, a setinha some na partida e volta na pausa, no resultado e em qualquer aviso. */
export const esconderSeta = (jogando: boolean) => { document.body.classList.toggle('sem-seta', jogando); };
