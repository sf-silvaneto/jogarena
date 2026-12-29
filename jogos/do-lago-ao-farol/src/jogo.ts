// Do Lago ao Farol, versao modificada do Strada, de Leonxlnx e colaboradores (MIT). Este arquivo liga a partida as pecas comuns da Jogarena:
// telas, tutorial, pausa, som, ranking, desafio do dia, limite de tempo, controle e aviso de erro. As regras estao em partida.ts; a imagem, a fisica e o som, em estrada/.
import './jogo.css';
import { criarComandos, type Acao } from './comandos.ts';
import { CARROS, CLIMAS, Partida, PERCURSOS, planoDoDia, STAGE, type Aviso, type Comando, type Plano } from './partida.ts';
import { AudioDirector } from './estrada/audio.js';
import { Drive } from './estrada/drive.js';
import { pixelBudget } from './estrada/fidelity.js';
import { HUD } from './estrada/hud.js';
import { lineup, paint } from './estrada/motor.js';
import { designFor } from './estrada/livery.js';
import { Renderer } from './estrada/renderer.js';
import { climate } from './estrada/climate.js';
import { warmDevice } from './estrada/warmup.js';
import { colorir, cartaDoDia, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar, type Jogo } from '../../comum/album.ts';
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
const ID = 'do-lago-ao-farol' satisfies Jogo;
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
const relogio = (x: number) => `${Math.floor(x / 60)}:${(Math.floor(x * 10) / 10 % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
/** Quanto da nitidez cheia a imagem usa em cada degrau. */
const NIVEIS = [1, .86, .74, .62, .5, .4];
const CAMERAS = ['Perto', 'Longe', 'Capô', 'Para-choque', 'De dentro'], DE_DENTRO = 4;
function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  const calmo = menosMovimento(), leve = matchMedia('(hover:none) and (pointer:coarse)').matches;
  let balanco = ler(`${ID}.balanco`) ? ler(`${ID}.balanco`) === 'sim' : !calmo, musica = ler(`${ID}.musica`) !== 'nao', fortes = ler(`${ID}.fortes`) === 'sim', manual = ler(`${ID}.manual`) === 'sim', mudo = comecaMudo();
  const tela = $<HTMLCanvasElement>('cena'), pref = { muted: mudo, music: 0, sfx: 0, camera: 0, track: crypto.getRandomValues(new Uint8Array(1))[0]! % 2, imperial: false, gearbox: Number(manual), fps: false, layout: 0, steering: 0, reach: 1, controlSize: leve && innerWidth < 700 ? 1 : 0, contrast: 1, leftPedals: false };
  // --- carga: a estrada inteira e o carro escolhido. A musica vem quando a partida comeca, e os outros carros, quando a pessoa escolhe.
  const contar = (k: number) => { $('carga').style.setProperty('--ready', String(Math.max(.05, k))); const p = $('carga').querySelector('.c-parte'); if (p) p.textContent = `${Math.round(k * 100)}%`; };
  const cena: any = new Renderer(tela, (v: number) => contar(.6 * Math.min(1, v))), som: any = new AudioDirector(pref), drive: any = new Drive();
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, robo = false, t = 0;
  const lido = (nome: string, lista: readonly unknown[]) => Math.max(0, lista.findIndex((_, i) => String(i) === ler(`${ID}.${nome}`)));
  // No desafio, trecho, carro e clima sao os do dia. Na partida livre, a pessoa escolhe.
  const livre: Plano = { percurso: lido('percurso', PERCURSOS), carro: lido('carro', CARROS), clima: lido('clima', CLIMAS) }; let camera = lido('camera', CAMERAS); pref.camera = camera;
  const plano = (): Plano => DIA ? planoDoDia(DIA) : { ...livre };
  await cena.prepare(0, () => { cena.force = true; });
  const vestir = () => { const c = drive.carId; cena.car.setPaint(lineup[c].tint); drive.railPaint = paint(lineup[c].tint).toArray(); cena.car.setDesign(designFor()); };
  if (plano().carro) await cena.changeCar(plano().carro, lineup[plano().carro].tint);
  const agua = som.surfaceMaps(cena.rig.u, cena.r, cena.funivia?.run).then(() => { drive.sampleWater = cena.trails.sample = som.sonic.water; });
  const painelDoCarro: any = new HUD((a: Acao) => fazer(a)); let partida!: Partida, atual = plano(), parou = 0;
  /** Limpa marcas, folhas e amassados: outra corrida comeca. */
  const limpar = () => { cena.crashes.reset(); cena.trails.reset(); cena.leaves.reset(); cena.cockpit.repair?.(); cena.force = true; painelDoCarro.nextMap = 0; };
  function montar(p: Plano) {
    const c = CLIMAS[p.clima]!; atual = p; partida = new Partida(p, drive, { fortes: fortes && !DIA, manual, cinema: !calmo }); parou = 0;
    cena.rig.weather = c.tempo; cena.rig.style = ['journey', 'afternoon', 'sunset'][c.ceu]; climate(drive, c.tempo, drive.d); vestir(); limpar(); ajustar();
  }
  /** Camera, cambio e desfoque: o que a pessoa muda no meio da corrida. */
  function ajustar() { pref.camera = camera; pref.gearbox = Number(manual); cena.camIndex = camera; cena.motion = balanco; cena.cockpit.imperial = false; cena.cockpit.hands = true; drive.manual = manual; if (!manual) drive.request = 0; painelDoCarro.updatePrefs(pref); som.apply(); }
  /** A abertura mostra o carro passeando pelo trecho que vem a seguir, visto de fora. */
  const orbita = { azimuth: .5, pitch: .2, radius: 6.4, height: .9, fov: 43, shift: .19 }, chegada = { azimuth: -.412, pitch: .176, radius: 5.72, height: 1.04, fov: 46, shift: 0, finish: true };
  function vitrine() { montar(plano()); drive.trafficEnabled = false; drive.reset(Math.min(drive.saida + 420, 23000), 'drive'); drive.l = 1.8; if (balanco) { drive.vel = 16; drive.toggleCruise(); } cena.force = true; }
  vitrine(); await Promise.all([agua, warmDevice(cena, (v: number) => contar(.6 + .4 * v), true)]);
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const jogando = () => fase === 'jogo' && !pausado && !partida.acabou, cmd = criarComandos(jogando, () => manual, a => fazer(a));
  function fazer(a: Acao) {
    if (!jogando()) return;
    if (a === 'camera') { camera = (camera + 1) % CAMERAS.length; gravar(`${ID}.camera`, String(camera)); ajustar(); if (!partida.largou) partida.cabine = camera === DE_DENTRO; else if (camera !== DE_DENTRO) partida.cabine = false; recado(CAMERAS[camera]!, 1); }
    else { // o aviso nasce fora do passo, e o passo seguinte o apagaria: sai daqui, para o amassado sumir e o recado aparecer
      partida.avisos = []; if (a === 'recover') drive.recover(); else drive.paddle(a === 'upshift' ? 1 : -1);
      for (const x of partida.avisos.splice(0)) avisar(x);
    }
  }
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  addEventListener('resize', () => { cena.resize(); if (pausado) desenhar(); });
  // Sem a placa de video nao ha o que mostrar. Quando ela volta, a pagina recomeca, com o que ja foi feito guardado.
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); pausar(true); }); tela.addEventListener('webglcontextrestored', () => { guardarNoMeio(); location.reload(); });

  // --- escolha do percurso, do carro e do clima, na abertura da partida livre
  const escolha = document.createElement('div'); escolha.id = 'escolha'; let trocando = false;
  function seletor(nome: 'percurso' | 'carro' | 'clima', rotulo: string, lista: readonly { nome: string; jeito: string }[]) {
    const d = document.createElement('div'); d.id = nome; d.setAttribute('role', 'group'); d.setAttribute('aria-label', rotulo);
    const b = (diz: string, traco: string) => `<button type="button" aria-label="${diz}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${traco}"/></svg></button>`;
    d.innerHTML = `${b(`${rotulo} anterior`, 'M15 4l-8 8 8 8')}<p role="status"><strong></strong><span></span></p>${b(`${rotulo} seguinte`, 'M9 4l8 8-8 8')}`;
    const mostrar = (jeito = lista[livre[nome]]!.jeito) => { d.querySelector('strong')!.textContent = lista[livre[nome]]!.nome; d.querySelector('span')!.textContent = jeito[0]!.toUpperCase() + jeito.slice(1); };
    d.querySelectorAll('button').forEach((q, i) => q.addEventListener('click', async () => {
      if (trocando) return; const antes = livre[nome]; livre[nome] = (antes + (i ? 1 : -1) + lista.length) % lista.length; mostrar();
      if (nome === 'carro') { trocando = true; const j = $<HTMLButtonElement>('jogar'); j.disabled = true; mostrar('Buscando o carro…'); try { await cena.changeCar(livre.carro, lineup[livre.carro].tint); mostrar(); } catch (e) { console.warn(e); livre.carro = antes; mostrar('Sem internet para buscar o outro carro'); } trocando = false; j.disabled = false; }
      gravar(`${ID}.${nome}`, String(livre[nome])); if (fase !== 'jogo') vitrine();
    })); mostrar(); escolha.append(d);
  }
  if (!DIA) { seletor('percurso', 'Percurso', PERCURSOS); seletor('carro', 'Carro', CARROS); seletor('clima', 'Clima', CLIMAS); }
  $('jogar').before(escolha);
  $('texto').after($('soma'));

  // --- recados
  let recadoAte = 0, falaEm = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  let ensinou = 0;
  const por = (id: string, texto: string) => { const e = $(id); if (e.textContent !== texto) e.textContent = texto; };
  function painel() {
    if (!partida.passeio) { const m = missoes.ver(partida.pontos, feitos); if (m) { venceu ||= m.startsWith('Desafio'); recado(m, 2.4); $('falado').textContent = m; } }
    por('pontos', String(partida.pontos)); painelDoCarro.update(drive, performance.now(), 0); ensinar();
  }
  const dizer = (f: string, seg = 1.1) => { recado(f, seg); if (t > falaEm) { falaEm = t + 3; $('falado').textContent = f; } };
  /** Nos primeiros segundos, o que fazer, um recado por vez. */
  function ensinar() {
    if (partida.acabou) return;
    if (!partida.largou) { if (!ensinou && t > recadoAte) { ensinou = 1; dizer(`Acelere para largar: ${cmd.temControle ? 'RT' : cmd.toque ? 'pedal da direita' : 'seta para cima ou W'}.`, 60); } return; }
    if (ensinou === 1) { ensinou = 2; recadoAte = Math.min(recadoAte, t); } if (ensinou === 2 && partida.tempo > 9) { ensinou = 3; if (partida.batidas) dizer('Freie antes da curva e acelere na saída.', 2.6); }
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function iniciar() {
    if (naTela()) return;
    if (trocando) return;
    montar(plano()); vale = DIA === diaDeHoje(); venceu = false; ensinou = 0; ganhas = []; partida.cabine = camera === DE_DENTRO;
    fase = 'jogo'; pausado = false; falaEm = t + 3; cmd.soltar(); mostrarTelas(); som.start(); som.paused(false); ouvir();
    comecou(ID); missoes.comecar(); contarJogada(ID); if (!partida.passeio) ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    recado(ALVO ? `${FACA} ${valor(ALVO)}!` : partida.passeio ? 'Bom passeio!' : 'Passe os cinco rivais!', 1.6); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  function avisar({ tipo, dado }: Aviso) {
    const p = partida; if (tipo !== 'start') som.cue(tipo, dado);
    switch (tipo) {
      case 'impact': cena.crashes.impact(dado); cena.cockpit.impact?.(dado); if (dado.critical) dizer('Batida forte! O carro volta já.', 2); else if (dado.deltaV >= 1 && !p.passeio) recado('Bateu!', .9); break;
      case 'recover': cena.crashes.reset(drive); cena.trails.reset(); cena.leaves.reset(); cena.cockpit.repair?.(); cena.force = true; recado('Carro consertado', 1.4); break;
      case 'pass': if (!p.passeio) recado(p.lugar === 1 ? 'Você está na frente!' : `Passou! ${p.lugar}º lugar`, 1.3); break;
      case 'shiftLimit': recado('Rápido demais para essa marcha', 1.2); break;
      case 'split': recado(`${PERCURSOS[drive.sector]!.nome}: ${relogio(p.tempo)}`, 2.6); break;
      case 'finish': dizer(p.passeio ? 'Você chegou ao farol!' : p.lugar === 1 ? 'Você venceu!' : `Chegou em ${p.lugar}º!`, 3); cena.force = true; break;
      default: break;
    }
    if (ALVO && !venceu && partida.pontos >= ALVO) { venceu = true; $('falado').textContent = 'Desafio vencido!'; }
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [], venceu = false;
  /** O que as conquistas, as estrelas e as missoes medem. */
  const feitos = () => { const p = partida, c = p.acabou && !p.passeio, viagem = p.plano.percurso === 6; return { chegou: Number(c), atras: c ? p.atras : 0, podio: Number(c && p.lugar <= 3), vitoria: Number(c && p.lugar === 1), limpa: Number(c && !p.batidas), cabine: Number(c && p.cabine), chuva: Number(c && p.lugar <= 3 && p.plano.clima === 3), viagem: Number(c && viagem), farol: Number(c && viagem && p.lugar === 1), passadas: p.passeio ? 0 : p.passadas, rapido: p.passeio ? 0 : Math.floor(p.rapido), ritmo: p.partes.ritmo }; };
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
    $('titulo').textContent = n ? valor(n) : partida.passeio && !encerrou ? 'Punta Stella!' : partida.passeio ? 'Passeio encerrado' : 'Partida encerrada'; $('titulo').className = 'fim';
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${META}.` : `Faltou pouco: são mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
      : encerrou ? (partida.passeio ? 'Fim do passeio. Quando quiser, corra um trecho e some pontos!' : 'Você encerrou antes da chegada. Os pontos de posição, ritmo e direção limpa só entram no fim.')
      : partida.passeio ? 'Você cruzou a serra e chegou ao farol.' : `${partida.lugar === 1 ? 'Você venceu' : `Você chegou em ${partida.lugar}º`}, em ${relogio(partida.tempo)}${partida.batidas ? '' : ', sem bater'}.`;
    { const p = partida.partes; $('soma').hidden = !partida.acabou || partida.passeio; $('soma').innerHTML = ([['Caminho', p.caminho], ['Posição', p.rivais], ['Ritmo', p.ritmo], ['Sem bater', p.limpeza]] as const).map(([n, v]) => `<li>${n}<b>${v}</b></li>`).join(''); }
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde;
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Jogar de novo';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null);
    if (!partida.passeio) ranking.oferecer(n); mostrarTelas();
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
    $('dica').textContent = DIA ? `Hoje: ${PERCURSOS[atual.percurso]!.nome}, ${CARROS[atual.carro]!.nome}, ${CLIMAS[atual.clima]!.nome.toLowerCase()}.` : cmd.temControle ? 'RT (R2): acelera. LT (L2): freia. A (✕): freio de mão. Y (△): câmera.' : cmd.toque ? 'Arraste o volante e segure os pedais.' : 'Setas: dirigem. Espaço: freio de mão. C: câmera.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { for (const [id, x] of [['musica', musica], ['manual', manual], ['fortes', fortes], ['balanco', balanco]] as const) $(id).setAttribute('aria-pressed', String(x)); }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; cmd.soltar(); guardarTempo(); som.paused(x); if (!x) som.start(); ouvir(); mostrarTelas(); if (x) desenhar(); }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return mudo; }, ajustar(m) { mudo = m; if (jogando()) som.start(); ouvir(); } });
  $('musica').addEventListener('click', () => { musica = !musica; gravar(`${ID}.musica`, musica ? 'sim' : 'nao'); ouvir(); opcoes(); });
  $('manual').addEventListener('click', () => { manual = !manual; gravar(`${ID}.manual`, manual ? 'sim' : 'nao'); ajustar(); opcoes(); });
  $('fortes').addEventListener('click', () => { fortes = !fortes; gravar(`${ID}.fortes`, fortes ? 'sim' : 'nao'); opcoes(); });
  $('balanco').addEventListener('click', () => { balanco = !balanco; gravar(`${ID}.balanco`, balanco ? 'sim' : 'nao'); ajustar(); opcoes(); });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); pausar(!pausado); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.start(); }, { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && jogando()) { pausar(true); desenhar(); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (jogando()) pausar(true); som.sleep(true); } else { som.sleep(false); if (pausado) desenhar(); } });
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
  // Comeca nitido, desce se pesar e lembra o degrau neste aparelho. No computador comeca um degrau abaixo, porque a tela e maior.
  const aplicar = (n: number) => { const { view, scale, mirrorScale, driving } = pixelBudget(0, NIVEIS[n]!, false); if (cena.scale !== scale || !cena.adaptive) cena.setFidelity(view, scale, mirrorScale, driving); };
  const nitidez = criarNitidez({ ultimo: NIVEIS.length - 1, inicio: leve ? 0 : 1, aplicar, ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) }); aplicar(nitidez.nivel);
  let comando: Comando | null = null, habil = 1;
  function mover(dt: number) {
    if (fase === 'abertura') { if (balanco) { orbita.azimuth += dt * .035; for (let n = 0; n < Math.round(dt * 120); n++) drive.tick(); if (drive.d > Math.min(drive.saida + STAGE, 23500)) vitrine(); } return; }
    if (fase !== 'jogo') return;
    if (partida.acabou) { chegada.azimuth -= dt * .06; if ((parou += dt) > 2.8) terminar(); return; }
    comando = robo ? null : cmd.ler(); cena.look.update(comando ?? { look: 0, back: 0 }, dt, false, calmo); for (const a of partida.passo(dt, comando, habil)) avisar(a);
  }
  /** Volume geral, musica e efeitos. Nada na abertura nem na pausa. */
  function ouvir() { const v = mudo || tutorial.aberto || fase === 'abertura' ? 0 : volumeGeral(), n = [v * (pausado ? .5 : 1) * .9, musica ? v * .55 : 0]; if (pref.sfx === n[0] && pref.music === n[1] && pref.muted === !v) return; [pref.sfx, pref.music] = n as [number, number]; pref.muted = !v; som.apply(); }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); if (fase === 'jogo') painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  let visao: any = null;
  function desenhar() { cena.draw(drive, drive.time, visao ?? (fase === 'jogo' ? (partida.acabou ? chegada : null) : fase === 'fim' ? chegada : orbita), pausado); }
  let ultimo = 0, andando = 0, par = false;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado || tutorial.aberto) return;
    // Na abertura e no resultado, 30 quadros por segundo bastam e poupam a bateria. Parado, nem isso.
    if (fase !== 'jogo' && (par = !par)) return; if (fase === 'fim' && parou > 60) return; if (fase === 'fim') parou += dt; desenhar(); ouvir(); if (fase === 'jogo') som.update(drive);
    // Aparelho que nao acompanha perde nitidez e sombra, um degrau por vez, em vez de engasgar.
    nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; pref.muted = true; som.apply(); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe a carta ${cartaDoDia(DIA).nome}.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (ALVO) $('rotulo').textContent = `de ${ALVO}`;
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  avancar(1 / 60); desenhar(); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar,
    /** Corre sozinho, pelo mesmo caminho de quem joga, sem desenhar. */
    robo(seg: number, h = 1) { robo = true; habil = h; for (let n = 0; n < seg * 30 && fase === 'jogo'; n++) { t += 1 / 30; mover(1 / 30); } robo = false; if (fase === 'jogo') painel(); },
    /** Um quadro com o piloto dirigindo, com imagem. */
    quadro(dt: number) { t += dt; robo = true; mover(dt); robo = false; if (fase === 'jogo') painel(); if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; } desenhar(); },
    estado: () => ({ fase, pausado, balanco, musica, manual, fortes, camera, ...atual, d: drive.d, l: drive.l, velocidade: drive.vel, marcha: drive.gear, caminho: partida.caminho, largou: partida.largou, acabou: partida.acabou, segundos: partida.tempo, referencia: partida.referencia, pontos: partida.pontos, partes: partida.partes, lugar: partida.lugar, batidas: partida.batidas, quebrado: drive.wrecked, escala: cena.scale, ...feitos() }),
    partida: () => partida, drive, cena, som, pref, PERCURSOS, CARROS, CLIMAS,
    /** Para as fotos e os testes: outra corrida, ja depois de `seg` segundos com o piloto. */
    async ir(p: Plano, seg = 0, cam = camera, h = 1) { await cena.changeCar(p.carro, lineup[p.carro].tint); camera = cam; montar(p); fase = 'jogo'; mostrarTelas(); for (let n = 0; n < seg * 60; n++) partida.passo(1 / 60, null, h); cena.force = true; painel(); },
    /** Uma camera de fora, para as fotos: { azimuth, pitch, radius, height, fov }. Sem nada, a da pessoa. */
    foto(o: any = null) { visao = o; for (let n = 0; n < 3; n++) desenhar(); },
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
