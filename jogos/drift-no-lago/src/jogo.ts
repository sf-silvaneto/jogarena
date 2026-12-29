// A corrida: monta o mundo do Fuji Drift, dirige, conta os pontos e mostra pausa e resultado.
import { comecou, conviteDaPartida, diaDeHoje, fraseDoResultado, lerValor, registrar } from '../../comum/album.ts'
import { contarJogada } from '../../comum/contar.ts'
import { criarRanking } from '../../comum/ranking.ts'
import * as T from 'three'
import { chaseCamera, drivingPose, renderCar } from './chase.ts'
import { circuit, driftAngle, Lap, maxTicks } from './competition.ts'
import { encerrarComCerteza, esconderSeta, linhaDaMeta, mostrarEstado } from '../../comum/menu-de-pausa.ts'
import { lerControle, naCorrida } from './controle.ts'
import { daylight, sunDirection, villageLight } from './daylight.ts'
import { drive, slip, spawn, step, type Input } from './driving.ts'
import { forestDust, gravelDust } from './dust.ts'
import { V, windTime } from './geometry.ts'
import { driveKeys, drivingInput } from './input.ts'
import { readout, updateInstruments } from './instruments.ts'
import { harbourMirror } from './lake.ts'
import { filmFormat, lens } from './lens.ts'
import { valley } from './light.ts'
import { at, bridges, frame, length, lookoutDistance, meters, nearby, views, wrap } from './map.ts'
import { FeitosDoDrift } from '../../comum/feitos-do-drift.ts'

/** A alameda das cerejeiras, a "Cherry lane" do original. */
const alameda = nearby(views[7]![1], views[7]![2]).s
import { bed, carShadow } from './materials.ts'
import { cameraDaPista, Gravacao, type Placar } from './replay.ts'
import { renderScale } from './resolution.ts'
import { roadStones } from './roadStones.ts'
import type { sound } from './sound.ts'
import { glassSpray } from './spray.ts'
import { $, DESAFIO, DIA, META, numero, missoes, relogio, TESTE } from './telas.ts'
import { esconderAvisoDoTempo, mostrarAvisoDoTempo, OUTRO_DIA } from '../../comum/aviso-de-tempo.ts'
import { criarAvisoDoTeto, faltaParaMedalha, fraseDaVolta, medalha, porcento } from '../../comum/volta.ts'
import { menosMovimento } from '../../comum/conforto.ts'
import { pararComAviso, protegerQuadro } from '../../comum/erro-no-meio.ts'
import { avisoDoTempo, contarTempo, fraseDoTempo, gravar, guardarTempo, jogouHoje, ler, maisTempo, podePedirMais, tempoAcabou } from '../../comum/tempo.ts'
import { installTerrainOcclusion } from './visibility.ts'
import { buildWorld, worldRenderer } from './world.ts'

export async function abrir(som: ReturnType<typeof sound>, largada: number, progresso: (f: number) => void) {
  const canvas = document.querySelector('canvas')!
  const calmo = menosMovimento()
  const renderer = worldRenderer(canvas)
  /** So existe o que guardar depois que a pista termina de montar. */
  let aoFalhar = () => {}
  const pararJogo = (motivo: 'erro' | 'video') => {
    renderer.setAnimationLoop(null)
    pararComAviso(motivo, () => { som.update(undefined, 0, 1, []); aoFalhar() })
  }
  canvas.addEventListener('webglcontextlost', () => pararJogo('video'))
  const fog = new T.FogExp2(0xbde2fa, .00091)
  /** Um alvo igual ao do filme da corrida: os programas dependem dele, da neblina e das luzes. */
  const warmup = new T.WebGLRenderTarget(16, 16, filmFormat(renderer))
  function preparar(scene: T.Scene) {
    scene.fog = fog
    renderer.setRenderTarget(warmup)
    renderer.compile(scene, new T.PerspectiveCamera())
    renderer.setRenderTarget(null)
    scene.fog = null
  }
  const { scene, sun, skyLight, sky, probe, props, time, roadMesh, flutter, showMeadow, vehicle, floatBoats, reflectMountains } = await buildWorld(renderer, progresso, { preparar })
  const warmSun = sun.color.clone(), clearSun = new T.Color(1, .801, .568)
  const reflectBoats = harbourMirror(renderer, scene)
  const spray = glassSpray(bed)
  const photograph = lens(renderer, sun, spray)
  const drawShadow = carShadow(vehicle.car, sunDirection)
  const motes = forestDust(scene, sun.shadow)
  const camera = new T.PerspectiveCamera(28, 1, .24, 11000)
  roadStones(scene, roadMesh.geometry, camera)
  const dust = gravelDust(renderer, scene, roadMesh.geometry, sun.shadow, spray, camera)
  installTerrainOcclusion(scene, camera, props.cover.terrain)
  const north = document.querySelector<SVGElement>('#north svg')!

  let car = spawn(largada), previous = { ...car }, lap = new Lap(largada)
  let gravacao = new Gravacao()
  let fase: 'corrida' | 'fim' | 'replay' = 'corrida', pausado = false, esgotou = false, elapsed = 0, giro = 0
  let recorde = Math.max(0, Number(ler('drift-no-lago.recorde')) || 0)
  let vale = false
  $('meta').hidden = !META && !DIA
  $('meta').textContent = `Meta: ${lerValor('drift-no-lago', META ? META + 1 : DESAFIO.meta)}`
  let robo: ((tick: number) => Input) | undefined
  const keys = new Set<string>()
  let input = drivingInput(keys)

  // --- tamanho e qualidade: a resolucao cai sozinha quando o computador nao acompanha
  const quality = renderScale()
  let scale = 1, baseFov = 28
  function pixelRatio() {
    const pixels = innerWidth * innerHeight, full = Math.min(devicePixelRatio, 1.65, Math.sqrt(2304000 / pixels))
    return Math.min(full, Math.max(Math.sqrt((scale < .7 ? 640000 : 900000) / pixels), full * scale))
  }
  function resize() {
    renderer.setPixelRatio(pixelRatio())
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    // Janela baixa precisa de mais altura para a montanha aparecer.
    baseFov = T.MathUtils.clamp(T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(38)) / camera.aspect)), innerHeight <= 540 ? 52 : 47.5, 75)
    camera.fov = baseFov
    camera.updateProjectionMatrix()
  }
  addEventListener('resize', () => { resize(); if (pausado) desenhar(0) })

  // --- corrida
  /** Para as conquistas: o maior multiplicador e se o carro encostou ou voltou para a pista. */
  let maiorCombo = 1, bateu = false, extras = new FeitosDoDrift()
  function zerar(s = largada) {
    car = spawn(s)
    previous = { ...car }
    lap = new Lap(s)
    maiorCombo = 1
    extras = new FeitosDoDrift()
    bateu = false
    gravacao = new Gravacao()
    elapsed = giro = 0
    keys.clear()
    dust.clear()
  }
  const ranking = criarRanking('drift-no-lago', $('ganhou'))
  function iniciar() {
    if (tempoAcabou()) return mostrarTempoNoFim()
    zerar()
    vale = DIA === diaDeHoje()
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA)
    comecou('drift-no-lago')
    missoes.comecar()
    fase = 'corrida'
    pausado = false
    som.unlock()
    mostrar()
    canvas.focus({ preventScroll: true })
    contarJogada('drift-no-lago')
    ranking.comecar(DIA)
  }
  function voltarParaPista() {
    if (fase !== 'corrida' || pausado) return
    const { mudLeft, mudRight } = car
    car = Object.assign(spawn(car.s), { mudLeft, mudRight, recovered: true })
    if (lap.ticks) gravacao.saltar(car)
    lap.advance(car, true)
    bateu = true
    previous = { ...car }
    dust.clear()
  }
  const avisoDoTeto = criarAvisoDoTeto(maxTicks * step)
  function passo() {
    if (fase !== 'corrida') return
    input = robo ? robo(lap.ticks) : drivingInput(keys, document.hasFocus() ? lerControle() : undefined)
    // O relogio so anda depois da primeira acelerada.
    if (!robo && !lap.ticks && !input.throttle && !input.brake && !input.nitro) return
    const antes = previous = { ...car }, hit = drive(car, input)
    lap.advance(car, hit)
    maiorCombo = Math.max(maiorCombo, lap.combo)
    const perto = (s: number, meio: number) => Math.abs(wrap(car.s - s + length / 2) - length / 2) < meio
    extras.passo({ angulo: driftAngle(car), metros: lap.distance, combo: lap.combo, nitro: car.nitroTicks > 0, bateu: hit || !!car.recovered, ponte: bridges.some(b => perto(b.s, b.half)), lugar: perto(alameda, 90) })
    bateu ||= hit || !!car.recovered
    gravacao.gravar(antes, input, placar)
    if (car.recovered) { previous = { ...car }; dust.clear() }
    mostrarAvisoDoTempo(avisoDoTeto(lap.ticks * step))
    if (lap.finished || lap.ticks >= maxTicks) terminar()
  }
  function simulate(dt: number) {
    elapsed += dt
    while (elapsed >= step) { elapsed -= step; passo() }
    painel()
  }
  const placar = (): Placar => ({ pontos: lap.result.points, combo: lap.combo, metros: lap.result.distance, andou: lap.progress, ms: lap.result.ms })
  const feitos = () => ({ volta: Number(lap.finished), combo: maiorCombo, metros: lap.result.distance, ...extras.ver(), limpa: lap.finished && !bateu ? lap.result.points : 0 })
  function painel(r = placar()) {
    if (fase === 'corrida' && lap.ticks) { const m = missoes.ver(lap.result.points, feitos); if (m) mostrarAvisoDoTempo(m) }
    readout($('points'), numero(r.pontos))
    readout($('combo'), r.combo > 1 ? `${r.combo.toLocaleString('pt-BR')}×` : '')
    readout($('lap-clock'), relogio(r.ms))
    readout($('lap-part'), `VOLTA ${porcento(r.andou / circuit, r.andou >= circuit)}%`)
    readout($('lap-distance'), `${numero(r.metros)} m derrapando`)
    $<HTMLProgressElement>('lap-progress').value = Math.max(0, r.andou / circuit)
    const a = driftAngle(car)
    readout($('status'), !lap.ticks ? 'Acelere para começar' : a ? `Derrapando: ${Math.abs(a)}°` : car.forward < -.1 ? 'Ré' : '')
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = []
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio da volta. */
  function guardarPontos() {
    const r = lap.result, novo = r.points > recorde
    if (novo) { recorde = r.points; gravar('drift-no-lago.recorde', String(recorde)) }
    const premio = registrar('drift-no-lago', r.points, vale ? DIA : null, feitos())
    missoes.ver(r.points, feitos, true)
    ganhas = premio.novas = [...ganhas, ...premio.novas]
    return { r, novo, premio }
  }
  const guardarNoMeio = () => { if (fase === 'corrida' && lap.result.points > 0) guardarPontos() }
  function terminar() {
    fase = 'fim'
    guardarTempo()
    const { r, novo, premio } = guardarPontos()
    ganhas = []
    $('titulo').textContent = `${numero(r.points)} ${r.points === 1 ? 'ponto' : 'pontos'}`
    $('texto').textContent = fraseDaVolta({ pontos: r.points, meta: META, novo, parte: lap.progress / circuit, terminou: lap.finished })
    $('proxima').textContent = faltaParaMedalha(r.points)
    $('proxima').hidden = !$('proxima').textContent
    $('n-tempo').textContent = relogio(r.ms)
    $('n-metros').textContent = `${numero(r.distance)} m`
    $('n-medalha').textContent = medalha(r.points)
    $('recorde').textContent = `Seu recorde: ${numero(recorde)} pontos`
    $('recorde').hidden = novo || !recorde
    $<HTMLAnchorElement>('desafiar').href = conviteDaPartida('drift-no-lago', r.points, DIA || null)
    $('desafiar').hidden = r.points < 1
    const frase = fraseDoResultado('drift-no-lago', premio)
    $('ganhou').hidden = !frase
    $('ganhou').firstChild!.textContent = frase + ' '
    ranking.oferecer(r.points)
    $('ver-replay').hidden = gravacao.segundos < 3
    mostrarTempoNoFim()
    mostrar()
  }
  function mostrarTempoNoFim() {
    const fim = tempoAcabou()
    $('de-novo').hidden = fim
    $('fim-tempo').hidden = !fim && jogouHoje() < 60
    $('fim-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '')
  }
  function mostrar() {
    document.body.classList.toggle('driving', fase !== 'fim')
    document.body.classList.toggle('vendo-replay', fase === 'replay')
    esconderSeta(fase === 'corrida' && !pausado)
    if (fase !== 'corrida') document.body.classList.remove('clean')
    $('fim').hidden = fase !== 'fim'
    $('replay').hidden = fase !== 'replay'
    $('pausa').hidden = !pausado
    if (pausado) {
      $('esgotou').hidden = !esgotou
      $('continuar').hidden = $('recomecar').hidden = $('como-pausa').hidden = esgotou
      $('encerrar').hidden = false
      $('mais-tempo').hidden = !esgotou || !podePedirMais()
      $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, seus pontos ficam guardados.'
      mostrarEstado(numero(lap.points), 'pontos nesta volta', linhaDaMeta(META || DIA ? lerValor('drift-no-lago', META ? META + 1 : DESAFIO.meta) : '', !META && DIA === diaDeHoje(), recorde > 0 ? lerValor('drift-no-lago', recorde) : ''))
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true })
    } else if (fase === 'fim') $($('de-novo').hidden ? 'fim-sair' : 'de-novo').focus({ preventScroll: true })
  }

  // --- replay: a volta que acabou, do jeito que foi. Nao conta como tempo de jogo, como a tela de resultado.
  const cameras = ['atrás', 'em volta', 'da pista'], ritmos: [string, number][] = [['normal', 1], ['metade', .5], ['dobro', 2]]
  let tocando = false, instante = 0, cam = 0, ritmo = 0
  function mostrarInstante(t: number) {
    instante = T.MathUtils.clamp(t, 0, gravacao.segundos)
    if (instante >= gravacao.segundos) tocar(false)
    const q = gravacao.em(instante)
    car = q.carro
    previous = { ...car }
    input = q.comando
    painel(q.placar)
    $<HTMLInputElement>('rp-tempo').value = String(instante)
    $('rp-tempo').style.setProperty('--v', String(instante / (gravacao.segundos || 1) * 100))
    const texto = `${relogio(instante * 1000)} / ${relogio(gravacao.segundos * 1000)}`
    readout($('rp-relogio'), texto)
    $('rp-tempo').setAttribute('aria-valuetext', texto)
  }
  function tocar(v: boolean) {
    tocando = v
    const rotulo = v ? 'Parar' : 'Tocar'
    if ($('rp-tocar').getAttribute('aria-label') === rotulo && $('rp-tocar').title) return
    $('rp-tocar').setAttribute('aria-label', rotulo)
    $('rp-tocar').title = rotulo
    $('rp-tocar').querySelector('path')!.setAttribute('d', v ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M7 4l13 8-13 8z')
  }
  function pular(segundos: number) {
    if (fase !== 'replay') return
    dust.clear()
    mostrarInstante(instante + segundos)
  }
  function tocarOuParar() {
    if (!tocando && instante >= gravacao.segundos) { dust.clear(); mostrarInstante(0) }
    tocar(!tocando)
    if (tocando) som.unlock()
  }
  const trocarCamera = () => { cam = (cam + 1) % cameras.length; giro = 0; $('rp-camera').firstElementChild!.textContent = `Câmera: ${cameras[cam]}` }
  const trocarRitmo = () => { ritmo = (ritmo + 1) % ritmos.length; $('rp-ritmo').firstElementChild!.textContent = `Velocidade: ${ritmos[ritmo][0]}` }
  function verReplay() {
    if (fase !== 'fim' || !gravacao.segundos) return
    fase = 'replay'
    elapsed = giro = 0
    $<HTMLInputElement>('rp-tempo').max = String(gravacao.segundos)
    dust.clear()
    mostrarInstante(0)
    tocar(true)
    som.unlock()
    mostrar()
    $('rp-tocar').focus({ preventScroll: true })
  }
  function sairDoReplay() {
    if (fase !== 'replay') return
    tocar(false)
    dust.clear()
    mostrarInstante(gravacao.segundos)
    fase = 'fim'
    giro = 0
    mostrar()
    $('ver-replay').focus({ preventScroll: true })
  }
  $('ver-replay').addEventListener('click', verReplay)
  $('rp-sair').addEventListener('click', sairDoReplay)
  $('rp-tocar').addEventListener('click', tocarOuParar)
  $('rp-camera').addEventListener('click', trocarCamera)
  $('rp-ritmo').addEventListener('click', trocarRitmo)
  $('rp-tempo').addEventListener('input', () => { dust.clear(); mostrarInstante(Number($<HTMLInputElement>('rp-tempo').value)) })
  addEventListener('keydown', e => {
    if (fase !== 'replay' || e.metaKey || e.ctrlKey || e.altKey) return
    const lado = e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0
    if (lado) { e.preventDefault(); return pular(lado * 5) }
    if (e.repeat) return
    if (e.code === 'Escape') { e.preventDefault(); sairDoReplay() }
    else if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); tocarOuParar() }
    else if (e.code === 'KeyC') trocarCamera()
    else if (e.code === 'KeyV') trocarRitmo()
    else if (e.code === 'KeyH') esconderSeta(document.body.classList.toggle('clean'))
  })

  function pausar(v: boolean) {
    if (fase !== 'corrida' || (!v && esgotou) || v === pausado) return
    pausado = v
    keys.clear()
    guardarTempo()
    if (v) som.update(undefined, 0, 1, dust.patches)
    else som.unlock()
    mostrar()
    if (!v) canvas.focus({ preventScroll: true })
  }
  Object.assign(naCorrida, { pausar: () => pausar(true), continuar: () => pausar(false), pista: voltarParaPista, sairDoReplay, pular })

  $('continuar').addEventListener('click', () => pausar(false))
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); iniciar() })
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false) })
  $('pausar').addEventListener('click', () => pausar(true))
  encerrarComCerteza(() => esgotou, () => { esgotou = pausado = false; terminar() })
  $('de-novo').addEventListener('click', iniciar)
  addEventListener('blur', () => keys.clear())
  addEventListener('keyup', e => keys.delete(e.code))
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || fase !== 'corrida') return
    if (e.code === 'KeyP' || e.code === 'Escape') { if (!e.repeat) { e.preventDefault(); pausar(!pausado) } return }
    if (pausado) return
    if (driveKeys.has(e.code)) { e.preventDefault(); keys.add(e.code); som.unlock() }
    else if (e.repeat) return
    else if (e.code === 'KeyR') voltarParaPista()
    else if (e.code === 'KeyH') document.body.classList.toggle('clean')
  })
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { pausar(true); if (tocando) tocar(false) } })
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio() })
  aoFalhar = () => { guardarNoMeio(); fase = 'fim' }

  // --- imagem
  const forward = new V(), lastEye = new V()
  let resting = 0
  function positionCamera() {
    const visto = renderCar(previous, car, elapsed / step), pose = drivingPose(visto)
    if (calmo) { pose.rig.bank = 0; pose.rig.fovBoost = 0 }
    vehicle.update(visto.s, pose, visto)
    if (fase !== 'fim' && !document.body.classList.contains('clean')) updateInstruments(visto, input.brake)
    // No fim, um passeio lento em volta do carro.
    if (fase === 'replay' && cam === 2) cameraDaPista(camera, visto, pose.center)
    else chaseCamera(camera, pose, giro, fase === 'fim' || fase === 'replay' && cam === 1 ? .12 : 0, fase === 'replay' ? .66 : Math.min(.84, .52 + camera.aspect * .22), baseFov) // no replay, a barra fica embaixo
    ambiente()
  }
  function ambiente() {
    camera.getWorldDirection(forward)
    north.style.transform = `rotate(${Math.atan2(-forward.x, -forward.z)}rad)`
    const shade = valley(camera.position), ridge = 1 - T.MathUtils.smoothstep(lookoutDistance(camera.position), 12, 72)
    fog.density = .00123 + .0039 * shade - .00057 * ridge
    fog.color.setRGB(.18 - .125 * shade, .26 - .186 * shade, .38 - .292 * shade)
    daylight(camera.position, true)
    sun.color.copy(warmSun).lerp(clearSun, villageLight.value)
    sun.intensity = 5.65 + .83 * shade + .41 * villageLight.value
    skyLight.intensity = 1.64 - .38 * shade + .24 * ridge - .13 * villageLight.value
    scene.fog = fog
  }
  // Parado, reaproveita a lista do que aparece; os shaders continuam a animar.
  const lastView = new T.Matrix4(), lastProjection = new T.Matrix4()
  let lastDensity = -1
  function selectScenery() {
    if (fog.density === lastDensity && lastView.equals(camera.matrixWorld) && lastProjection.equals(camera.projectionMatrix)) return
    lastDensity = fog.density
    lastView.copy(camera.matrixWorld)
    lastProjection.copy(camera.projectionMatrix)
    showMeadow(camera)
    props.cull(camera, fog.density)
  }
  function desenhar(dt: number, posicionar = positionCamera) {
    posicionar()
    const mata = valley(camera.position)
    drawShadow(renderer)
    const anda = fase === 'corrida' || tocando
    dust.update(anda ? dt * (tocando ? ritmos[ritmo][1] : 1) : 0, vehicle.car, car)
    som.update(anda && !pausado ? car : undefined, mata, 1, dust.patches)
    motes(time.value, mata, canvas.height)
    floatBoats(time.value, camera.position)
    flutter(time.value, camera.position, anda ? car.forward : 0)
    selectScenery()
    reflectMountains(renderer, camera.position)
    probe.update(vehicle.car)
    sky.position.copy(camera.position)
    reflectBoats(camera)
    photograph(scene, camera, vehicle.car, dt, scale)
  }

  let last = 0
  function quadro(now: number) {
    now = Math.max(last, now)
    const interval = (now - last) / 1000, dt = T.MathUtils.clamp(interval, 0, .1)
    last = now
    if (pausado) return // a ultima imagem continua na tela e a placa de video descansa
    if (fase === 'corrida') {
      if (lap.ticks) contarTempo(interval) // o tempo de verdade: em computador lento ele passa do dt
      if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return }
      mostrarAvisoDoTempo(avisoDoTempo())
      simulate(dt)
    } else if (fase === 'replay') {
      if (tocando) mostrarInstante(instante + dt * ritmos[ritmo][1])
      if (cam === 1) giro += calmo ? 0 : dt * .3
    } else if (!calmo) giro += dt * .12
    windTime.value = time.value = now / 1000
    resting = lastEye.distanceToSquared(camera.position) < .00001 ? resting + dt : 0
    lastEye.copy(camera.position)
    const next = quality(interval, resting < .6)
    if (next !== scale) {
      scale = next
      if (pixelRatio() !== renderer.getPixelRatio()) renderer.setPixelRatio(pixelRatio())
    }
    desenhar(dt)
  }

  // --- aquecimento: compila os materiais antes da largada, para nao engasgar na primeira curva
  resize()
  positionCamera()
  selectScenery()
  drawShadow(renderer)
  reflectMountains(renderer, camera.position)
  probe.update(vehicle.car)
  sky.position.copy(camera.position)
  renderer.setRenderTarget(warmup)
  await renderer.compileAsync(scene, camera)
  renderer.render(scene, camera)
  renderer.setRenderTarget(null)
  warmup.dispose()
  progresso(1)

  if (TESTE) {
    const { drivers, simulateLap } = await import('./laps.ts')
    const gravados: Input[] = []
    simulateLap(drivers.experienced, 1, false, (_, i) => { gravados.push({ ...i }) })
    const solto = (t: number): Input => {
      const veloz = Math.hypot(car.forward, car.sideways), p = at(car.s + Math.max(9, veloz * .75 + 4) / meters)
      const erro = Math.sin(Math.atan2(p.x - car.x, car.z - p.z) - (car.yaw - slip(car)) - car.yawRate * .13)
      const a = frame(car.s + 10 / meters).dir, b = frame(car.s + 35 / meters).dir, curva = Math.abs(a.x * b.z - a.z * b.x)
      return { steer: Math.abs(erro) < .06 ? 0 : Math.sign(erro), throttle: veloz > 24 ? .3 : 1, brake: 0, nitro: false, handbrake: curva > .5 && veloz > 13 && Math.abs(slip(car)) < .2 && t % 120 < 30 }
    }
    Object.assign(window, { __lago: {
      estado: () => ({ fase, pausado, pontos: lap.result.points, progresso: lap.progress, ticks: lap.ticks, v: car.forward, s: car.s, angulo: driftAngle(car), giro: car.yaw, escala: scale, tri: renderer.info.render.triangles, chamadas: renderer.info.render.calls }),
      /** Dirige sozinho, com a mesma fisica de quem joga. */
      correr(seg: number, derrapar = false) { robo = derrapar ? solto : t => gravados[Math.min(t + 1, gravados.length - 1)]; for (let n = 0; n < seg / step && fase === 'corrida'; n++) passo(); robo = undefined; painel() },
      ir(s: number) { zerar(s); car.forward = 17 },
      replay: () => ({ instante, tocando, cam, total: gravacao.segundos, x: car.x, z: car.z }),
      ligarRobo(derrapar = false) { robo = derrapar ? solto : t => gravados[Math.min(t + 1, gravados.length - 1)] },
      /** Foto parada: gira em volta do carro e desenha alguns quadros para a imagem assentar. */
      foto(giroCam: number, altura: number, perto = 0, lado = 0) {
        renderer.setAnimationLoop(null)
        for (let i = 0; i < 12; i++) desenhar(i ? 0 : 1 / 60, () => {
          positionCamera()
          chaseCamera(camera, drivingPose(car), giroCam, altura, .72, baseFov - perto)
          if (lado) { camera.setViewOffset(innerWidth, innerHeight, -innerWidth * lado, 0, innerWidth, innerHeight); camera.updateProjectionMatrix() } // o carro sai do meio, para o texto caber ao lado
          ambiente()
        })
      }
    } })
  }
  const abriuMenu = !$('pausa').hidden // Esc enquanto a pista carregava: a corrida espera
  if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); terminar() } else { iniciar(); if (abriuMenu) pausar(true) }
  last = performance.now()
  renderer.setAnimationLoop(protegerQuadro(quadro, () => pararJogo('erro')))
  await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)))
}
