// Duelo de Dragoes, versao modificada do Dragon Aces, de abouchedidxcode (MIT). Este arquivo liga a batalha as pecas comuns da Jogarena:
// telas, tutorial, pausa, som, ranking, desafio do dia, limite de tempo, controle e aviso de erro. As regras estao em partida.ts; o ceu, os dragoes e o som, em batalha/.
import './jogo.css';
import './batalha.css';
import { criarComandos } from './comandos.ts';
import { DRAGOES, MODOS, Partida, planoDoDia, type Plano } from './partida.ts';
import { criarPiloto } from './piloto.ts';
import { Audio } from './batalha/client/js/audio.js';
import { Game } from './batalha/client/js/game.js';
import { Hud } from './batalha/client/js/hud.js';
import { relogio } from './batalha/client/js/relogio.js';
import { Showcase } from './batalha/client/js/ui-showcase.js';
import { World3D } from './batalha/client/js/render/scene.js';
import { getWorld } from './batalha/shared/room.js';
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
const ID = 'duelo-de-dragoes' satisfies Jogo;
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
/** Do mais bonito ao mais leve: a qualidade do original (0 a 2) e quanto da nitidez cheia a imagem usa. */
const NO_CELULAR = [[0, 1], [0, .86], [0, .74], [0, .62], [0, .5]] as const, NO_COMPUTADOR = [[2, 1], [1, 1], [1, .84], [1, .7], [0, 1], [0, .75]] as const;
const LUGAR = ['', '1º lugar', '2º lugar', '3º lugar', '4º lugar', '5º lugar', '6º lugar'];
function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  const calmo = menosMovimento(), leve = matchMedia('(hover:none) and (pointer:coarse)').matches;
  let balanco = ler(`${ID}.balanco`) ? ler(`${ID}.balanco`) === 'sim' : !calmo, musica = ler(`${ID}.musica`) !== 'nao', inverte = ler(`${ID}.inverte`) === 'sim', mudo = comecaMudo();
  const tela = $<HTMLCanvasElement>('cena');
  const contar = (k: number) => { $('carga').style.setProperty('--ready', String(Math.max(.05, k))); const p = $('carga').querySelector('.c-parte'); if (p) p.textContent = `${Math.round(k * 100)}%`; };
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, t = 0;
  const lido = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(ler(`${ID}.${nome}`))) || 0));
  // No desafio, o dragao e os rivais sao os do dia. Na partida livre, a pessoa escolhe, e os rivais mudam a cada partida.
  const livre: Plano = { dragao: lido('dragao', DRAGOES.length - 1), modo: lido('modo', MODOS.length - 1), semente: 1 };
  const sortear = () => { livre.semente = crypto.getRandomValues(new Uint32Array(1))[0]!; }; sortear();
  const plano = (): Plano => DIA ? planoDoDia(DIA) : { ...livre };
  // --- carga: o ceu, a ilha e o castelo do original
  const cmd = criarComandos(tela), mesa = cmd.mesa, palco: any = new World3D(tela), mundo: any = getWorld(), som: any = new Audio();
  const niveis = leve ? NO_CELULAR : NO_COMPUTADOR, [qualidade] = niveis[Math.floor(Number(ler(`${ID}.nitidez`)))] ?? niveis[0];
  await palco.load('', (_: string, k: number) => contar(k * .6), qualidade);
  palco.addSkyIslands(mundo); await palco.terrainReady; contar(.62);
  const painelDele: any = new (Hud as any)(); painelDele.audio = som; painelDele.buildRadarMap(palco.terrainData.data, palco.terrainData.n);
  let partida!: Partida, jogo: any = null, atual = plano(), chegando = 0, corrido = 0;
  /** A abertura mostra o filme do original: o dragao escolhido voando pela ilha. */
  const filme: any = new Showcase(palco, DRAGOES[atual.dragao]!.id, null as any, mundo as any);
  function desmontar() { if (jogo) { jogo.dispose(); jogo = null; } palco.fx.pools?.forEach((p: any) => p.clear?.()); }
  function montar(p: Plano) {
    desmontar(); atual = p; partida = new Partida(p); relogio.ms = 0; chegando = 0; filme.hide();
    jogo = new Game({ world3d: palco, world: mundo, audio: som, input: mesa, hud: painelDele, conn: partida, welcome: partida.boasVindas, onLeave: null } as any); jogo.calmo = !balanco; partida.tela = jogo; partida.entregar();
  }
  function vitrine() { desmontar(); atual = plano(); filme.breed !== DRAGOES[atual.dragao]!.id && filme.setBreed(DRAGOES[atual.dragao]!.id, balanco); filme.show(); }
  partida = new Partida(atual); mesa.invertY = inverte;
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const jogando = () => fase === 'jogo' && !pausado && !partida.acabou && !tutorial?.aberto;
  let tutorial: ReturnType<typeof criarTutorial>; tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  addEventListener('resize', () => { palco.resize(); if (pausado) desenhar(0); });
  // Sem a placa de video nao ha o que mostrar. Quando ela volta, a pagina recomeca, com o que ja foi feito guardado.
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); pausar(true); }); tela.addEventListener('webglcontextrestored', () => { guardarNoMeio(); location.reload(); });

  // --- escolha do dragao e do tipo de batalha, na abertura da partida livre
  const escolha = document.createElement('div'); escolha.id = 'escolha';
  function seletor(nome: 'dragao' | 'modo', rotulo: string, lista: readonly { nome: string; jeito: string }[]) {
    const d = document.createElement('div'); d.id = nome; d.setAttribute('role', 'group'); d.setAttribute('aria-label', rotulo);
    const b = (diz: string, traco: string) => `<button type="button" aria-label="${diz}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${traco}"/></svg></button>`;
    d.innerHTML = `${b(`${rotulo}: anterior`, 'M15 4l-8 8 8 8')}<p role="status"><strong></strong><span></span></p>${b(`${rotulo}: seguinte`, 'M9 4l8 8-8 8')}`;
    const mostrar = () => { const x = lista[livre[nome]]!; d.querySelector('strong')!.textContent = x.nome; d.querySelector('span')!.textContent = x.jeito; };
    d.querySelectorAll('button').forEach((q, i) => q.addEventListener('click', () => { const n = lista.length; livre[nome] = (livre[nome] + (i ? 1 : -1) + n) % n; gravar(`${ID}.${nome}`, String(livre[nome])); mostrar(); if (fase !== 'jogo') vitrine(); }));
    mostrar(); escolha.append(d);
  }
  if (!DIA) { seletor('dragao', 'Dragão', DRAGOES); seletor('modo', 'Batalha', MODOS); }
  $('jogar').before(escolha);
  $('texto').after($('soma'));

  // --- recados
  let recadoAte = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  const por = (id: string, texto: string) => { const e = $(id); if (e.textContent !== texto) e.textContent = texto; };
  function painel() {
    const x = missoes.ver(partida.pontos, feitos); if (x) { venceu ||= x.startsWith('Desafio'); recado(x, 2.4); $('falado').textContent = x; }
    por('pontos', partida.pontos.toLocaleString('pt-BR')); $('timer').classList.toggle('pouco', partida.falta() < 15);
    if (ALVO && !venceu && partida.pontos >= ALVO) { venceu = true; $('falado').textContent = 'Desafio vencido!'; }
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function iniciar() {
    if (naTela()) return;
    if (!DIA) sortear(); montar(plano()); vale = DIA === diaDeHoje(); venceu = false; ganhas = [];
    fase = 'jogo'; pausado = false; cmd.soltar(); som.start(); mesa.enabled = true; mesa.lock(); mostrarTelas(); musicar();
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    recado(ALVO ? `${FACA} ${valor(ALVO)}!` : atual.modo ? 'Seu time contra o deles!' : DRAGOES[atual.dragao]!.nome, 1.8); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [], venceu = false;
  /** O que as conquistas, as estrelas e as missoes medem. */
  const feitos = () => { const p = partida, e = p.eu, fim = p.acabou; return { quedas: e.kills, seguidas: e.bestStreak, sopro: p.sopros, teleguiado: p.teleguiados, poder: p.poderes, santuario: p.santuarios, ajudas: e.assists, longe: p.longe, vinganca: p.vingancas, lider: Number(fim && !p.plano.modo && p.lugar === 1 && e.kills > 0), time: Number(fim && !!p.plano.modo && p.venceu), intocado: Number(fim && !p.plano.modo && p.lugar === 1 && e.kills > 0 && !e.deaths) }; };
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
    const p = partida, e = p.eu;
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${META}.` : `Faltou pouco: são mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
      : encerrou ? 'Você encerrou antes do fim. Os pontos até aqui valem.'
      : p.plano.modo ? (p.venceu ? `Seu time venceu por ${p.times[0]} a ${p.times[1]}!` : p.times[0] === p.times[1] ? `Empate em ${p.times[0]} a ${p.times[1]}.` : `O outro time venceu por ${p.times[1]} a ${p.times[0]}.`)
      : p.venceu ? 'Você dominou o céu: 1º lugar!' : `Você terminou em ${LUGAR[p.lugar] ?? `${p.lugar}º lugar`}.`;
    $('soma').hidden = !n && !e.deaths; $('soma').innerHTML = [['Derrubou', e.kills], ['Ajudou', e.assists], ['Seguidos', e.bestStreak], ['Dano', Math.round(e.dmgDealt)], ['Caiu', e.deaths]].map(([x, v]) => `<li>${x}<b>${v}</b></li>`).join('');
    mesa.enabled = false; mesa.unlock(); vitrine(); musicar();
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
    $('tela').hidden = !menu; $('hud').hidden = $('pausar').hidden = menu; $('touch').classList.toggle('hidden', menu || !mesa.isTouch); $('overlay').hidden = menu; $('pausa').hidden = !pausado; esconderSeta(!menu && !pausado);
    $('dica').textContent = DIA ? `Hoje você voa com o ${DRAGOES[atual.dragao]!.nome}.` : cmd.temControle ? 'Analógico esquerdo: mira. RT (R2): fogo. LT (L2): sopro. Y (△): teleguiado. X (□): poder.' : cmd.toque || leve ? 'Arraste para mirar e segure Fogo.' : 'Mouse mira, clique solta fogo, botão direito sopra.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { for (const [id, x] of [['musica', musica], ['inverte', inverte], ['balanco', balanco]] as const) $(id).setAttribute('aria-pressed', String(x)); }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; cmd.soltar(); guardarTempo(); jogo.paused = x; som.setMuffled(x); mostrarTelas(); if (x) { mesa.unlock(); desenhar(0); } else mesa.lock(); }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return mudo; }, ajustar(m) { mudo = m; ouvir(); } });
  $('musica').addEventListener('click', () => { musica = !musica; gravar(`${ID}.musica`, musica ? 'sim' : 'nao'); ouvir(); opcoes(); });
  $('inverte').addEventListener('click', () => { inverte = !inverte; mesa.invertY = inverte; gravar(`${ID}.inverte`, inverte ? 'sim' : 'nao'); opcoes(); });
  $('balanco').addEventListener('click', () => { balanco = !balanco; if (jogo) jogo.calmo = !balanco; gravar(`${ID}.balanco`, balanco ? 'sim' : 'nao'); opcoes(); });
  // Esc com o mouse preso so solta o mouse, sem avisar a pagina: soltar o mouse pausa.
  mesa.onLockChange = (preso: boolean) => { if (!preso && jogando()) pausar(true); };
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); pausar(!pausado); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => som.start(), { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && jogando()) { pausar(true); desenhar(0); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (jogando()) pausar(true); } else if (pausado) desenhar(0); });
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
  const NIVEIS = leve ? NO_CELULAR : NO_COMPUTADOR; let qual = -1;
  const aplicar = (n: number) => { const [q, e] = NIVEIS[n]!; if (q !== qual) { qual = q; palco.setQuality(q); } palco.setRenderScale(e); };
  const nitidez = criarNitidez({ ultimo: NIVEIS.length - 1, inicio: leve ? 0 : 1, aplicar, ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) }); aplicar(nitidez.nivel);
  function mover(dt: number) {
    if (fase !== 'jogo') { if (balanco || !corrido) filme.update(dt); return; }
    relogio.ms += dt * 1000; partida.passo(dt); jogo.update(dt);
    if (partida.acabou) { if (!chegando) recado('Fim da batalha!', 1.8); if ((chegando += dt) > 1.8) terminar(); }
  }
  let volumeDe = -1, musicaDe = -1;
  function ouvir() { const v = mudo ? 0 : volumeGeral() * .9, q = musica ? .7 : 0; if (v !== volumeDe) { volumeDe = v; som.setVolume(v); } if (q !== musicaDe) { musicaDe = q; som.setMusicVolume(q); } }
  /** As musicas do original: uma no filme da abertura, outra na batalha. */
  function musicar() { som.music(fase === 'jogo' ? 'battle' : 'menu'); }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); if (fase === 'jogo') painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  function desenhar(dt = 1 / 60) { corrido += dt; palco.update(dt, corrido); palco.updateGlare(mundo); palco.render(); }
  let ultimo = 0, andando = 0, par = false, junto = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado || tutorial.aberto) return;
    // Na abertura e no resultado, 30 quadros por segundo bastam e poupam a bateria. Parado, nem isso.
    junto += dt; if (fase !== 'jogo' && (par = !par)) return; const passou = junto; junto = 0;
    if (fase !== 'jogo' && !balanco && corrido > 2) return;
    desenhar(passou); ouvir();
    // Aparelho que nao acompanha perde nitidez e sombra, um degrau por vez, em vez de engasgar.
    nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.setVolume(0); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe a carta ${cartaDoDia(DIA).nome}.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (ALVO) $('rotulo').textContent = `de ${ALVO}`;
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  vitrine(); if (palco.post.dirty) palco.post.rebuild(); filme.update(1 / 60); { let k = .62; const anda = setInterval(() => contar(k += (.96 - k) * .05), 250); await palco.aquecer(); clearInterval(anda); } contar(.97); await new Promise(r => setTimeout(r, 0));
  avancar(1 / 60); desenhar(0); musicar(); ouvir(); contar(1); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar,
    /** Luta sozinho, pelo mesmo caminho de quem joga, sem desenhar. */
    robo(seg: number, h = 1 / 30) { mesa.robo = criarPiloto(jogo, mundo); for (let n = 0; n < seg / h && fase === 'jogo'; n++) { t += h; mover(h); } mesa.robo = null; if (fase === 'jogo') painel(); },
    /** Um quadro com o piloto voando, com imagem. */
    quadro(dt: number) { t += dt; mesa.robo ??= criarPiloto(jogo, mundo); mover(dt); if (fase === 'jogo') painel(); if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; } desenhar(dt); },
    solto: () => { mesa.robo = null; },
    /** De volta ao filme da abertura, para as fotos. */
    abertura() { mesa.robo = null; fase = 'abertura'; mostrarTelas(); vitrine(); },
    estado: () => ({ fase, pausado, balanco, musica, inverte, ...atual, pontos: partida.pontos, falta: partida.falta(), acabou: partida.acabou, quedas: partida.eu.kills, caiu: partida.eu.deaths, vida: partida.eu.hp, vivo: jogo?.me.alive, dragoes: partida.sala.ents.size, mira: jogo ? [jogo.aimYaw, jogo.aimPitch] : null, onde: jogo ? [...jogo.fs.p] : null, velocidade: jogo?.fs.speed, nivel: nitidez.nivel, recorde }),
    partida: () => partida, jogo: () => jogo, feitos, palco, som, mesa, filme, mundo, DRAGOES, MODOS,
    ir(p: Plano) { montar(p); fase = 'jogo'; mesa.enabled = true; mostrarTelas(); painel(); },
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
