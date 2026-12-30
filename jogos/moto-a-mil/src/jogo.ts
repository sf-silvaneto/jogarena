// Moto a Mil, versao modificada do Blind Crest, de zavrenn (MIT). Este arquivo liga a partida as pecas comuns da Jogarena:
// telas, tutorial, pausa, som, ranking, desafio do dia, limite de tempo, controle e aviso de erro. As regras estao em partida.ts; a imagem, a fisica e o som, em estrada/.
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { criarPainel, relogio } from './painel.ts';
import { Partida, PERCURSOS, planoDoDia, RIVAIS, STEP, VOLTA, type Aviso, type Comando, type Plano } from './partida.ts';
import * as T from 'three';
import { peso } from './estrada/arquivos.js';
import { motorcycles } from './estrada/bikes.js';
import { debris } from './estrada/debris.js';
import { HELMET_AT, levantar, newRace, onGridCamera } from './estrada/race.js';
import { cameraRig, textures } from './estrada/render.js';
import { audio } from './estrada/sound.js';
import { wildlife } from './estrada/wildlife.js';
import { mountainCourse } from './estrada/world.js';
import { colorir, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar, type Jogo } from '../../comum/album.ts';
import { esconderAvisoDoTempo, mostrarAvisoDoTempo, OUTRO_DIA } from '../../comum/aviso-de-tempo.ts';
import { REGRAS } from '../../cadastro.ts';
import { menosMovimento } from '../../comum/conforto.ts';
import { contarJogada } from '../../comum/contar.ts';
import { vigiarQueda } from '../../comum/controle-caiu.ts';
import { pararComAviso, protegerQuadro } from '../../comum/erro-no-meio.ts';
import { encerrarComCerteza, esconderSeta, linhaDaMeta, mostrarEstado, setasNasTelas } from '../../comum/menu-de-pausa.ts';
import { criarNitidez } from '../../comum/nitidez.ts';
import { criarMissoes } from '../../comum/missoes.ts';
import { criarRanking } from '../../comum/ranking.ts';
import { comecaMudo, ligarSom, passoNoVolume, volumeGeral } from '../../comum/som-geral.ts';
import { avisoDoTempo, contarTempo, fraseDoTempo, gravar, guardarTempo, jogouHoje, ler, maisTempo, podePedirMais, tempoAcabou } from '../../comum/tempo.ts';
import { criarTutorial } from '../../comum/tutorial.ts';

/** O mesmo da pasta, do endereco e do que fica guardado. */
const ID = 'moto-a-mil' satisfies Jogo;
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
/** So na versao de teste: tudo anda, mas nada e desenhado. Sem placa de video, como no GitHub, um quadro leva dez segundos. */
const SEM_CENA = TESTE && HASH.has('sem-cena');
/** A placa e desenhada no processador (SwiftShader, llvmpipe, renderizador basico)? Nessas, abrir leve e sem a luz assada e a diferenca entre abrir e nao abrir. */
function placaDoProcessador() {
  try {
    const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl') as WebGLRenderingContext | null;
    if (!gl) return false;
    const e = gl.getExtension('WEBGL_debug_renderer_info'), nome = String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(nome);
  } catch { return false; }
}
/** Quanto da nitidez cheia a imagem usa em cada degrau. */
const NIVEIS = [1, .86, .74, .62, .5, .4];
/** No celular, quantos pontos a tela desenha em cada degrau. O peso deste jogo esta no processador: abaixo do ultimo degrau a imagem borra e quase nada fica mais rapido. */
const PONTOS = [1e6, .85e6, .72e6, .62e6];
function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  const calmo = menosMovimento(), toque = matchMedia('(hover:none) and (pointer:coarse)').matches;
  let dicas = ler(`${ID}.dicas`) !== 'nao', mapa = ler(`${ID}.mapa`) !== 'nao', mudo = comecaMudo();
  // Celular, e computador que ja penou aqui, abrem com imagens menores, sombra menor e reflexos menores.
  peso.semCena = SEM_CENA; peso.semPlaca = placaDoProcessador(); peso.leve = TESTE && HASH.has('leve') || peso.semPlaca || (ler(`${ID}.leve`) ? ler(`${ID}.leve`) === 'sim' : toque); peso.minima = toque && peso.leve;
  const ULTIMO = (peso.minima ? PONTOS : NIVEIS).length - 1, INICIO = peso.leve && !peso.minima ? 1 : 0;
  const escala = (n: number) => peso.minima ? Math.min(devicePixelRatio || 1, 2, Math.sqrt(PONTOS[n]! / (innerWidth * innerHeight))) : Math.min(devicePixelRatio || 1, peso.leve ? 1.25 : 2) * NIVEIS[n]!;
  peso.escala = escala(INICIO);
  const tela = $<HTMLCanvasElement>('cena');
  // --- carga: imagens, estrada em volta da largada e um quadro de cada parte, para nada engasgar no meio da corrida
  const contar = (k: number) => { $('carga').style.setProperty('--ready', String(Math.max(.05, k))); const p = $('carga').querySelector('.c-parte'); if (p) p.textContent = `${Math.round(k * 100)}%`; };
  const respiro = (k: number) => { contar(k); return new Promise(f => setTimeout(f, 0)); };
  T.DefaultLoadingManager.onProgress = (_, feitas, todas) => contar(.4 * feitas / todas);
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, robo = false, preparando = 0, t = 0;
  const lido = (nome: string, lista: readonly unknown[]) => Math.max(0, lista.findIndex((_, i) => String(i) === ler(`${ID}.${nome}`)));
  // No desafio, trecho e rivais sao os do dia. Na partida livre, a pessoa escolhe.
  const livre: Plano = { percurso: lido('percurso', PERCURSOS), rivais: lido('rivais', RIVAIS) };
  const plano = (): Plano => DIA ? planoDoDia(DIA) : { ...livre };
  let atual = plano(), partida = new Partida(atual), parou = 0;
  const maps = await textures(), cena: any = cameraRig(tela, maps), { scene, renderer, camera } = cena; await respiro(.42);
  const mundo = new T.Group(), fachadas: any[] = []; scene.add(mundo);
  const { update: estrada, prepare, iniciar: abrirEstrada }: any = await mountainCourse(mundo, cena.moving, maps, fachadas, renderer); mundo.name = 'terrain'; await respiro(.56);
  // A corrida anda 180 vezes por segundo. A imagem mostra uma pose entre os dois ultimos passos, para nao tremer.
  const antes: any = newRace(), pose: any = newRace(), CHAVES = ['elapsed', 'head', 'buffet', 'reach', 'lift', 'following', 'look', 'time', 'sight', 'horizon', 'tilt', 'sway'];
  // A estrada sai em um processo auxiliar enquanto a primeira moto e montada, e a placa prepara os programas enquanto saem as outras tres.
  let poeira: any, bichos: any, shaders: any;
  const motos: any = await motorcycles(scene, cena.bike, maps, renderer, antes, async () => {
    shaders = await abrirEstrada(); poeira = debris(cena.moving); bichos = wildlife(cena.moving);
    if (!SEM_CENA) { scene.add(shaders); if (!peso.semPlaca) cena.adiantar(); } await respiro(.62);
  }); await respiro(.74);
  if (!SEM_CENA) { await cena.compile(peso.semPlaca); scene.remove(shaders); } await respiro(.84);
  const som: any = audio(fachadas);
  function lembrar() { const r = partida.corrida; r.riders.forEach((b: any, i: number) => Object.assign(antes.riders[i], b)); for (const k of CHAVES) antes[k] = r[k]; }
  function entre() {
    const r = partida.corrida, f = partida.fracao; pose.wakes = r.wakes; pose.standing = r.standing; pose.event = r.event;
    for (const k of CHAVES) pose[k] = antes[k] + f * (r[k] - antes[k]);
    r.riders.forEach((b: any, i: number) => { const a = antes.riders[i], o = pose.riders[i]; for (const k in b) o[k] = a[k] + f * (b[k] - a[k]); o.number = b.number; o.gear = b.gear; o.position = b.position; });
    return pose;
  }
  function pintar(quadro: any, aquece = false) { cena.aim(quadro); if (SEM_CENA) return; const contatos = motos(quadro, camera); estrada(quadro, contatos, aquece); poeira(quadro, camera, aquece); bichos(quadro); cena.render(quadro); }
  // Aquece os quadros da largada para nada engasgar na primeira volta. Na placa do processador, cada quadro levaria segundos: pula.
  if (!peso.semPlaca) { const v: any = newRace(), leva = v.rivals.map((b: any) => b.s - v.player.s); v.time = -1; const foco = .5 * renderer.domElement.height * camera.projectionMatrix.elements[5]; let folga = foco / 50, k = .84; for (const s of peso.leve ? [0] : [548, 321, 156, 17, 0]) { v.player.s = s; v.rivals.forEach((b: any, i: number) => { b.s = s + folga + leva[i]; }); pintar(v, true); folga = s === 548 ? foco / 210 : 0; await respiro(k += .03); } }
  /** Troca de corrida. Se a estrada ainda nao foi montada em volta da nova largada, espera sem travar a tela. */
  async function montar(p: Plano) { const n = ++preparando; atual = p; partida = new Partida(p); partida.antes = lembrar; parou = 0; lembrar(); const espera = prepare(partida.de); if (espera) { $('tela').classList.add('preparando'); await espera; if (n !== preparando) return false; $('tela').classList.remove('preparando'); } preparando = 0; return true; }
  await montar(atual); await respiro(.99);
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const jogando = () => fase === 'jogo' && !pausado && !partida.acabou, cmd = criarComandos(jogando), placar = criarPainel($('painel'));
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  addEventListener('resize', () => { peso.escala = escala(nitidez.nivel); cena.resize(); if (pausado) desenhar(); });
  // Sem a placa de video nao ha o que mostrar. Quando ela volta, a pagina recomeca, com o que ja foi feito guardado.
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); pausar(true); }); tela.addEventListener('webglcontextrestored', () => { guardarNoMeio(); location.reload(); });

  // --- escolha do trecho e dos rivais, na abertura da partida livre
  const escolha = document.createElement('div'); escolha.id = 'escolha';
  function seletor(nome: 'percurso' | 'rivais', rotulo: string, lista: readonly { nome: string; jeito: string }[]) {
    const d = document.createElement('div'); d.id = nome; d.setAttribute('role', 'group'); d.setAttribute('aria-label', rotulo);
    const b = (diz: string, traco: string) => `<button type="button" aria-label="${diz}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${traco}"/></svg></button>`;
    d.innerHTML = `${b(`${rotulo} anterior`, 'M15 4l-8 8 8 8')}<p role="status"><strong></strong><span></span></p>${b(`${rotulo} seguinte`, 'M9 4l8 8-8 8')}`;
    const mostrar = () => { const jeito = lista[livre[nome]]!.jeito; d.querySelector('strong')!.textContent = lista[livre[nome]]!.nome; d.querySelector('span')!.textContent = jeito[0]!.toUpperCase() + jeito.slice(1); };
    d.querySelectorAll('button').forEach((q, i) => q.addEventListener('click', () => {
      livre[nome] = (livre[nome] + (i ? 1 : -1) + lista.length) % lista.length; mostrar(); gravar(`${ID}.${nome}`, String(livre[nome])); if (fase !== 'jogo') { fase = 'abertura'; void montar(plano()); }
    })); mostrar(); escolha.append(d);
  }
  if (!DIA) { seletor('percurso', 'Trecho', PERCURSOS); seletor('rivais', 'Rivais', RIVAIS); }
  $('jogar').before(escolha);
  $('texto').after($('soma'));

  // --- recados
  let recadoAte = 0, falaEm = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  let ensinou = 0;
  const por = (id: string, texto: string) => { const e = $(id); if (e.textContent !== texto) e.textContent = texto; };
  function painel() {
    const m = missoes.ver(partida.pontos, feitos); if (m) { venceu ||= m.startsWith('Desafio'); recado(m, 2.4); $('falado').textContent = m; }
    por('pontos', String(partida.pontos)); placar(partida, dicas, mapa); ensinar();
  }
  const dizer = (f: string, seg = 1.1) => { recado(f, seg); if (t > falaEm) { falaEm = t + 3; $('falado').textContent = f; } };
  /** Nos primeiros segundos, o que fazer, um recado por vez. */
  function ensinar() {
    if (partida.acabou) return;
    if (!partida.largou) { if (!ensinou && partida.falta < 5) { ensinou = 1; dizer(`Na luz verde, acelere: ${cmd.temControle ? 'RT' : cmd.toque ? 'botão Acelera' : 'seta para cima ou W'}.`, 9); } return; }
    if (ensinou === 1) { ensinou = 2; recadoAte = Math.min(recadoAte, t); }
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  async function iniciar() {
    if (naTela()) return;
    $('jogar').setAttribute('aria-busy', 'true'); const pronta = await montar(plano()); $('jogar').removeAttribute('aria-busy'); if (!pronta) return;
    partida.adiantar(6); vale = DIA === diaDeHoje(); venceu = false; ensinou = 0; ganhas = []; $('queda').classList.remove('caido');
    fase = 'jogo'; pausado = false; falaEm = t + 3; cmd.soltar(); mostrarTelas(); som.start(); ouvir();
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    recado(ALVO ? `${FACA} ${valor(ALVO)}!` : 'Passe os três rivais!', 1.6); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  function avisar(tipo: Aviso) {
    const p = partida;
    switch (tipo) {
      case 'luz': som.signal(false, p.corrida); break;
      case 'largou': som.signal(true, p.corrida); som.start(); recado('Já!', 1); break;
      case 'passou': recado(p.lugar === 1 ? 'Você está na frente!' : `Passou! ${p.lugar}º lugar`, 1.3); break;
      case 'caiu': $('queda').classList.add('caido'); som.stop(.2); dizer(p.quedas === 1 ? 'Você caiu! A moto volta um pouco antes.' : 'Caiu!', 2.4); break;
      case 'levantou': $('queda').classList.remove('caido'); som.start(); lembrar(); dizer(p.quedas === 1 ? 'Freie antes da curva.' : 'De volta à pista', 1.6); break;
      case 'encostou': recado('Encostou!', .8); break;
      case 'salto': if (p.voo > .55) recado('Que salto!', 1); break;
      case 'chegou': dizer(p.lugar === 1 ? 'Você venceu!' : `Chegou em ${p.lugar}º!`, 3); break;
      default: break;
    }
    if (ALVO && !venceu && partida.pontos >= ALVO) { venceu = true; $('falado').textContent = 'Desafio vencido!'; }
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [], venceu = false;
  /** O que as conquistas, as estrelas e as missoes medem. */
  const feitos = () => { const p = partida, c = p.acabou, v = p.plano.percurso === VOLTA; return { chegou: Number(c), atras: c ? p.atras : 0, podio: Number(c && p.lugar <= 3), vitoria: Number(c && p.lugar === 1), veloz: Number(c && p.lugar === 1 && p.plano.rivais === 2), limpa: Number(c && !p.quedas), limpaVelha: Number(c && !p.quedas && p.plano.percurso === 4), salto: Math.floor(p.voo * 100), kmh: Math.floor(p.rapido), volta: Number(c && v), passadas: p.passadas }; };
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos() {
    const n = partida.pontos, novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    // Os feitos que as conquistas medem (o "mede" de jogos/comum/album.ts) vao no ultimo argumento.
    const premio = registrar(ID, n, vale ? DIA : null, feitos()); missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && partida.pontos) guardarPontos(); };
  /** encerrou: a pessoa parou antes do fim, e isso nao pode aparecer como derrota. */
  function terminar(encerrou = false) {
    fase = 'fim'; guardarTempo(); const { n, novo, premio } = guardarPontos(); ganhas = [];
    $('titulo').textContent = n ? valor(n) : 'Partida encerrada'; $('titulo').className = 'fim';
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${META}.` : `Faltou pouco: são mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
      : encerrou ? 'Você encerrou antes da chegada. Os pontos de posição, ritmo e direção limpa só entram no fim.'
      : `${partida.lugar === 1 ? 'Você venceu' : `Você chegou em ${partida.lugar}º`}, em ${relogio(partida.tempo)}${partida.quedas ? '' : ', sem cair'}.`;
    { const p = partida.partes; $('soma').hidden = !partida.acabou; $('soma').innerHTML = ([['Caminho', p.caminho], ['Posição', p.rivais], ['Ritmo', p.ritmo], ['Sem cair', p.limpeza]] as const).map(([n, v]) => `<li>${n}<b>${v}</b></li>`).join(''); }
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde;
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Jogar de novo';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null);
    ranking.oferecer(n); mostrarTelas();
  }
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se nao pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() {
    const menu = fase !== 'jogo', fim = menu && naTela(); escolha.hidden = fim;
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; esconderSeta(!menu && !pausado);
    $('dica').textContent = DIA ? `Hoje: ${PERCURSOS[atual.percurso]!.nome}, com ${RIVAIS[atual.rivais]!.nome.toLowerCase()}.` : cmd.temControle ? 'RT (R2): acelera. LT (L2): freia. Analógico esquerdo: vira.' : cmd.toque ? 'Setas: viram. À direita: freio e acelerador.' : 'Setas ou WASD. Q e E viram só um pouco.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { for (const [id, x] of [['dicas', dicas], ['mapa', mapa]] as const) $(id).setAttribute('aria-pressed', String(x)); }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; cmd.soltar(); guardarTempo(); if (x) som.stop(); else if (!partida.caida) som.start(); ouvir(); mostrarTelas(); if (x) desenhar(); }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; void iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return mudo; }, ajustar(m) { mudo = m; if (jogando()) som.unlock(); ouvir(); } });
  $('dicas').addEventListener('click', () => { dicas = !dicas; gravar(`${ID}.dicas`, dicas ? 'sim' : 'nao'); opcoes(); });
  $('mapa').addEventListener('click', () => { mapa = !mapa; gravar(`${ID}.mapa`, mapa ? 'sim' : 'nao'); opcoes(); });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); pausar(!pausado); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.unlock(); }, { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && jogando()) { pausar(true); desenhar(); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (jogando()) pausar(true); som.dormir(true); } else { som.dormir(false); if (pausado) desenhar(); } });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; }, true);

  // --- controle nas telas: meio segundo de espera para ninguem pular o resultado sem querer
  let telaAberta: HTMLElement | null = null, desde = 0; const caiu = vigiarQueda();
  function menus(dt: number) {
    const q = caiu(pausado); if (q.caiu && jogando()) pausar(true); $('sem-controle').hidden = !(q.avisa && pausado);
    const b = cmd.botoes(dt), el = tutorial.aberto ? $('tutorial') : !$('pausa').hidden ? $('pausa') : !$('tela').hidden ? $('tela') : null;
    if (el !== telaAberta) { telaAberta = el; desde = 0; } desde += dt;
    if (!el) { if (b.pausa) pausar(true); return; }
    if (passoNoVolume(b.lado)) return;
    if (!b.passo && !b.confirma && !b.fecha && !b.pausa) return;
    document.body.dataset.controle = ''; if (desde < .5) return;
    if (el.id === 'tutorial' && b.fecha) { tutorial.fechar(); return; }
    if (el.id === 'pausa' && (b.pausa || b.fecha)) { pausar(false); return; }
    const l = [...el.querySelectorAll<HTMLElement>('button, a[href], .volume')].filter(e => e.offsetParent && (e as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLElement);
    if (b.passo) l[(Math.max(0, i) + b.passo + l.length) % l.length]!.focus(); else if (b.confirma) (l[i] ?? l[0]!).click();
  }

  // --- cada quadro
  // Comeca nitido, desce se pesar e lembra o degrau neste aparelho. Computador que chega ao ultimo degrau abre leve na proxima visita.
  // O celular guarda em outro nome: o degrau antigo valia uma imagem bem mais borrada.
  const GUARDA = `${ID}.${peso.minima ? 'imagem' : 'nitidez'}`;
  const aplicar = (n: number) => { peso.escala = escala(n); cena.resize(); if (!toque && !TESTE && n === ULTIMO) gravar(`${ID}.leve`, 'sim'); };
  const nitidez = criarNitidez({ ultimo: ULTIMO, inicio: INICIO, aplicar, ler: () => ler(GUARDA), gravar: n => gravar(GUARDA, n) }); aplicar(nitidez.nivel);
  let habil = .94; const PARADO: Comando = { gas: 0, brake: 0, steer: 0 };
  function mover(dt: number) {
    if (preparando) return;
    if (fase === 'abertura') { if (!calmo) partida.esperar(dt); return; }
    if (fase === 'fim') { if (parou < 5) partida.passo(dt, PARADO); return; }
    for (const a of partida.passo(dt, robo ? null : cmd.ler(), habil)) avisar(a);
    if (partida.acabou && (parou += dt) > 2.6) terminar();
  }
  /** O volume da pausa. O motor so ronca na partida. */
  function ouvir() { som.volume(mudo || tutorial.aberto || fase === 'abertura' ? 0 : volumeGeral()); if (fase === 'fim') som.stop(.5); }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); if (fase === 'jogo') painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  /** `fora`: a camera de fora, a da largada, para as fotos. */
  let fora: any = null;
  function desenhar() { if (preparando) return; const q = calmo && fase === 'abertura' ? partida.corrida : entre(); if (fora?.olho) { q.olho = fora.olho; pintar(q); q.olho = null; } else if (fora) { const { standing, time } = q; q.standing = true; q.time = Math.min(HELMET_AT - 1, -7.9); q.elapsed = fora.volta ?? 0; pintar(q); q.standing = standing; q.time = time; } else pintar(q); }
  let ultimo = 0, andando = 0, par = false;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora; cena.ritmo(fase === 'jogo' ? real : 0);
    avancar(dt, real / 1000); if (pausado || tutorial.aberto) return;
    // Na abertura e no resultado, 30 quadros por segundo bastam e poupam a bateria. Parado, nem isso.
    if (fase !== 'jogo' && (par = !par)) return; if (fase === 'fim' && parou > 6) return; if (fase === 'fim') parou += dt; desenhar(); ouvir(); if (fase === 'jogo') som.update(partida.corrida);
    // Aparelho que nao acompanha perde nitidez e sombra, um degrau por vez, em vez de engasgar.
    nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.volume(0); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (ALVO) $('rotulo').textContent = `de ${ALVO}`;
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  avancar(1 / 60); desenhar(); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar,
    /** Corre sozinho, pelo mesmo caminho de quem joga, sem desenhar. */
    robo(seg: number, h = .94) { robo = true; habil = h; for (let n = 0; n < seg * 30 && fase === 'jogo'; n++) { t += 1 / 30; mover(1 / 30); } robo = false; if (fase === 'jogo') painel(); },
    /** Um quadro com o piloto dirigindo, com imagem. */
    quadro(dt: number, h = .94) { t += dt; robo = true; habil = h; mover(dt); robo = false; if (fase === 'jogo') painel(); if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; } desenhar(); },
    estado: () => ({ fase, pausado, dicas, mapa, ...atual, s: partida.corrida.player.s, x: partida.corrida.player.x, velocidade: partida.corrida.player.v, marcha: partida.corrida.player.gear, caminho: partida.caminho, largou: partida.largou, falta: partida.falta, acabou: partida.acabou, caida: partida.caida, segundos: partida.tempo, referencia: partida.referencia, pontos: partida.pontos, partes: partida.partes, lugar: partida.lugar, quedas: partida.quedas, escala: peso.escala, leve: peso.leve, nivel: nitidez.nivel, desenhos: renderer.info.render.calls, preparando }),
    partida: () => partida, cena, som, PERCURSOS, RIVAIS, onGridCamera, STEP,
    /** Para as fotos e os testes: outra corrida, ja depois de `seg` segundos com o piloto. */
    async ir(p: Plano, seg = 0, h = .94) { await montar(p); fase = 'jogo'; mostrarTelas(); partida.adiantar(.01); for (let n = 0; n < seg * 60; n++) partida.passo(1 / 60, null, h); await prepare(partida.corrida.player.s); painel(); },
    /** Parado em um ponto da estrada, com os rivais logo a frente, para ver o cenario. `v`: a velocidade, em m/s. */
    async para(s: number, v = 9) { const r = partida.corrida; levantar(r, s); r.player.v = v; r.rivals.forEach((b: any, i: number) => { b.s = s + 9 + i * 7; b.x = i % 2 ? -1.6 : 1.4; b.v = v; b.result = ''; }); lembrar(); await prepare(s); for (let n = 0; n < 3; n++) desenhar(); },
    /** A camera de fora, para as fotos: { volta }, os segundos do passeio em volta da moto; ou { olho }, a moto andando (ver aim, em estrada/render.js). Sem nada, a do capacete. */
    foto(o: any = null) { fora = o; for (let n = 0; n < 3; n++) desenhar(); },
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
