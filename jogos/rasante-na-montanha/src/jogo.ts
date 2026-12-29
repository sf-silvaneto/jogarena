// Rasante na Montanha, versao modificada do Lowtrace, de ammosu (MIT). Este arquivo liga a partida as pecas comuns da Jogarena:
// telas, tutorial, pausa, som, ranking, desafio do dia, limite de tempo, controle e aviso de erro. As regras estao em partida.ts, e a imagem, em cena.js.
import './jogo.css';
import { criarCena, NIVEIS } from './cena.js';
import { criarComandos } from './comandos.ts';
import { CAMINHOS, CEUS, Partida, AROS, planoDoDia, POR_GIRO, type Aviso, type Comando, type Mundo } from './partida.ts';
import { createAudio } from './mundo/audio.js';
import { preflight } from './mundo/preflight.js';
import { createWorld } from './mundo/world.js';
import { adiantar } from '../../comum/adiantar.ts';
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
const ID = 'rasante-na-montanha' satisfies Jogo;
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  const calmo = menosMovimento(), leve = matchMedia('(hover:none) and (pointer:coarse)').matches;
  let musica = ler(`${ID}.musica`) !== 'nao'; let balanco = ler(`${ID}.balanco`) ? ler(`${ID}.balanco`) === 'sim' : !calmo, inverter = ler(`${ID}.inverter`) === 'sim';
  const tela = $<HTMLCanvasElement>('cena'), gl = tela.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('sem WebGL 2');
  // O relevo e as texturas sao calculados em segundo plano; a montanha, aqui.
  const adiantado = preflight(); await adiantado?.started; const mundo: any = createWorld(), pronto: any = await adiantado?.done;
  const cena: any = criarCena(tela, gl, leve, () => balanco, mundo, pronto), som: any = (createAudio as any)({ sounds: pronto?.sounds }); let mudo = comecaMudo();
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, robo = false, t = 0, parou = 0;
  // No desafio, o caminho, o ceu e os aros sao os do dia. Na partida livre, a pessoa escolhe o caminho; o ceu se reveza e os aros mudam a cada voo.
  let caminho = Math.max(0, CAMINHOS.findIndex((_, i) => String(i) === ler(`${ID}.caminho`))), voos = 0;
  const sorteio = () => crypto.getRandomValues(new Uint32Array(1))[0]! % 1e6, plano = () => DIA ? planoDoDia(DIA) : { caminho, ceu: [0, 3, 1, 4, 2][voos % CEUS.length]!, semente: sorteio() };
  let atual = plano(), partida!: Partida;
  /** Outro voo. A montanha e sempre a mesma; mudam o caminho, o ceu e os aros. */
  const outra = () => { atual = plano(); partida = new Partida(mundo as Mundo, atual.caminho, atual.semente, atual.ceu); cena.iluminar(atual.ceu); parou = 0; $('veu').classList.remove('fechado'); };
  /** A abertura mostra o piloto ja la embaixo, perto do chao. */
  const vitrine = () => { outra(); for (let n = 0; n < 60 * 24; n++) partida.passo(1 / 60, null); };
  vitrine();
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const jogando = () => fase === 'jogo' && !pausado && !partida.acabou, cmd = criarComandos(jogando);
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  addEventListener('resize', () => { cena.medir(); if (pausado) desenhar(); });
  // Sem a placa de video nao ha o que mostrar. Quando ela volta, a pagina recomeca, com o que ja foi feito guardado.
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); pausar(true); }); tela.addEventListener('webglcontextrestored', () => { guardarNoMeio(); location.reload(); });

  // --- escolha do caminho na abertura, so na partida livre
  const escolha = document.createElement('div'); escolha.id = 'caminho'; escolha.setAttribute('role', 'group'); escolha.setAttribute('aria-label', 'Caminho');
  escolha.innerHTML = '<button type="button" aria-label="Caminho anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg></button><p role="status"><strong></strong><span></span></p><button type="button" aria-label="Próximo caminho"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg></button>';
  if (!DIA) $('jogar').before(escolha);
  function mostrarCaminho() { const c = CAMINHOS[caminho]!; escolha.querySelector('strong')!.textContent = c.nome; escolha.querySelector('span')!.textContent = `${c.jeito[0]!.toUpperCase()}${c.jeito.slice(1)}`; }
  function trocar(passo: number) { caminho = (caminho + passo + CAMINHOS.length) % CAMINHOS.length; gravar(`${ID}.caminho`, String(caminho)); if (fase === 'abertura') vitrine(); mostrarCaminho(); desenhar(); }
  escolha.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => trocar(i ? 1 : -1))); mostrarCaminho();

  // --- recados
  let recadoAte = 0, falaEm = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  let vistos = -1, kmh = -1, metros = -1, faixa = -1, ensinou = 0, parado = 0, mexeu = false, giroPronto = false;
  function painel() {
    { const m = missoes.ver(partida.pontos, feitos); if (m) { venceu ||= m.startsWith('Desafio'); recado(m, 2.4); $('falado').textContent = m; } }
    const s = partida.s, p = partida.pontos; if (p !== vistos) { vistos = p; $('pontos').textContent = String(p); }
    $('falta').textContent = `${partida.falta} m`; $('aros').textContent = String(partida.pegas); const v = Math.round(s.speed * 3.6), h = Math.max(0, Math.round(s.agl)), f = partida.faixa || (h < 8 ? 3 : 0); // 3: na largada, antes de voar
    if (v !== kmh) { kmh = v; $('kmh').textContent = String(v); } if (h !== metros) { metros = h; $('altura').textContent = String(h); }
    if (f !== faixa) { faixa = f; $('rente').textContent = ['Alto', 'Rasante', 'Rente!', 'Salto'][f]!; $('rente').parentElement!.dataset.faixa = String(f); }
    // Fim da espera do giro: o botao acende e, depois do primeiro giro, um recado avisa que ja da para girar de novo.
    const pronto = fase === 'jogo' && !partida.acabou && !partida.volta && s.phase === 'flight' && s.t > 7 && partida.recarga >= 1;
    if (pronto !== giroPronto) { giroPronto = pronto; $('giro').classList.toggle('pronto', pronto); if (pronto && partida.giros > 0 && t > recadoAte) recado('Giro pronto!', 1.2); }
    $('veu').classList.toggle('fechado', partida.volta > .16); ensinar();
  }
  const dizer = (f: string, seg = 1.1) => { recado(f, seg); if (t > falaEm) { falaEm = t + 3; $('falado').textContent = f; } };
  /** Nos primeiros segundos, o que fazer, um recado por vez. */
  function ensinar() {
    const s = partida.s; if (partida.acabou || partida.volta) return;
    // Quem ainda nao mexeu, ou parou de mexer, ve o que fazer antes de qualquer outra dica.
    const chama = parado > (mexeu ? 9 : 2.6); $('manche').classList.toggle('chama', chama);
    if (chama) { if (t > recadoAte) dizer(cmd.temControle && !cmd.toque ? 'Use o analógico para voar' : cmd.toque ? 'Arraste para voar' : 'Use as setas para voar', 2.6); return; }
    if (ensinou === 0 && s.t > 6.5) { ensinou = 1; dizer('Desça e voe rente ao chão!', 2.4); } else if (ensinou === 1 && s.t > 11) { ensinou = 2; dizer('Passe pelos aros!', 1.8); }
    else if (ensinou === 2 && s.t > 24 && !partida.giros && s.agl > 9) { ensinou = 3; dizer(`Dê um giro! ${cmd.temControle ? 'Aperte A.' : cmd.toque ? 'Toque em Giro.' : 'Aperte Espaço.'}`, 2); }
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function iniciar() {
    if (naTela()) return;
    // Na partida livre, cada voo tem outro ceu e outros aros.
    if (!DIA && fase !== 'abertura') voos++; outra(); vale = DIA === diaDeHoje(); venceu = false; ensinou = 0; parado = 0; mexeu = false;
    fase = 'jogo'; pausado = false; falaEm = t + 3; cmd.soltar(); mostrarTelas(); som.unlock(); ouvir(0);
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    recado(ALVO ? `${FACA} ${valor(ALVO)}!` : 'Mergulhe!', 1.8); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  function avisar(a: Aviso) {
    switch (a) {
      case 'aro': som.effect('gate', 0, .6); break;
      case 'giro': som.effect('gate'); recado(`Giro! +${POR_GIRO}`, 1.2); break;
      case 'rasante': recado('Rasante!', 1); break;
      case 'bateu': som.effect('brush'); recado('Encostou! Já volta ao ar.', 1.5); break;
      case 'voltou': break;
      case 'chegou': recado(partida.quedas ? 'Chegou! Paraquedas aberto.' : `Voo limpo! +${partida.limpo}`, 2.6); $('falado').textContent = 'Você chegou ao fim do voo!'; break;
      case 'tempo': recado('O tempo acabou!', 2.4); break;
    }
    if (ALVO && !venceu && partida.pontos >= ALVO && !partida.acabou) { venceu = true; recado('Desafio vencido! Continue!', 2.2); $('falado').textContent = 'Desafio vencido!'; }
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [], venceu = false;
  /** O que as conquistas, as estrelas e as missoes medem. */
  const feitos = () => ({ aros: partida.pegas, giros: partida.giros, rasante: Math.floor(partida.metrosRente), rente: Math.floor(partida.maiorRente), chegou: Number(partida.chegou), agulhas: partida.chegou && partida.caminho === 2 ? partida.pegas : 0, limpo: partida.chegou && !partida.quedas ? partida.pegas : 0 });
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
    $('titulo').textContent = n ? valor(n) : encerrou ? 'Partida encerrada' : 'Quase!'; $('titulo').className = 'fim';
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${META}.` : `Faltou pouco: são mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
      : encerrou ? 'Você encerrou antes da hora. Quando quiser, tente de novo!' : `${partida.pegas} de ${AROS} aros, ${Math.floor(partida.metrosRente).toLocaleString('pt-BR')} metros rente ao chão e ${partida.giros} ${partida.giros === 1 ? 'giro' : 'giros'}.${partida.quedas ? ` Você encostou ${partida.quedas} ${partida.quedas === 1 ? 'vez' : 'vezes'}: suba um pouco antes das subidas.` : partida.chegou ? ' E sem encostar nenhuma vez!' : ''}`;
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
    const menu = fase !== 'jogo', fim = menu && naTela(); cena.recuar(menu || pausado); escolha.hidden = fim;
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('toque').hidden = menu || pausado || !cmd.toque; esconderSeta(!menu && !pausado);
    $('dica').textContent = DIA ? `Hoje: ${CAMINHOS[atual.caminho]!.nome}, ${CEUS[atual.ceu]}.` : cmd.temControle ? 'Analógico esquerdo: vira, sobe e desce. A (✕): giro.' : cmd.toque ? 'Arraste à esquerda para voar. Botão: giro.' : 'Setas ou WASD: viram, sobem e descem. Espaço: giro.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { $('musica').setAttribute('aria-pressed', String(musica)); $('balanco').setAttribute('aria-pressed', String(balanco)); $('inverter').setAttribute('aria-pressed', String(inverter)); }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; cmd.soltar(); guardarTempo(); ouvir(0); if (!x) som.unlock(); mostrarTelas(); }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return mudo; }, ajustar(m) { mudo = m; if (jogando()) som.unlock(); ouvir(0); } });
  $('musica').addEventListener('click', () => { musica = !musica; gravar(`${ID}.musica`, musica ? 'sim' : 'nao'); ouvir(0); opcoes(); });
  $('balanco').addEventListener('click', () => { balanco = !balanco; gravar(`${ID}.balanco`, balanco ? 'sim' : 'nao'); opcoes(); desenhar(); });
  $('inverter').addEventListener('click', () => { inverter = !inverter; gravar(`${ID}.inverter`, inverter ? 'sim' : 'nao'); opcoes(); });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); pausar(!pausado); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.unlock(); }, { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && jogando()) { pausar(true); desenhar(); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (jogando()) pausar(true); } else if (pausado) desenhar(); });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; if (jogando()) $('toque').hidden = !cmd.toque; }, true);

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
  // Celular: comeca nitido, desce se pesar e lembra o degrau. Computador: comeca com todo o detalhe e, se ele sair, nao volta no meio da partida, porque remontar o cenario engasga.
  const nitidez = criarNitidez({ ultimo: NIVEIS.length - 1, topo: 1, inicio: leve ? 1 : 0, aplicar: n => { cena.nivel = n; }, ...(leve ? { ler: () => ler(`${ID}.nitidez`), gravar: (n: string) => gravar(`${ID}.nitidez`, n) } : {}) });
  if (leve) cena.nivel = nitidez.nivel;
  function mover(dt: number) {
    if (fase === 'abertura') { if (balanco) { partida.passo(dt, null); $('veu').classList.toggle('fechado', partida.volta > .16); if (partida.acabou) { partida.descer(dt); if ((parou += dt) > 3) vitrine(); } } return; }
    if (partida.acabou) { parou += dt; partida.descer(dt); if (fase === 'jogo' && parou > 3) terminar(); return; }
    if (fase !== 'jogo') return;
    const c: Comando | null = robo ? null : cmd.ler(inverter); if (!c || c.lado || c.sobe) { parado = 0; mexeu = true; } else parado += dt;
    const avisos = partida.passo(dt, c); for (const a of avisos) avisar(a);
  }
  /** O som acompanha o voo: vento, tecido, chao perto e musica. Nas telas, so a musica, baixinha, e nada na abertura. */
  function ouvir(dt: number) {
    const v = mudo || fase === 'abertura' ? 0 : volumeGeral();
    som.update(partida.s, { sound: fase === 'jogo' ? v : 0, music: musica ? v * .38 : 0, paused: pausado || tutorial.aberto, light: atual.ceu, cam: 'chase', camera: cena.camera, herd: mundo.herd, cameraRoll: balanco ? .7 : 0, view: 'flight', mode: 'free' }, dt);
  }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); if (fase === 'jogo') painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  function desenhar() { cena.desenhar(partida.s, atual.caminho, partida.aros, t, fase === 'abertura' && innerWidth > innerHeight ? 'pole' : 'chase', fase === 'jogo'); }
  let ultimo = 0, andando = 0, par = false;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado || tutorial.aberto) return;
    // Na abertura e no resultado, 30 quadros por segundo bastam e poupam a bateria.
    if (fase !== 'jogo' && (par = !par)) return; desenhar(); ouvir(dt);
    // Aparelho que nao acompanha perde nitidez e sombra, um degrau por vez, em vez de engasgar.
    nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.dispose(); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (ALVO) $('rotulo').textContent = `de ${ALVO}`;
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  avancar(1 / 60); await adiantar(cena.renderer, desenhar); desenhar(); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar,
    /** Joga sozinho, pelo mesmo caminho de quem joga, sem desenhar. */
    robo(seg: number) { robo = true; for (let n = 0; n < seg * 30 && fase === 'jogo'; n++) { t += 1 / 30; mover(1 / 30); } robo = false; if (fase === 'jogo') painel(); },
    /** Um quadro com o piloto jogando, com imagem. */
    quadro(dt: number) { t += dt; robo = true; mover(dt); robo = false; if (fase === 'jogo') painel(); if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; } desenhar(); },
    estado: () => { const s = partida.s; return { fase, pausado, balanco, musica, inverter, caminho: atual.caminho, ceu: atual.ceu, semente: atual.semente, d: s.d, x: s.x, y: s.y, rumo: s.heading, mergulho: s.angle, altura: s.agl, velocidade: s.speed, falta: partida.falta, aros: partida.pegas, giros: partida.giros, quedas: partida.quedas, rente: partida.metrosRente, volta: partida.volta, limpo: partida.limpo, pontos: partida.pontos, segundos: partida.segundos, acabou: partida.acabou, chegou: partida.chegou, venceu, nivel: cena.nivel }; },
    partida: () => partida, cena, CAMINHOS,
    /** Para as fotos: outro voo, neste caminho e ceu, ja depois de `d` metros. */
    ir(n: number, ceu: number, semente: number, d = 0) { atual = { caminho: n, ceu, semente }; partida = new Partida(mundo, n, semente, ceu); cena.iluminar(ceu); parou = 0; fase = 'jogo'; for (let k = 0; k < 14000 && !partida.acabou && (partida.s.d < d || partida.volta); k++) { t += 1 / 60; partida.passo(1 / 60, null); } cena.recuar(false); $('veu').classList.remove('fechado'); painel(); },
    /** Muda o recorte da imagem (dx, dy e zoom, em partes da tela) e desenha. */
    foto(dx = 0, dy = 0, zoom = 1, vista = 'chase', guia = false) { cena.enquadrar({ dx, dy, zoom }); cena.desenhar(partida.s, atual.caminho, partida.aros, t, vista, guia); },
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
