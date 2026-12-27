// O que os menus dos jogos fazem em comum. O que aparece neles fica em ferramentas/montar/telas.mjs. Defenda o Fogo recebe este arquivo na montagem
// e usa as setas; o estado e a pergunta antes de encerrar dele ficam em 65-tempo.js.
// Todos mostram, na ordem: Continuar, Recomeçar, Encerrar, Como jogar, Sair para a Jogarena e as opções. O desenho, comum à abertura, ao tutorial e ao resultado, fica em telas.css.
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

/** Encerrar pergunta antes, no próprio botão. Com o limite do dia esgotado, vai direto. */
export function encerrarComCerteza(direto: () => boolean, encerrar: () => void) {
  const b = $('encerrar'), nome = b.textContent!
  let volta = 0
  const desistir = () => { clearTimeout(volta); volta = 0; b.textContent = nome }
  b.addEventListener('click', () => {
    if (!direto() && !volta) { b.textContent = 'Encerrar mesmo?'; volta = window.setTimeout(desistir, 5000); return }
    desistir()
    encerrar()
  })
  b.addEventListener('blur', desistir)
}

/** Nos jogos que nao usam o mouse, a setinha some na partida e volta na pausa, no resultado e em qualquer aviso. */
export const esconderSeta = (jogando: boolean) => { document.body.classList.toggle('sem-seta', jogando); };
