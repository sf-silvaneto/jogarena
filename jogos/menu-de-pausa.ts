// O que o menu de pausa do Poeira, do Cerejeira Drift e do Mar Bravo tem em comum. O do Brasa fica em 65-tempo.js e 66-controle.js.
// Os quatro mostram, na ordem: Continuar, Recomeçar, Encerrar, Como jogar, as opções e Sair para a Jogarena.
const $ = (id: string) => document.getElementById(id)!

/** Setas para cima e para baixo andam pelos botões da pausa. O Enter já é do navegador. */
export function setasNaPausa() {
  addEventListener('keydown', e => {
    const passo = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0, tutorial = document.getElementById('tutorial')
    if (!passo || $('pausa').hidden || (tutorial && !tutorial.hidden)) return
    e.preventDefault()
    const l = [...$('pausa').querySelectorAll<HTMLElement>('button, a[href]')].filter(b => b.offsetParent), i = l.indexOf(document.activeElement as HTMLElement)
    l[i < 0 ? 0 : (i + passo + l.length) % l.length]?.focus()
  })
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
