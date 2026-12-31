// Pingue-Pongue Relampago. Este arquivo liga a mesa e as regras as pecas comuns da Jogarena: telas, tutorial, pausa, som,
// ranking, desafio do dia, limite de tempo, controle e aviso de erro. A mesa, a fisica e o ginasio sao os do original, em arena/;
// pontos, saque e sets estao em partida.ts.
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { NIVEIS, Partida, sorteDe, VELOCIDADES, type Lado, type Modo, type Nivel } from './partida.ts';
import { DEGRAUS, Mesa } from './arena/mesa.js';
import { SoundEngine } from './arena/som.js';
import { TABLE_Y } from './arena/fisica.js';
import { colorir, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar } from '../../comum/album.ts';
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
import { criarVibracao } from '../../comum/vibrar.ts';
import { criarTutorial } from '../../comum/tutorial.ts';

/** O mesmo da pasta, do endereco e do que fica guardado. */
const ID = 'pingue-pongue-relampago';
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;

const MODOS: [Modo, string][] = [['set', 'Um set de 11'], ['cinco', 'Melhor de 5'], ['rali', 'Rali sem fim']];
const CAMERAS = [['PRO', 'Transmissão'], ['DYNAMIC', 'Dinâmica'], ['FP', 'De perto']] as const;

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

function comecar() {
  const calmo = menosMovimento(), som = new SoundEngine(); som.ajustar(comecaMudo(), volumeGeral());
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, t = 0;
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0), maiorRali = Math.max(0, Math.floor(Number(ler(`${ID}.rali`))) || 0);
  let partida = new Partida();
  const guardada = <T>(chave: string, lista: readonly T[]) => lista[Math.max(0, lista.map(String).indexOf(ler(`${ID}.${chave}`) ?? ''))]!;
  const escolha = { nivel: guardada<Nivel>('nivel', NIVEIS.map(n => n.id)), velocidade: guardada<number>('velocidade', VELOCIDADES), modo: guardada<Modo>('modo', MODOS.map(m => m[0])), camera: guardada<string>('camera', CAMERAS.map(c => c[0])) };
  const jogando = () => fase === 'jogo' && !pausado, cmd = criarComandos(), vibrar = criarVibracao(() => cmd.toque);
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');
  /** Desafio do dia e convite valem sempre um set, no nivel Iniciante e na velocidade normal. */
  const fixa = () => !!(META || DIA);

  // --- recados
  let recadoAte = 0, gritoAte = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  function grito(texto: string, cor: string, ms: number) { const g = $('grito'); g.textContent = texto; g.style.color = cor; g.className = 'vivo'; gritoAte = t + ms / 1000; }
  function falar(texto: string) { $('falado').textContent = texto; }

  // --- o placar
  function painel() {
    { const m = missoes.ver(partida.pontos, feitos); if (m) { recado(m, 2.4); falar(m); } }
    const rali = partida.modo === 'rali';
    $('pontos').textContent = String(rali ? partida.maiorRali : partida.pontos); $('rotulo').textContent = rali ? 'maior rali' : ALVO ? `de ${ALVO}` : 'pontos';
    $('eu').textContent = String(partida.eu); $('ele').textContent = String(partida.ele); $('meus-sets').textContent = String(partida.meusSets); $('sets-dele').textContent = String(partida.setsDele);
    $('mesa-placar').classList.toggle('so-rali', rali); $('mesa-placar').classList.toggle('um-set', partida.modo === 'set');
    $('rali').textContent = `Rali ${partida.rali}`;
    $('meu-saque').classList.toggle('vez', !rali && mesa.server === 'PLAYER'); $('saque-dele').classList.toggle('vez', !rali && mesa.server === 'AI');
    Object.assign(mesa.placar, { eu: partida.eu, ele: partida.ele, meusSets: partida.meusSets, setsDele: partida.setsDele });
  }

  // --- a mesa
  const mesa = new Mesa($('cena'), som, {
    grito,
    saque(ligado: boolean) { $('saque').hidden = !ligado || !jogando(); if (ligado) $('saque').textContent = cmd.temControle ? 'Aperte A para sacar' : cmd.toque ? 'Toque na mesa para sacar' : 'Clique ou aperte Espaço para sacar'; },
    rebateu(quem: Lado, forte: boolean) {
      if (fase !== 'jogo') return;
      const antes = partida.pontos; partida.rebateu(quem, forte); if (quem === 'PLAYER') vibrar(forte ? .6 : .25, forte ? 30 : 10);
      if (ALVO && antes < ALVO && partida.pontos >= ALVO) { recado('Desafio vencido!', 2.4); som.playCrowdCheer(1); }
      painel();
    },
    quique() {},
    ponto(quem: Lado, motivo: string) {
      const rali = partida.rali, antes = partida.pontos, r = partida.ponto(quem), meu = quem === 'PLAYER';
      if (partida.maiorRali > maiorRali) { maiorRali = partida.maiorRali; gravar(`${ID}.rali`, String(maiorRali)); }
      if (ALVO && antes < ALVO && partida.pontos >= ALVO) recado('Desafio vencido!', 2.4);
      som.playScoreChime(partida.modo !== 'rali' && meu, !!r.set); if (rali >= 6 || r.set) som.playCrowdCheer(r.set ? 1 : .65);
      if (partida.modo === 'rali') grito(`${motivo} · rali de ${rali}`, '#38bdf8', 1100);
      else if (r.set && !r.saca) grito(r.set === 'PLAYER' ? 'VOCÊ VENCEU!' : 'FIM DE JOGO', r.set === 'PLAYER' ? '#34d399' : '#f43f5e', 1400);
      else if (r.set) grito(r.set === 'PLAYER' ? 'SET SEU!' : 'SET DELE', r.set === 'PLAYER' ? '#34d399' : '#f43f5e', 1400);
      else if (partida.eu === 10 && partida.ele === 10) grito('EMPATE EM 10!', '#fbbf24', 1100);
      else if ((partida.eu >= 10 || partida.ele >= 10) && Math.abs(partida.eu - partida.ele) === 1) grito('SET POINT!', '#fbbf24', 1000);
      else grito(motivo, meu ? '#67e8f9' : '#fda4af', 950);
      falar(`${motivo}. ${partida.eu} a ${partida.ele}`); if (meu) vibrar(.4, 40);
      painel();
      if (partida.acabou) fimEm = 1.4;
      return r.saca;
    },
  });
  mesa.calmo = calmo;
  let fimEm = 0;

  // --- tamanho e nitidez: comeca nitido, desce um degrau se pesar, sobe quando sobra folga.
  const nitidez = criarNitidez({ ultimo: DEGRAUS.length - 1, aplicar: () => medir(), ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) });
  function medir() { mesa.medir(nitidez.nivel); }
  addEventListener('resize', () => { medir(); if (pausado) desenhar(); }); medir();

  // --- as escolhas da abertura
  function escolhas() {
    const travado = fixa();
    $('op-nivel').textContent = `Adversário: ${NIVEIS.find(n => n.id === (travado ? 'CLUB' : escolha.nivel))!.nome}`;
    $('op-velocidade').textContent = `Velocidade: ${String(travado ? 1 : escolha.velocidade).replace('.', ',')}x`;
    $('op-modo').textContent = MODOS.find(m => m[0] === (travado ? 'set' : escolha.modo))![1];
    $('op-camera').textContent = `Câmera: ${CAMERAS.find(c => c[0] === escolha.camera)![1]}`;
    for (const id of ['op-nivel', 'op-velocidade', 'op-modo']) $<HTMLButtonElement>(id).disabled = travado;
    mesa.camMode = escolha.camera;
  }
  function trocar<T>(chave: 'nivel' | 'velocidade' | 'modo' | 'camera', lista: readonly T[]) {
    const v = lista[(lista.indexOf(escolha[chave] as T) + 1) % lista.length]!; (escolha as Record<string, unknown>)[chave] = v; gravar(`${ID}.${chave}`, String(v)); escolhas(); som.unlock();
  }
  $('op-nivel').addEventListener('click', () => trocar('nivel', NIVEIS.map(n => n.id)));
  $('op-velocidade').addEventListener('click', () => trocar('velocidade', VELOCIDADES));
  $('op-modo').addEventListener('click', () => trocar('modo', MODOS.map(m => m[0])));
  $('op-camera').addEventListener('click', () => trocar('camera', CAMERAS.map(c => c[0])));

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  /** semente: a do dia no desafio; fora dele, qualquer uma. */
  function iniciar() {
    if (naTela()) return;
    const modo = fixa() ? 'set' : escolha.modo, nivel = fixa() ? 'CLUB' : escolha.nivel, velocidade = fixa() ? 1 : escolha.velocidade;
    partida = new Partida(modo, nivel, velocidade); vale = DIA === diaDeHoje(); fimEm = 0;
    fase = 'jogo'; pausado = false; mostrarTelas(); som.unlock(); som.pausar(false);
    comecou(ID); missoes.comecar(); contarJogada(ID); if (modo === 'set') ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    mesa.comecar({ nivel, velocidade, rali: modo === 'rali', sorte: DIA ? sorteDe(DIA) : undefined, modo: modo === 'rali' ? 'RALI SEM FIM' : NIVEIS.find(n => n.id === nivel)!.nome.toUpperCase() });
    painel(); recado(ALVO ? `${FACA} ${valor(ALVO)}!` : modo === 'rali' ? 'Não deixe a bola cair!' : modo === 'cinco' ? 'Melhor de 5 sets' : 'Quem fizer 11 vence', 2.6); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }

  // --- a raquete: mouse e dedo na mesa, setas e o analogico
  const tela = $('cena'), teclas = new Set<string>();
  const levar = (x: number, y: number) => mesa.pointerNDC.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2);
  const mirando = () => jogando() && !tutorial.aberto;
  tela.addEventListener('pointermove', e => { if (mirando()) levar(e.clientX, e.clientY); });
  tela.addEventListener('pointerdown', e => { if (!mirando() || e.button !== 0) return; e.preventDefault(); tela.setPointerCapture(e.pointerId); levar(e.clientX, e.clientY); som.unlock(); mesa.sacar(); });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !mirando()) return;
    if (e.code.startsWith('Arrow') || 'KeyW KeyA KeyS KeyD'.includes(e.code)) { e.preventDefault(); teclas.add(e.code); }
    else if (e.code === 'Space') { const f = e.target as HTMLElement; if (f instanceof HTMLButtonElement) return; e.preventDefault(); if (!e.repeat) { som.unlock(); mesa.sacar(); } }
    else if (e.code === 'KeyC' && !e.repeat) { trocar('camera', CAMERAS.map(c => c[0])); recado($('op-camera').textContent!, 1.4); }
  });
  addEventListener('keyup', e => { teclas.delete(e.code); });
  addEventListener('blur', () => teclas.clear());
  function teclado(dt: number) {
    const eixo = (mais: string[], menos: string[]) => Number(mais.some(c => teclas.has(c))) - Number(menos.some(c => teclas.has(c)));
    const x = eixo(['ArrowRight', 'KeyD'], ['ArrowLeft', 'KeyA']), y = eixo(['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS']), p = mesa.pointerNDC;
    if (x || y) p.set(Math.min(1, Math.max(-1, p.x + x * dt * 2.2)), Math.min(1, Math.max(-1, p.y + y * dt * 2.2)));
  }

  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** O que as conquistas, as estrelas e as missoes medem: todo "mede" usado neste jogo precisa estar aqui. */
  const feitos = () => ({ rali: partida.maiorRali, feitos: partida.feitos, cortadas: partida.cortadas, vitorias: partida.venceu === 'PLAYER' ? 1 : 0, sets: partida.meusSets, lavada: partida.venceu === 'PLAYER' && partida.modo === 'set' && partida.ele <= 5 ? 1 : 0 });
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos() {
    const vale5 = partida.modo === 'set', n = vale5 ? partida.pontos : 0, novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    // Os feitos que as conquistas medem (o "mede" de jogos/comum/album.ts) vao no ultimo argumento.
    const premio = registrar(ID, n, vale ? DIA : null, feitos()); missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && (partida.pontos || partida.maiorRali)) guardarPontos(); };
  /** encerrou: a pessoa parou antes do fim, e isso nao pode aparecer como derrota. */
  function terminar(encerrou = false) {
    fase = 'fim'; guardarTempo(); const { n, novo, premio } = guardarPontos(), modo = partida.modo; ganhas = []; fimEm = 0; teclas.clear();
    $('saque').hidden = true; $('recado').className = $('grito').className = '';
    $('titulo').textContent = modo === 'rali' ? `Rali de ${partida.maiorRali}` : n ? valor(n) : partida.venceu ? (partida.venceu === 'PLAYER' ? 'Você venceu!' : 'Ele venceu') : encerrou ? 'Partida encerrada' : 'Quase!'; $('titulo').className = 'fim';
    const placar = modo === 'cinco' ? `${partida.meusSets} a ${partida.setsDele} em sets` : `${partida.eu} a ${partida.ele}`;
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${META}.` : `Faltou pouco: são mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
      : encerrou ? 'Você encerrou antes do fim. Quando quiser, tente de novo!'
      : modo === 'rali' ? `Seu maior rali: ${maiorRali} rebatidas.` : `${partida.venceu === 'PLAYER' ? 'Você venceu' : 'Ele venceu'} por ${placar}. Maior rali: ${partida.maiorRali}.`;
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde || modo !== 'set';
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Jogar de novo';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null);
    if (modo === 'set') ranking.oferecer(n); mesa.demo(); mostrarTelas(); som.playCrowdCheer(.8);
  }
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se nao pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() {
    const menu = fase !== 'jogo', fim = menu && naTela();
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('escolha').hidden = !menu; esconderSeta(!menu && !pausado);
    $('dica').textContent = cmd.temControle ? 'O analógico leva a raquete. A saca.' : cmd.toque ? 'Arraste o dedo para levar a raquete. Toque para sacar.' : 'O mouse ou as setas levam a raquete. Clique para sacar.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; 
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; teclas.clear(); guardarTempo(); som.pausar(x); mostrarTelas(); if (!x && mesa.phase === 'PLAYER_SERVE') $('saque').hidden = false; }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; som.pausar(false); terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return som.muted; }, ajustar(mudo) { som.ajustar(mudo, volumeGeral()); if (jogando()) som.unlock(); } });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape')) { if (fase === 'jogo') { e.preventDefault(); pausar(!pausado); } } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.unlock(); }, { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && jogando()) { pausar(true); desenhar(); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (jogando()) pausar(true); else som.pausar(true); } else if (pausado) desenhar(); else som.pausar(false); });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; }, true);

  // --- controle nas telas: meio segundo de espera para ninguem pular o resultado sem querer
  let telaAberta: HTMLElement | null = null, desde = 0, noAnalogico = false; const queda = vigiarQueda();
  function menus(dt: number) {
    const q = queda(pausado); if (q.caiu && jogando()) pausar(true); $('sem-controle').hidden = !(q.avisa && pausado);
    const b = cmd.botoes(dt), el = tutorial.aberto ? $('tutorial') : !$('pausa').hidden ? $('pausa') : !$('tela').hidden ? $('tela') : null;
    if (el !== telaAberta) { telaAberta = el; desde = 0; } desde += dt;
    if (!el) {
      if (b.pausa) { pausar(true); return; }
      // O analogico leva a raquete: solto, ela volta para o meio. So manda enquanto a pessoa mexe nele.
      const a = cmd.alavanca;
      if (a) { if (a.x || a.y) noAnalogico = true; if (noAnalogico) mesa.pointerNDC.set(a.x, a.y - .15); if (!a.x && !a.y) noAnalogico = false; }
      if (b.confirma && desde > .35) { som.unlock(); mesa.sacar(); }
      return;
    }
    if (passoNoVolume(b.lado)) return;
    if (!b.passo && !b.confirma && !b.fecha && !b.pausa) return;
    document.body.dataset.controle = ''; if (desde < .5) return;
    if (el.id === 'tutorial' && b.fecha) { tutorial.fechar(); return; }
    if (el.id === 'pausa' && (b.pausa || b.fecha)) { pausar(false); return; }
    const l = [...el.querySelectorAll<HTMLButtonElement>('button, a[href], .volume')].filter(e => e.offsetParent && !e.disabled && (e as unknown as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLButtonElement);
    if (b.passo) l[(Math.max(0, i) + b.passo + l.length) % l.length]!.focus(); else if (b.confirma) (l[i] ?? l[0]!).click();
  }

  // --- cada quadro
  const desenhoDoEfeito = $<HTMLCanvasElement>('efeito-bola').getContext('2d')!;
  let medidaEm = 0;
  function medidor() {
    const m = mesa.medida();
    $('velocidade').textContent = String(m.kmh); $('maxima').textContent = `Máxima: ${m.maxima} km/h`; $('giro').textContent = `${m.rpm} RPM`;
    const e = $('efeito'); e.textContent = m.nome; e.style.color = m.cor;
    desenhoDoEfeito.clearRect(0, 0, 88, 88); desenhoDoEfeito.strokeStyle = 'rgba(148,163,184,.35)'; desenhoDoEfeito.lineWidth = 2; desenhoDoEfeito.beginPath(); desenhoDoEfeito.arc(44, 44, 34, 0, Math.PI * 2); desenhoDoEfeito.stroke();
    desenhoDoEfeito.fillStyle = m.cor; desenhoDoEfeito.beginPath(); desenhoDoEfeito.arc(44 + m.x * 22, 44 + m.y * 22, 7, 0, Math.PI * 2); desenhoDoEfeito.fill();
    $('linhas').style.opacity = String(fase === 'jogo' && !calmo && m.kmh > 112 ? Math.min(.85, (m.kmh - 110) / 45) : 0);
  }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); teclado(dt); }
    mesa.passo(dt);
    if (fimEm > 0 && (fimEm -= dt) <= 0 && fase === 'jogo') terminar();
    if (recadoAte && t > recadoAte) { $('recado').className = ''; recadoAte = 0; }
    if (gritoAte && t > gritoAte) { $('grito').className = ''; gritoAte = 0; }
    if (fase === 'jogo' && (medidaEm -= dt) <= 0) { medidaEm = .1; medidor(); }
  }
  /** Sem placa de video, os testes de regras pulam o desenho. */
  const semCena = TESTE && HASH.has('sem-cena');
  function desenhar() { if (!semCena) mesa.desenhar(); }
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.04, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado || tutorial.aberto) return;
    desenhar(); nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.pausar(true); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };


  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  escolhas(); avancar(1 / 60);
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar: (dt: number) => { avancar(dt); if (!pausado) desenhar(); }, desenhar, mesa,
    /** Joga sozinho ate `seg` segundos de partida: a raquete segue a bola. erra: fica no canto e perde. */
    robo(seg = 600, erra = false) {
      for (let i = 0; i < seg * 60 && fase === 'jogo' && !pausado; i++) {
        if (mesa.phase === 'PLAYER_SERVE') mesa.sacar();
        if (erra) mesa.pointerNDC.set(1, 1); else mesa.pointerNDC.set(mesa.ballPos.x / 1.18, (mesa.ballPos.y - TABLE_Y - .24) / .42);
        avancar(1 / 60);
      }
    },
    estado: () => ({ fase, pausado, momento: mesa.phase, pontos: partida.pontos, eu: partida.eu, ele: partida.ele, meusSets: partida.meusSets, setsDele: partida.setsDele, modo: partida.modo, nivel: partida.nivel, velocidade: partida.velocidade, maiorRali: partida.maiorRali, rebatidas: partida.rebatidas, camera: mesa.camMode, mira: [mesa.pointerNDC.x, mesa.pointerNDC.y], toque: cmd.toque, nitidez: nitidez.nivel }),
  } });
  void (semCena ? Promise.resolve() : mesa.preparar()).catch(e => console.error(e)).then(() => {
    desenhar(); $('carga').hidden = true; mostrarTelas();
    if (HASH.has('direto') && !tempoAcabou()) jogar();
    if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
  });
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  try { comecar(); } catch (e) { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); }
}, 30));
