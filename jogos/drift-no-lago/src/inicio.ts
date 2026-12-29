// Abertura: aviso no celular, mapa visto de cima e carga da pista. O jogo em 3D so entra depois, em jogo.ts.
import './jogo.css'
import { colorir, cartaDoDia, cartaNoConvite, diaDeHoje } from '../../comum/album.ts'
import { criarTutorial } from '../../comum/tutorial.ts'
import { lerControle, naCorrida, vigiarControle } from './controle.ts'
import { length } from './map.ts'
import { course, mapHeight, mapPoint, mapWidth, pickRoad } from './mapProjection.ts'
import { sound } from './sound.ts'
import { REGRAS } from '../../cadastro.ts'
import { setasNasTelas } from '../../comum/menu-de-pausa.ts'
import { ligarSom } from '../../comum/som-geral.ts'
import { fraseDoTempo, ler, tempoAcabou } from '../../comum/tempo.ts'
import { $, avisar, DESAFIO, DIA, HASH, META, numero, TESTE } from './telas.ts'

// O iPad pode se apresentar como Mac.
const celular = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const mapa = $('map'), aerea = $('aerial'), marca = $('marker'), carga = $('loading')
const som = sound()
const tutorial = criarTutorial('drift-no-lago', () => lerControle() ? 'controle' : 'teclado')
const parar = new AbortController()
const fracao = (f: number) => { carga.style.setProperty('--ready', String(f)); carga.querySelector('.c-parte')!.textContent = Math.round(f * 100) + '%' }

document.documentElement.dataset.abriu = '1' // ver ferramentas/montar/aviso-de-carga.mjs
let largada = DIA ? DESAFIO.largada * length : 0, comecou = false, baixa: Promise<void> | undefined
/** Quanto ja desceu e quanto ja subiu para a placa: as duas coisas andam juntas. */
const parte = { desceu: 0, subiu: 0 }
const andou = (qual: keyof typeof parte, f: number) => { parte[qual] = f; fracao(.05 + .6 * parte.desceu + .33 * parte.subiu) }
/** Poe os arquivos da pista na fila de download, uma vez so. O que falhar aqui e pedido de novo por quem precisar dele. */
function baixar() {
  return baixa ??= import('./materials.ts').then(m => { m.preloadScene(parar.signal, f => andou('desceu', f)).catch(() => {}) })
}
/** Sem placa de video, o navegador desenha pelo processador: a pista baixaria inteira para travar ou nem abrir. */
function videoFraco(): boolean {
  if (HASH.has('tentar') || TESTE && !HASH.has('fraco')) return false
  const c = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
  c?.getExtension('WEBGL_lose_context')?.loseContext()
  return !c || HASH.has('fraco') && TESTE
}
async function jogar() {
  if (comecou || tempoAcabou()) return
  if (videoFraco()) return avisar('Este computador pode não aguentar', `${REGRAS['drift-no-lago'].nome} pede placa de vídeo. ${carga.querySelector('.c-peso span')!.textContent} Neste navegador, a aceleração de vídeo está desligada ou não existe. Você pode ligá-la nas configurações dele.`, 'Tentar mesmo assim', `${location.pathname}#${[HASH, 'direto=1&tentar=1'].filter(String).join('&')}`)
  comecou = true
  som.unlock()
  document.body.classList.remove('mapping')
  mapa.hidden = true
  carga.hidden = false
  // Na primeira vez, da para ler enquanto a pista abre.
  if (!tutorial.visto) tutorial.primeira(() => { som.unlock(); document.querySelector('canvas')!.focus({ preventScroll: true }) }, META, DIA)
  try {
    // O cenario vai sendo montado enquanto os arquivos descem.
    await baixar().catch(() => { baixa = undefined })
    const { abrir } = await import('./jogo.ts')
    await abrir(som, largada, f => andou('subiu', f))
    carga.hidden = true
    if (tutorial.aberto) tutorial.focar()
  } catch (e) {
    console.error(e)
    avisar('Não deu para abrir a pista', `Confira a internet e tente de novo. ${REGRAS['drift-no-lago'].nome} também precisa de um computador com placa de vídeo razoável.`, 'Tentar de novo', location.href)
  }
}
function escolher(s: number) {
  largada = s
  const p = mapPoint(s)
  marca.style.left = p.x / mapWidth * 100 + '%'
  marca.style.top = p.y / mapHeight * 100 + '%'
}
function mostrarMapa() {
  const foto = aerea.querySelector('img')!, traco = aerea.querySelector('svg')!
  foto.src = new URL('../assets/mapa.webp', import.meta.url).href
  traco.setAttribute('viewBox', `0 0 ${mapWidth} ${mapHeight}`)
  traco.querySelector('polyline')!.setAttribute('points', course.map(p => p.x + ',' + p.y).join(' '))
  document.body.classList.add('mapping')
  mapa.hidden = false
  $('jogar').focus({ preventScroll: true })
  escolher(largada)
  let escala = 1
  new ResizeObserver(() => {
    escala = Math.min(mapa.clientWidth / mapWidth, mapa.clientHeight / mapHeight)
    aerea.style.width = mapWidth * escala + 'px'
    aerea.style.height = mapHeight * escala + 'px'
    aerea.style.transform = 'translate(-50%, -50%)'
  }).observe(mapa)
  mapa.addEventListener('click', e => {
    const r = aerea.getBoundingClientRect()
    const s = pickRoad(mapPoint(0).set((e.clientX - r.left) / escala, (e.clientY - r.top) / escala), Math.max(22, 14 / escala))
    if (s !== undefined && !DIA) escolher(s % length)
  })
  // A pista pesa 60 MB: so baixa quando a pessoa toca em Jogar.
}

function comecar() {
  if (celular) return avisar()
  if (!document.createElement('canvas').getContext('webgl2'))
    return avisar('Este navegador não abre o jogo em 3D', 'Atualize o navegador ou ligue a aceleração de vídeo nas configurações dele.', 'Escolher outro jogo', '/')
  if (META) { $('convite').textContent = `Você foi desafiado! Faça mais de ${numero(META)} pontos em uma volta.${cartaNoConvite('drift-no-lago', DIA)}`; $('convite').hidden = false }
  else if (DIA) { $('convite').textContent = DIA === diaDeHoje() ? `Desafio do dia: faça ${numero(DESAFIO.meta)} pontos largando daqui e ganhe a carta ${cartaDoDia(DIA).nome}.` : `Desafio de outro dia: faça ${numero(DESAFIO.meta)} pontos largando daqui. Este não dá mais carta.`; $('convite').hidden = false }
  else if (Number(ler('drift-no-lago.recorde')) > 0) { $('convite').textContent = `Seu recorde: ${numero(Number(ler('drift-no-lago.recorde')))} pontos`; $('convite').hidden = false }
  colorir($('convite'))
  const fim = tempoAcabou()
  if (fim) { $('jogar').hidden = true; $('peso').textContent = `${fraseDoTempo()} O limite de hoje acabou. Até amanhã!` }
  $('jogar').addEventListener('click', jogar)
  addEventListener('keydown', e => {
    if (comecou || e.key !== 'Enter' || e.repeat || (e.target instanceof Element && e.target.closest('a, button'))) return
    void jogar()
  })
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })))
  ligarSom(som)
  setasNasTelas()
  // Enquanto a pista carrega, o Esc ja abre o menu, com o que da para fazer sem a corrida. Depois, quem cuida e o jogo.ts.
  const carregando = (): boolean => comecou && !carga.hidden && !tutorial.aberto
  const menu = (abrir: boolean) => {
    for (const id of ['recomecar', 'encerrar', 'mais-tempo', 'esgotou']) $(id).hidden = true
    $('pausa-tempo').textContent = 'A pista continua carregando.'
    $('pausa').hidden = !abrir
    if (abrir) $('continuar').focus({ preventScroll: true })
  }
  $('continuar').addEventListener('click', () => { if (carregando()) menu(false) })
  addEventListener('keydown', e => {
    if ((e.code !== 'Escape' && e.code !== 'KeyP') || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !carregando()) return
    e.preventDefault()
    menu(!!$('pausa').hidden)
  })
  naCorrida.fecharTutorial = tutorial.fechar
  vigiarControle()
  if (HASH.has('direto') && !fim) void jogar()
  else mostrarMapa()
}
comecar()
