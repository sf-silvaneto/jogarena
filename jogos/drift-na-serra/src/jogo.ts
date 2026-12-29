// Drift na Serra: uma volta na serra. Quem derrapa mais, pontua mais.
import * as T from 'three';
import './jogo.css';
import { adiantar } from '../../comum/adiantar.ts';
import { criarVibracao } from '../../comum/vibrar.ts';
import { ajuda } from './ajuda.ts';
import { criarCarro } from './carro.ts';
import { criarComandos } from './comandos.ts';
import { criarEfeitos } from './efeitos.ts';
import { criarMundo } from './mundo.ts';
import { circuit, driftAngle, Lap } from './nucleo/competition.ts';
import { drive, nitroCooldown, nitroDuration, slip, spawn, step, type Car, type Input } from './nucleo/driving.ts';
import { at, bridges, clamp, frame, length, meters, roadProfile, smooth, wrap } from './nucleo/map.ts';
import { FeitosDoDrift } from '../../comum/feitos-do-drift.ts';
import { estilos, piloto } from './nucleo/piloto.ts';
import { encerrarComCerteza, esconderSeta, linhaDaMeta, mostrarEstado, setasNasTelas } from '../../comum/menu-de-pausa.ts';
import { ligarSom, passoNoVolume } from '../../comum/som-geral.ts';
import { criarSom } from './som.ts';
import { colorir, cartaDoDia, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar } from '../../comum/album.ts';
import { contarJogada } from '../../comum/contar.ts';
import { criarMissoes } from '../../comum/missoes.ts';
import { criarRanking } from '../../comum/ranking.ts';
import { criarTutorial } from '../../comum/tutorial.ts';
import { vigiarQueda } from '../../comum/controle-caiu.ts';
import { esconderAvisoDoTempo, mostrarAvisoDoTempo, OUTRO_DIA } from '../../comum/aviso-de-tempo.ts';
import { criarAvisoDoTeto, faltaParaMedalha, fraseDaVolta, medalha, porcento } from '../../comum/volta.ts';
import { menosMovimento } from '../../comum/conforto.ts';
import { pararComAviso, protegerQuadro } from '../../comum/erro-no-meio.ts';
import { criarNitidez } from '../../comum/nitidez.ts';
import { avisoDoTempo, contarTempo, fraseDoTempo, gravar, guardarTempo, jogouHoje, ler, maisTempo, podePedirMais, tempoAcabou } from '../../comum/tempo.ts';

const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1));
const META = Math.min(999999, Math.max(0, Math.floor(Number(HASH.get('meta'))) || 0));
const TETO = 480; // segundos: depois disso a corrida termina com o que ja foi feito
const numero = (n: number) => Math.round(n).toLocaleString('pt-BR');
const relogio = (ms: number) => { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** Dia do desafio que veio no endereco, ou zero. O link de ontem ainda larga no mesmo lugar, mas nao vale carta. */
const DIA = Math.min(99999, Math.max(0, Math.floor(Number(HASH.get('dia'))) || 0)), DESAFIO = desafioDe('drift-na-serra', DIA);

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  const celular = matchMedia('(pointer:coarse)').matches, calmo = menosMovimento();
  const tela = $<HTMLCanvasElement>('gl');
  const pintor = new T.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
  pintor.toneMapping = T.ACESFilmicToneMapping; pintor.toneMappingExposure = 1.12;
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = (motivo: 'erro' | 'video') => { pintor.setAnimationLoop(null); pararComAviso(motivo, () => { guardarNoMeio(); fase = 'fim'; }); };
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); pararJogo('video'); });
  const mundo = criarMundo(calmo ? 0 : 1), cena = mundo.cena, carro = criarCarro(), fx = criarEfeitos(cena, celular), som = criarSom();
  cena.add(carro.raiz);
  let sombras = true;
  {
    pintor.shadowMap.enabled = true; pintor.shadowMap.type = T.PCFShadowMap;
    const s = mundo.sol; s.castShadow = true; s.shadow.mapSize.setScalar(celular ? 1024 : 2048); s.shadow.bias = -.0006; s.shadow.normalBias = .12;
    const q = celular ? 42 : 62; Object.assign(s.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: 1, far: 260 });
  }
  const cam = new T.PerspectiveCamera(60, 1, .3, 3200);

  type Fase = 'abertura' | 'largada' | 'corrida' | 'fim';
  let fase: Fase = 'abertura', pausado = false, contagem = 0, sobra = 0, relogioGeral = 0, esgotou = false;
  let car: Car = spawn(length * .72), anterior: Car = { ...car }, volta = new Lap(0), guia = piloto(estilos.bom, 7), ajudar = ajuda();
  let comAjuda = ler('drift-na-serra.ajuda') !== 'nao', recorde = Math.max(0, Number(ler('drift-na-serra.recorde')) || 0);
  const correndo = () => (fase === 'corrida' || fase === 'largada') && !pausado;
  const cmd = criarComandos(correndo), vibrar = criarVibracao(() => cmd.toque);
  const tutorial = criarTutorial('drift-na-serra', () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  // --- tamanho e qualidade
  // Do melhor ao mais leve: ver jogos/comum/nitidez.ts. O detalhe (sombra e distancia do cenario) sai antes da nitidez.
  const DEGRAUS = celular
    ? [{ pontos: 1.3e6, teto: 2, alcance: 430 }, { pontos: 9.5e5, teto: 1.6, alcance: 350 }, { pontos: 6.5e5, teto: 1.25, alcance: 280 }, { pontos: 4.2e5, teto: 1, alcance: 280 }, { pontos: 2.4e5, teto: .8, alcance: 280 }]
    : [{ pontos: 1e8, teto: 1.75, alcance: 720 }, { pontos: 1e8, teto: 1.75, alcance: 500 }, { pontos: 3e6, teto: 1.4, alcance: 400 }, { pontos: 1.6e6, teto: 1.1, alcance: 280 }, { pontos: 8e5, teto: .9, alcance: 280 }];
  let vfov = 60;
  // A sombra sai no primeiro degrau e so volta na proxima visita. No celular, quem ja desceu um degrau comeca sem ela.
  const nitidez = criarNitidez({ ultimo: DEGRAUS.length - 1, topo: celular ? 0 : 1, inicio: 0, aplicar: n => { if (n && sombras) { sombras = false; mundo.sol.castShadow = false; } medir(); }, ...(celular ? { ler: () => ler('drift-na-serra.nitidez'), gravar: (n: string) => gravar('drift-na-serra.nitidez', n) } : {}) });
  const razao = () => { const d = DEGRAUS[nitidez.nivel]!; return Math.min(devicePixelRatio || 1, d.teto, Math.sqrt(d.pontos / (innerWidth * innerHeight))); };
  function medir() {
    const l = innerWidth, a = innerHeight, prop = l / a, k = razao();
    pintor.setPixelRatio(k); pintor.setSize(l, a, false);
    cam.aspect = prop; vfov = clamp(2 * Math.atan(Math.tan(37 * Math.PI / 180) / prop) * 180 / Math.PI, 44, 74); cam.fov = vfov; cam.updateProjectionMatrix();
    fx.altura(a * k, vfov);
  }
  if (nitidez.nivel) { sombras = false; mundo.sol.castShadow = false; }
  addEventListener('resize', () => { medir(); if (pausado) desenhar(0); }); medir();

  // --- recados e painel
  let recadoAte = 0;
  function recado(t: string, seg = 1.2, grande = false) { const r = $('recado'); r.textContent = t; r.className = grande ? 'vivo grande' : 'vivo'; recadoAte = relogioGeral + seg; }
  const mapa = $<HTMLCanvasElement>('mapa').getContext('2d')!, caminho = new Path2D(), noMapa = (x: number, z: number): [number, number] => [(x - 60) * .158 + 8, (z - 110) * .222 + 14];
  for (let s = 0; s <= length; s += 12) { const p = at(s), [x, y] = noMapa(p.x, p.z); if (s) caminho.lineTo(x, y); else caminho.moveTo(x, y); }
  caminho.closePath();
  const pedalNitro = document.querySelector('[data-acao=nitro]')!;
  let painelEm = 0, derrapada = 0, pontosAntes = 0, ladoAntes = 0;
  function painel() {
    if (fase === 'corrida') { const m = missoes.ver(volta.result.points, feitos); if (m) recado(m, 2.4); }
    $('pontos').textContent = numero(volta.points); $('veloz').textContent = String(Math.round(Math.hypot(car.forward, car.sideways) * 3.6));
    $('combo').hidden = volta.combo <= 1; $('combo').textContent = `x${volta.combo.toLocaleString('pt-BR')}`;
    $('avanco').style.transform = `scaleX(${clamp(volta.progress / circuit, 0, 1)})`; $('relogio').textContent = `${relogio(volta.ticks * step * 1000)} · ${porcento(volta.progress / circuit, volta.finished)}%`;
    const usa = car.nitroTicks * step / nitroDuration, falta = car.cooldownTicks * step / nitroCooldown, cheio = !car.nitroTicks && !car.cooldownTicks;
    $('nitro').style.transform = `scaleX(${car.nitroTicks ? 1 - usa : 1 - falta})`; $('nitro-texto').className = cheio ? 'cheio' : ''; pedalNitro.classList.toggle('gasto', car.cooldownTicks > 0);
    mapa.clearRect(0, 0, 220, 180); mapa.lineJoin = 'round';
    for (const [c, l] of [['#2b0f3acc', 9], ['#fff6e0', 4]] as const) { mapa.strokeStyle = c; mapa.lineWidth = l; mapa.stroke(caminho); }
    const [x, y] = noMapa(car.x, car.z); mapa.fillStyle = '#d41f4c'; mapa.strokeStyle = '#fff'; mapa.lineWidth = 3; mapa.beginPath(); mapa.arc(x, y, 8, 0, 7); mapa.fill(); mapa.stroke();
  }
  function comentar() { // soma cada derrapada e avisa no fim dela
    const a = driftAngle(car), ganho = volta.points - pontosAntes; pontosAntes = volta.points; derrapada += ganho;
    if (a && Math.sign(a) !== ladoAntes) { if (ladoAntes && volta.combo > 1 && derrapada > 60) { recado(`Emendou! x${volta.combo.toLocaleString('pt-BR')}`, .9); som.apito(660 + 120 * volta.combo); } ladoAntes = Math.sign(a); }
    if (!a && derrapada && ganho === 0 && volta.combo === 1) { if (derrapada > 250) recado(`+${numero(derrapada)}`, 1.1); derrapada = 0; ladoAntes = 0; }
  }

  // --- partida
  function zerar(s = 0) { car = spawn(s); anterior = { ...car }; volta = new Lap(s); maiorCombo = 1; extras = new FeitosDoDrift(); ajudar = ajuda(); fx.limpar(); derrapada = pontosAntes = ladoAntes = 0; sobra = 0; cmd.soltar(); }
  function iniciar() {
    if (naTela()) return;
    zerar(DIA ? DESAFIO.largada * length : 0); vale = DIA === diaDeHoje(); comecou('drift-na-serra'); missoes.comecar(); fase = 'largada'; contagem = 3; pausado = false; camera(car, 0, true); mostrarTelas(); som.ligar(); contarJogada('drift-na-serra'); ranking.comecar(DIA); parado = 0; andou = false; if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    ultimoNumero = 0; (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  const missoes = criarMissoes('drift-na-serra', DIA), feitos = () => ({ volta: Number(volta.finished), combo: maiorCombo, metros: volta.result.distance, ...extras.ver() });
  const ranking = criarRanking('drift-na-serra', $('ganhou'));
  let parado = 0, andou = false, ultimoNumero = 0, vale = false, maiorCombo = 1, extras = new FeitosDoDrift();
  $('meta').hidden = !META && !DIA; $('meta').textContent = `Meta: ${lerValor('drift-na-serra', META ? META + 1 : DESAFIO.meta)}`;
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio da volta. */
  function guardarPontos() {
    const r = volta.result, novo = r.points > recorde; if (novo) { recorde = r.points; gravar('drift-na-serra.recorde', String(recorde)); }
    const premio = registrar('drift-na-serra', r.points, vale ? DIA : null, feitos()); missoes.ver(r.points, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { r, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'corrida' && volta.result.points > 0) guardarPontos(); };
  function terminar() {
    fase = 'fim'; guardarTempo(); const { r, novo, premio } = guardarPontos(); ganhas = [];
    $('titulo').textContent = `${numero(r.points)} ${r.points === 1 ? 'ponto' : 'pontos'}`; $('titulo').className = 'fim';
    $('texto').textContent = fraseDaVolta({ pontos: r.points, meta: META, novo, parte: volta.progress / circuit, terminou: volta.finished }); $('proxima').textContent = faltaParaMedalha(r.points); $('proxima').hidden = !$('proxima').textContent;
    $('numeros').hidden = false; $('n-tempo').textContent = relogio(r.ms); $('n-metros').textContent = `${numero(r.distance)} m`; $('n-medalha').textContent = medalha(r.points);
    $('recorde').textContent = `Seu recorde: ${numero(recorde)} pontos`; $('recorde').hidden = !(recorde > 0) || novo;
    $<HTMLAnchorElement>('desafiar').href = conviteDaPartida('drift-na-serra', r.points, DIA || null); $('desafiar').hidden = r.points < 1; $('jogar').textContent = 'Jogar de novo';
    const frase = fraseDoResultado('drift-na-serra', premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' ';
    ranking.oferecer(r.points); guia = piloto(estilos.bom, 7); mostrarTelas(); som.apito(880, .4);
  }
  /** Mostra o tempo de hoje na tela de inicio e na de resultado. Devolve verdadeiro se o limite acabou. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() {
    const menu = fase === 'abertura' || fase === 'fim', fim = menu && naTela();
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('toque').hidden = menu || pausado || !cmd.toque;
    document.body.classList.toggle('com-toque', cmd.toque); esconderSeta(!menu && !pausado);
    $('dica').textContent = cmd.temControle ? 'RT (R2) acelera, A (✕) derrapa, RB (R1) solta o nitro.' : cmd.toque ? (innerHeight > innerWidth ? 'Vire o celular para ver melhor a estrada. O carro acelera sozinho.' : 'O carro acelera sozinho.') : 'Setas ou WASD dirigem, Espaço derrapa e Shift solta o nitro.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('encerrar').hidden = !esgotou && fase === 'largada';
      $('ajuda').setAttribute('aria-pressed', String(comAjuda)); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, seus pontos ficam guardados.';
      mostrarEstado(numero(volta.points), 'pontos nesta volta', linhaDaMeta(META || DIA ? lerValor('drift-na-serra', META ? META + 1 : DESAFIO.meta) : '', !META && DIA === diaDeHoje(), recorde > 0 ? lerValor('drift-na-serra', recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function pausar(v: boolean) { if (fase !== 'corrida' && fase !== 'largada') return; if (!v && esgotou) return; pausado = v; cmd.soltar(); guardarTempo(); mostrarTelas(); }
  function voltarParaPista() { Object.assign(car, spawn(car.s)); car.recovered = true; volta.advance(car, true); anterior = { ...car }; recado('De volta à pista'); }

  $('volta-pista').addEventListener('click', () => { if (fase === 'corrida' && !pausado) voltarParaPista(); });
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  // Pausa ja no toque: logo depois de soltar o volante, o navegador as vezes nao gera o clique.
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => { som.ligar(); pausar(false); });
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; terminar(); });
  setasNasTelas();
  $('ajuda').addEventListener('click', () => { comAjuda = !comAjuda; gravar('drift-na-serra.ajuda', comAjuda ? '' : 'nao'); $('ajuda').setAttribute('aria-pressed', String(comAjuda)); });
  ligarSom(som);
  addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyP' || e.code === 'Escape') { if (fase === 'corrida' || fase === 'largada') { e.preventDefault(); pausar(!pausado); } }
    else if (e.code === 'KeyR' && fase === 'corrida' && !pausado) voltarParaPista();
  });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (correndo()) som.ligar(); }, { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && correndo()) { pausar(true); desenhar(0); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { som.atualizar(car, false); if (correndo()) pausar(true); } else if (pausado) desenhar(0); });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });

  // --- controle nas telas: meio segundo de espera para ninguem pular o resultado sem querer
  let telaAberta: HTMLElement | null = null, desde = 0; const queda = vigiarQueda();
  function menus(dt: number) {
    const q = queda(pausado); if (q.caiu && !pausado) pausar(true); $('sem-controle').hidden = !(q.avisa && pausado);
    const b = cmd.botoes(dt), el = tutorial.aberto ? $('tutorial') : !$('pausa').hidden ? $('pausa') : !$('tela').hidden ? $('tela') : null;
    if (el !== telaAberta) { telaAberta = el; desde = 0; } desde += dt;
    if (!el) { if (b.pausa) pausar(true); if (b.pista && fase === 'corrida') voltarParaPista(); return; }
    if (passoNoVolume(b.lado)) return;
    if (!b.passo && !b.confirma && !b.fecha && !b.pausa) return;
    document.body.dataset.controle = ''; if (desde < .5) return;
    if (el.id === 'tutorial' && b.fecha) { tutorial.fechar(); return; }
    if (el.id === 'pausa' && (b.pausa || b.fecha)) { pausar(false); return; }
    const l = [...el.querySelectorAll<HTMLElement>('button, a[href], .volume')].filter(e => e.offsetParent && (e as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLElement);
    if (b.passo) l[(Math.max(0, i) + b.passo + l.length) % l.length].focus(); else if (b.confirma) (l[i] ?? l[0]).click();
  }
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; if (correndo()) { $('toque').hidden = !cmd.toque; document.body.classList.toggle('com-toque', cmd.toque); } }, true);

  // --- camera
  const olho = new T.Vector3(), alvo = new T.Vector3(); let tremor = 0;
  function camera(v: Car, dt: number, ja = false) {
    const y = carro.raiz.position.y, prop = cam.aspect;
    if (fase === 'abertura' || fase === 'fim') { // passeio em volta do carro
      const a = relogioGeral * .16 + .6, r = 11.5;
      olho.set(v.x + Math.sin(v.yaw + a) * r, 0, v.z - Math.cos(v.yaw + a) * r); olho.y = Math.max(y + 3.4, mundo.chao(olho.x, olho.z) + 1.4);
      alvo.set(v.x, y + (prop < 1 ? -1.6 : -.6), v.z); cam.fov = vfov;
    } else {
      const c = v.cameraYaw, dist = (prop < 1 ? 9.4 : 7.6) + v.cameraSpeed * .022 + v.cameraSurge * .6, alt = (prop < 1 ? 4 : 2.75) - v.cameraGrade * dist * .75;
      olho.set(v.x - Math.sin(c) * dist / meters, y + alt / meters, v.z + Math.cos(c) * dist / meters); olho.y = Math.max(olho.y, mundo.chao(olho.x, olho.z) + 1.3);
      alvo.set(v.x + Math.sin(c) * 9, y + 1.25 + v.cameraGrade * 9, v.z - Math.cos(c) * 9);
      const quer = vfov + (calmo ? 0 : 7 * smooth(v.cameraSpeed, 14, 46) + (v.nitroTicks ? 5 : 0)); cam.fov = ja ? quer : cam.fov + (quer - cam.fov) * Math.min(1, dt * 5);
      if (!calmo) { tremor = Math.max(tremor * Math.exp(-6 * dt), Math.min(1, car.impact * .1), v.articulation * .12); olho.y += tremor * .14 * Math.sin(relogioGeral * 61); olho.x += tremor * .1 * Math.sin(relogioGeral * 47); }
    }
    cam.position.copy(olho); cam.up.set(0, 1, 0); cam.lookAt(alvo); if (fase === 'corrida' && !calmo) cam.rotateZ(-v.cameraLean * .035); cam.updateProjectionMatrix();
  }
  /** Mistura dois passos da fisica, para o movimento sair liso em qualquer tela. */
  function entre(a: Car, b: Car, t: number): Car {
    const v = { ...b }; for (const k of ['x', 'z', 'yaw', 'cameraYaw', 'heave', 'cameraGrade', 'cameraSpeed', 'cameraSurge', 'frontSpin', 'rearSpin', 'roll', 'pitch', 'cameraLean', 'camber', 'rake', 'wheelAngle', 'fl', 'fr', 'rl', 'rr'] as const) v[k] = a[k] + (b[k] - a[k]) * t;
    if (Math.hypot(a.x - b.x, a.z - b.z) > 4) return b;
    v.s = wrap(a.s + (wrap(b.s - a.s + length / 2) - length / 2) * t); return v;
  }

  const avisoDoTeto = criarAvisoDoTeto(TETO); let nitroEspera = 0, nitroApertado = false;
  function passo() {
    anterior = { ...car };
    if (fase === 'corrida') {
      const i = cmd.entrada(), antesDoNitro = car.nitroTicks;
      // Nitro apertado um instante antes de recarregar espera e sai na hora, em vez de se perder.
      if (i.nitro && !nitroApertado && car.cooldownTicks) nitroEspera = .3 / step; nitroApertado = !!i.nitro;
      if (nitroEspera > 0) { nitroEspera--; i.nitro = !car.cooldownTicks; if (i.nitro) nitroEspera = 0; }
      const bateu = drive(car, comAjuda ? ajudar(car, i) : i);
      if (bateu) vibrar(clamp(car.impact * .12, .3, 1), 70); else if (car.nitroTicks && !antesDoNitro) vibrar(.5, 60); else if (car.lock > .5 && Math.abs(slip(car)) > .3) vibrar(.12, 22);
      // O relogio espera a pessoa acelerar: quem ainda esta lendo os comandos nao perde tempo.
      andou ||= Number(i.throttle) > 0 || Math.abs(car.forward) > .5; if (andou) volta.advance(car, bateu); maiorCombo = Math.max(maiorCombo, volta.combo); if (andou) extras.passo({ angulo: driftAngle(car), metros: volta.distance, combo: volta.combo, nitro: car.nitroTicks > 0, bateu: !!bateu, ponte: bridges.some(b => Math.abs(wrap(car.s - b.s + length / 2) - length / 2) < b.half) }); comentar();
      // Quem nao sabe como andar ve a tecla, e nao so o relogio correndo.
      parado = Math.abs(car.forward) < .5 && !Number(i.throttle) ? parado + step : 0; if (parado > (andou ? 4 : 1)) { parado = -6; recado(cmd.temControle ? 'Aperte o gatilho direito para acelerar' : 'Segure ↑ ou W para acelerar', 3); }
      if (car.recovered) recado('Era para o outro lado', 1.6);
      mostrarAvisoDoTempo(avisoDoTeto(volta.ticks * step));
      if (volta.finished || volta.ticks * step >= TETO) terminar();
    } else if (fase !== 'largada') drive(car, guia(car)); // demonstracao ao fundo
  }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    relogioGeral += dt; menus(dt);
    if (pausado) { som.atualizar(car, false); return; }
    if (fase === 'corrida' || fase === 'largada') {
      contarTempo(real);
      if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; }
      mostrarAvisoDoTempo(avisoDoTempo());
    }
    if (fase === 'largada') {
      contagem -= dt; const n = Math.ceil(contagem);
      if (contagem <= 0) { fase = 'corrida'; recado('Vai!', .8, true); som.apito(880, .35); } else if (n !== ultimoNumero) { ultimoNumero = n; recado(String(n), 1, true); som.apito(440); }
      car.rpm += ((Number(cmd.entrada().throttle) ? 4200 : 1000) - car.rpm) * Math.min(1, dt * 6);
    }
    sobra += dt; for (let n = 0; sobra >= step && n < 40; n++) { sobra -= step; passo(); if (pausado) break; }
    if (sobra > step) sobra = 0;
    if (recadoAte && relogioGeral > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
    som.atualizar(car, fase === 'corrida' || fase === 'largada');
    if (fase !== 'abertura' && fase !== 'fim' && (painelEm -= dt) <= 0) { painelEm = .07; painel(); }
  }
  function desenhar(dt: number) {
    const v = entre(anterior, car, clamp(sobra / step, 0, 1));
    carro.atualizar(v, relogioGeral); carro.sombra.visible = !sombras; cena.updateMatrixWorld();
    if (!pausado) { fx.atualizar(car, carro.rodas, dt); fx.vento(calmo || fase !== 'corrida' ? 0 : .55 * smooth(v.cameraSpeed, 30, 46) + (v.nitroTicks ? .45 : 0), dt); }
    camera(v, dt); mundo.atualizar(cam.position, relogioGeral, DEGRAUS[nitidez.nivel]!.alcance);
    if (sombras) { const s = mundo.sol, x = Math.round(v.x / 2) * 2, z = Math.round(v.z / 2) * 2, y = carro.raiz.position.y; s.target.position.set(x, y, z); s.position.set(x - 66, y + 60, z + 50.4); s.target.updateMatrixWorld(); }
    pintor.render(cena, cam);
  }

  let ultimo = 0;
  // Na abertura e no resultado, metade dos quadros basta. Na pausa, a ultima imagem fica na tela e a placa de video descansa.
  const quadro = (agora: number) => { const menu = fase === 'abertura' || fase === 'fim'; if (menu && agora - ultimo < 30) return; const real = agora - (ultimo || agora), ms = Math.min(250, real); ultimo = agora; avancar(Math.min(.1, ms / 1000), real / 1000); if (pausado) return; desenhar(ms / 1000); nitidez.quadro(correndo() ? real : 0); };
  if (DIA && !META) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: faça ${lerValor('drift-na-serra', DESAFIO.meta)} em uma volta e ganhe a carta ${cartaDoDia(DIA).nome}.` : `Desafio de outro dia: faça ${lerValor('drift-na-serra', DESAFIO.meta)} em uma volta. Este não dá mais carta.`;
  if (META) $('texto').textContent = `Você foi desafiado! Faça mais de ${numero(META)} pontos em uma volta.${cartaNoConvite('drift-na-serra', DIA)}`;
  colorir($('texto'));
  if (recorde > 0) { $('recorde').textContent = `Seu recorde: ${numero(recorde)} pontos`; $('recorde').hidden = false; }
  avancar(1 / 60); await adiantar(pintor, () => desenhar(0)); desenhar(0); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  const robo = (derrapar: boolean): Input => {
    const veloz = Math.hypot(car.forward, car.sideways), p = at(car.s + Math.max(9, veloz * .75 + 4) / meters), erro = Math.sin(Math.atan2(p.x - car.x, car.z - p.z) - (car.yaw - slip(car)) - car.yawRate * .13);
    const a = frame(car.s + 10 / meters).dir, b = frame(car.s + 35 / meters).dir, curva = Math.abs(a.x * b.z - a.z * b.x);
    return { steer: Math.abs(erro) < .06 ? 0 : Math.sign(erro), throttle: 1, brake: 0, nitro: false, handbrake: derrapar && curva > .5 && veloz > 13 && Math.abs(slip(car)) < .2 && volta.ticks % 120 < 30 };
  };
  if (TESTE) Object.assign(window, { __serra: {
    avancar, desenhar, ir(s: number) { zerar(s); car.forward = 18; },
    /** Corre sozinho, com ou sem derrapar, pelo mesmo caminho de quem joga. */
    robo(seg: number, derrapar = false, nitro = false) { cmd.entrada = () => ({ ...robo(derrapar), nitro }); for (let n = 0; n < seg / step && fase === 'corrida'; n++) passo(); },
    estado: () => ({ fase, pausado, pontos: Math.round(volta.points), progresso: volta.progress, s: car.s, v: car.forward, angulo: driftAngle(car), giro: car.yaw, nivel: nitidez.nivel, toque: cmd.toque, quadros: pintor.info.render.frame, chamadas: pintor.info.render.calls, tri: pintor.info.render.triangles }),
    foto(giro: number, dist: number, alt: number, mira: number, lado: number) { desenhar(1 / 60); const v = car, a = v.yaw + giro, y = carro.raiz.position.y; cam.position.set(v.x + Math.sin(a) * dist, y + alt, v.z - Math.cos(a) * dist); cam.up.set(0, 1, 0); cam.lookAt(v.x - Math.cos(a) * lado, y + mira, v.z - Math.sin(a) * lado); cam.updateProjectionMatrix(); mundo.atualizar(cam.position, 0, 900); pintor.render(cena, cam); },
    /** O chao tapa o carro, visto da camera? Confere a volta inteira, de tantos em tantos metros. */
    tapados(cada: number) {
      const raio = new T.Raycaster(), ruins: number[] = [], volta0 = fase; fase = 'corrida';
      for (let s = 0; s < length; s += cada) { zerar(s); carro.atualizar(car, 0); camera(car, 0, true); cena.updateMatrixWorld(); const m = new T.Vector3(car.x, carro.raiz.position.y + 1, car.z), d = m.distanceTo(olho); raio.set(olho, m.sub(olho).normalize()); raio.far = d - .5; if (raio.intersectObjects(mundo.terrenos, false).length) ruins.push(Math.round(s)); }
      fase = volta0; zerar(0); return ruins;
    },
    /** Lugares da volta em que o morro passa por cima da estrada, em metros. */
    morroNaPista(cada: number) {
      const raio = new T.Raycaster(), baixo = new T.Vector3(0, -1, 0), de = new T.Vector3(), ruins: number[] = []; cena.updateMatrixWorld();
      for (let s = 0; s < length; s += cada) { const { p, right } = frame(s); for (let l = -7; l <= 7; l += 2) { raio.set(de.set(p.x + right.x * l, p.y + 60, p.z + right.z * l), baixo); const t = raio.intersectObjects(mundo.terrenos, false)[0]; if (t && t.point.y > p.y + roadProfile(wrap(s), l) + .01) { ruins.push(Math.round(s)); break; } } }
      return ruins;
    },
    /** Para as fotos: o nitro aceso. */
    turbo() { car.nitroTicks = 40; },
    /** Sem piloto e sem comando: o carro para. */
    solto() { cmd.entrada = () => ({ steer: 0, throttle: 0, brake: 0, nitro: false, handbrake: false }); },
    ligarGuia(derrapar: boolean) { cmd.entrada = () => robo(derrapar); },
  } });
  if (!(TESTE && HASH.has('manual'))) pintor.setAnimationLoop(protegerQuadro(quadro, () => pararJogo('erro')));
}

// Um respiro antes do trabalho pesado, para o aviso de carga aparecer; e a letra, para o portal de largada.
void Promise.race([document.fonts.load('800 40px Rubik', 'SERRA7'), new Promise(ok => setTimeout(ok, 1500))]).catch(() => null).then(() => requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo em 3D.'); });
}, 30)));
