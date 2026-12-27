// Pecas comuns da abertura e do jogo.
import { desafioDe } from '../../comum/album.ts'
import { criarMissoes } from '../../comum/missoes.ts'

export const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E
export const HASH = new URLSearchParams(location.hash.slice(1))
/** Pontos do desafio recebido por link, ou zero. */
export const META = Math.min(999999, Math.max(0, Math.floor(Number(HASH.get('meta'))) || 0))
/** Dia do desafio que veio no endereco, ou zero. O link de ontem ainda larga no mesmo lugar, mas nao vale carta. */
export const DIA = Math.min(99999, Math.max(0, Math.floor(Number(HASH.get('dia'))) || 0))
export const DESAFIO = desafioDe('drift-no-lago', DIA)
export const missoes = criarMissoes('drift-no-lago', DIA)
export const TESTE = import.meta.env.MODE === 'teste'
export const numero = (n: number) => Math.round(n).toLocaleString('pt-BR')
export const relogio = (ms: number) => {
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Para tudo e mostra um aviso com um caminho a seguir. Sem textos, e o aviso de celular que ja esta na pagina. */
export function avisar(titulo?: string, texto?: string, acao?: string, destino?: string) {
  document.body.className = ''
  for (const id of ['loading', 'map', 'pausa', 'fim', 'tutorial']) $(id).hidden = true
  for (const e of document.querySelectorAll<HTMLElement>('header, #tela, #north')) e.hidden = true
  if (titulo) {
    const a = $<HTMLAnchorElement>('aviso-acao')
    $('aviso-titulo').textContent = titulo
    $('aviso-texto').textContent = texto!
    a.textContent = acao!
    a.href = destino!
    // Mesma pagina: trocar so o que vem depois do # nao recarrega sozinho.
    if (a.pathname === location.pathname) a.addEventListener('click', e => { e.preventDefault(); location.replace(a.href); location.reload() })
  }
  $('aviso').hidden = false
  $('aviso-acao').focus()
}
