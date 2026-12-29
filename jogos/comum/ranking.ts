// Oferta de entrar no ranking do dia, na tela de resultado do Drift na Serra, do Drift no Lago e do Resgate no Temporal. O Defenda o Fogo tem a sua (64-ranking.js).
// So conversa com o servidor nas partidas do desafio de hoje, e so mostra a pontuacao de quem tocar em entrar.
import { conviteDoRanking, desafioDe, diaDeHoje, lerValor, type Jogo } from './album.ts'
import { contarFim } from './contar.ts'
import './ranking.css'

interface Lugar { posicao: number; total: number; pontos: number }
interface Resposta { ligado?: boolean; partida?: string; apelidos?: string[]; conferindo?: boolean; dia?: number; apelido?: string; posicao?: number; total?: number; pontos?: number; geral?: Lugar; erro?: { codigo: string; mensagem: string } }

const ler = (k: string) => { try { return localStorage.getItem(k) ?? '' } catch { return '' } }
const gravar = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* sem guardar, vale so agora */ } }
let codigo = ''
/** Prova que os pontos sao deste aparelho. So nasce quando a pessoa entra no ranking. */
function meuCodigo() {
  codigo = ler('jogarena.jogador') || codigo
  if (!/^[0-9a-f]{32}$/.test(codigo)) {
    codigo = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('')
    gravar('jogarena.jogador', codigo)
  }
  return codigo
}
const enviar = (rota: string, corpo: object) => fetch('/api/' + rota, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })
  .then(async r => ({ ok: r.ok, corpo: (await r.json()) as Resposta }))

export function criarRanking(jogo: Exclude<Jogo, 'defenda-o-fogo'>, depoisDe: HTMLElement) {
  const el = document.createElement('section')
  el.id = 'ranking'; el.hidden = true; el.setAttribute('aria-label', 'Ranking')
  el.innerHTML = `<div id="rk-escolha"><label for="rk-nome">Seu nome no ranking</label>
<input id="rk-nome" type="text" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" translate="no">
<button id="rk-trocar" type="button">Sugerir outro</button><button id="rk-entrar" type="button">Entrar no ranking</button>
<p id="rk-privado">Todos vão ver. Escreva um apelido: nada de nome completo, escola ou telefone. <a href="/privacidade/#ranking" target="_blank">Saiba mais</a></p></div>
<p id="rk-aviso" role="status"></p><a id="rk-chamar" target="_blank" rel="noopener" hidden>Chamar amigos no WhatsApp</a><p class="cuidado">Só para quem você conhece. Criança pede a um responsável.</p><a id="rk-ver" href="/jogos/${jogo}/#ranking" hidden>Ver o ranking</a>`
  depoisDe.after(el)
  const $ = <E extends HTMLElement>(id: string) => el.querySelector<E>('#' + id)!
  const nome = $<HTMLInputElement>('rk-nome'), entrar = $<HTMLButtonElement>('rk-entrar'), escolha = $('rk-escolha'), ver = $('rk-ver'), chamar = $<HTMLAnchorElement>('rk-chamar')
  const aviso = (t: string) => { $('rk-aviso').textContent = t }
  let vez = 0, doDia = false, partida = '', nomes: string[] = [], i = 0, pontos = 0, noFim = false
  const mostrar = () => { el.hidden = !partida || pontos < 1; escolha.hidden = false; ver.hidden = chamar.hidden = true; aviso('') }

  $('rk-trocar').addEventListener('click', () => { i = (i + 1) % nomes.length; nome.value = nomes[i]!; aviso('Nome sugerido: ' + nomes[i]) })
  // Escrever nao pode mexer no jogo atras da tela.
  nome.addEventListener('keyup', e => e.stopPropagation())
  nome.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); entrar.click() } })
  entrar.addEventListener('click', () => {
    const esta = vez, escrito = nome.value.trim()
    if (entrar.disabled || !partida) return
    entrar.disabled = true; aviso('Enviando...')
    enviar('pontos', { partida, jogador: meuCodigo(), apelido: escrito, pontos, avatar: ler('jogarena.avatar') }).then(({ ok, corpo: r }) => {
      if (esta !== vez) return
      if (ok) {
        const ficou = r.apelido || escrito
        partida = ''; escolha.hidden = true; ver.hidden = false
        gravar('jogarena.apelido', `${r.dia}:${ficou}`); gravar('jogarena.nome', ficou)
        aviso(r.conferindo || !r.geral ? 'Recebemos sua pontuação. Ela só aparece depois de conferida.' : `Você está em ${r.posicao}º lugar hoje, com ${lerValor(jogo, r.pontos!)}. No geral, em ${r.geral.posicao}º.`)
        if (!r.conferindo && r.posicao && r.pontos && r.dia) {
          // Este convite diz o lugar e fica no lugar do outro, que volta no proximo resultado.
          chamar.href = conviteDoRanking(jogo, r.posicao, r.pontos, r.dia); chamar.hidden = false
          const outro = document.getElementById('desafiar'); if (outro) outro.hidden = true
        }
        (chamar.hidden ? ver : chamar).focus({ preventScroll: true }); return
      }
      if (r.erro?.codigo === 'partida') escolha.hidden = true
      if (r.erro?.codigo.startsWith('apelido')) nome.focus({ preventScroll: true })
      aviso(r.erro?.mensagem ?? 'Não deu para enviar. Tente de novo.')
    }).catch(() => { if (esta === vez) aviso('Não deu para enviar. Confira a internet e tente de novo.') }).finally(() => { entrar.disabled = false })
  })
  return {
    /** No comeco de cada partida. Fora do desafio de hoje, ou com o ranking fechado, nada aparece. */
    comecar(dia: number) {
      const esta = ++vez; doDia = dia === diaDeHoje()
      partida = ''; noFim = false; el.hidden = true
      if (!doDia || !location.protocol.startsWith('http')) return
      enviar('partidas', { jogo, semente: dia }).then(({ ok, corpo: r }) => {
        if (esta !== vez || !ok || !r.ligado || !r.partida) return
        partida = r.partida
        const antigo = ler('jogarena.nome')
        nomes = [...(antigo ? [antigo] : []), ...(r.apelidos ?? [])]; i = 0; nome.value = nomes[0] ?? ''
        if (noFim) mostrar()
      }).catch(() => {})
    },
    oferecer(n: number) {
      pontos = n; noFim = true; mostrar(); contarFim(doDia && n >= desafioDe(jogo, diaDeHoje()).meta)
      // O convite do WhatsApp e so do desafio de hoje. A pista desenhada em Desenhe e Corra e a excecao: o convite e o jeito de mostrar a pista a um amigo.
      const convite = document.getElementById('desafiar'); if (convite && jogo !== 'desenhe-e-corra' && !doDia) convite.hidden = true
    },
  }
}
