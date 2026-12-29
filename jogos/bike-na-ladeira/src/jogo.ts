// Bike na Ladeira, versao modificada do Cota Cero, de ammosu (MIT). Este arquivo liga a partida as pecas comuns da Jogarena:
// telas, tutorial, pausa, som, ranking, desafio do dia, limite de tempo, controle e aviso de erro. As regras estao em partida.ts, e a imagem, em cena.js.
import './jogo.css';
import { criarCena, NIVEIS } from './cena.js';
import { criarComandos } from './comandos.ts';
import { LUZES, Partida, planoDoDia, POR_MANOBRA, TRECHOS, type Aviso, type Comando, type Luz } from './partida.ts';
import { createAudio } from './mundo/audio.js';
import { launchCue, turnCue } from './mundo/notes.js';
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
const ID = 'bike-na-ladeira' satisfies Jogo;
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

/** Depois da chegada, a bicicleta freia e para na praca. So a imagem anda; os pontos ja estao fechados. */
function freando(b: any, t: number) {
  const longe = Math.min(10, b.speed * .68), para = Math.min(1.78, 2 * longe / Math.max(.01, b.speed)), v = 1 - Math.min(1, t / Math.max(.01, para)), d = longe * (1 - v * v);
  return { ...b, s: b.s + d, runout: t, front: 1, speed: v * b.speed, lean: b.lean * v, steer: b.steer * v, pedal: 0, shift: -.46 * v, wheel: b.wheel + d / .36, frontWheel: b.frontWheel + d / .36, rearWheel: b.rearWheel + d / .36 };
}

async function comecar() {
  const calmo = menosMovimento(), leve = matchMedia('(hover:none) and (pointer:coarse)').matches;
  let musica = ler(`${ID}.musica`) !== 'nao'; let balanco = ler(`${ID}.balanco`) ? ler(`${ID}.balanco`) === 'sim' : !calmo;
  const tela = $<HTMLCanvasElement>('cena'), gl = tela.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('sem WebGL 2');
  const cena: any = await criarCena(tela, gl, leve, () => balanco), som: any = createAudio(); let mudo = comecaMudo();
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, robo = false, t = 0, parou = 0;
  // No desafio, a ladeira, a luz e as estrelas sao as do dia. Na partida livre, a pessoa escolhe a ladeira; a luz se reveza e as estrelas mudam a cada descida.
  let trecho = Math.max(0, TRECHOS.findIndex((_, i) => String(i) === ler(`${ID}.ladeira`))), descidas = 0;
  const sorteio = () => crypto.getRandomValues(new Uint32Array(1))[0]! % 1e6, plano = (): { trecho: number; luz: Luz; semente: number } => DIA ? planoDoDia(DIA) : { trecho, luz: LUZES[descidas % 2]!, semente: sorteio() };
  let atual = plano(), partida = new Partida(atual.trecho, atual.semente, atual.luz); cena.carregar(partida.trecho.line, atual.luz);
  /** Outra descida. Trocar de ladeira monta outra parte da cidade. */
  const outra = () => { atual = plano(); partida = new Partida(atual.trecho, atual.semente, atual.luz); cena.carregar(partida.trecho.line, atual.luz); parou = 0; };
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const jogando = () => fase === 'jogo' && !pausado && !partida.acabou, cmd = criarComandos(jogando);
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  addEventListener('resize', () => { cena.medir(); if (pausado) desenhar(); });
  // Sem a placa de video nao ha o que mostrar. Quando ela volta, a pagina recomeca, com o que ja foi feito guardado.
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); pausar(true); }); tela.addEventListener('webglcontextrestored', () => { guardarNoMeio(); location.reload(); });

  // --- escolha da ladeira na abertura, so na partida livre
  const escolha = document.createElement('div'); escolha.id = 'ladeira'; escolha.setAttribute('role', 'group'); escolha.setAttribute('aria-label', 'Ladeira');
  escolha.innerHTML = '<button type="button" aria-label="Ladeira anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg></button><p role="status"><strong></strong><span></span></p><button type="button" aria-label="Próxima ladeira"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg></button>';
  if (!DIA) $('jogar').before(escolha);
  function mostrarLadeira() { const [nome, de] = TRECHOS[trecho]!.nome.split(', '); escolha.querySelector('strong')!.textContent = nome!; escolha.querySelector('span')!.textContent = `${de![0]!.toUpperCase()}${de!.slice(1)}, ${Math.round((partida.fim - partida.inicio) / 10) * 10} metros`; }
  /** Mostra a tela de carregamento quando a cidade vai ser montada de novo: isso leva de um a alguns segundos. */
  let trocando = false;
  function trocar(passo: number) {
    if (trocando) return; trecho = (trecho + passo + TRECHOS.length) % TRECHOS.length; gravar(`${ID}.ladeira`, String(trecho));
    const longe = TRECHOS[trecho]!.line !== partida.trecho.line, fazer = () => { outra(); fase = 'abertura'; mostrarLadeira(); desenhar(); $('carga').hidden = true; trocando = false; if (longe) escolha.querySelectorAll('button')[passo > 0 ? 1 : 0]!.focus({ preventScroll: true }); };
    if (!longe) fazer(); else { trocando = true; $('carga').hidden = false; requestAnimationFrame(() => setTimeout(fazer, 30)); }
  }
  escolha.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => trocar(i ? 1 : -1))); mostrarLadeira();

  // --- recados
  let recadoAte = 0, falaEm = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  let vistos = -1, kmh = -1, avisado: unknown = null;
  function painel() {
    { const m = missoes.ver(partida.pontos, feitos); if (m) { venceu ||= m.startsWith('Desafio'); recado(m, 2.4); $('falado').textContent = m; } }
    const p = partida.pontos; if (p !== vistos) { vistos = p; $('pontos').textContent = String(p); }
    $('falta').textContent = `${partida.falta} m`; $('estrelas').textContent = String(partida.pegas); const v = Math.round(partida.b.speed * 3.6); if (v !== kmh) { kmh = v; $('kmh').textContent = String(v); }
    ensinar();
  }
  const dizer = (f: string, seg = 1.1) => { recado(f, seg); if (t > falaEm) { falaEm = t + 3; $('falado').textContent = f; } };
  /** Os saltos e as curvas fechadas, avisados a tempo de fazer alguma coisa. */
  function ensinar() {
    const b = partida.b; if (partida.acabou || b.crash || !b.grounded) return;
    const salto: any = launchCue(b), curva: any = !salto && turnCue(b);
    if (salto && salto !== avisado && salto.s - b.s < b.speed * 1.5) { avisado = salto; dizer(partida.manobras < 2 ? `Salto! ${cmd.temControle ? 'Aperte A!' : cmd.toque ? 'Toque em Manobra!' : 'Aperte Espaço!'}` : 'Salto!', 1.3); }
    else if (curva?.urgent && curva.current !== avisado) { avisado = curva.current; dizer('Freie!'); }
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function iniciar() {
    if (naTela()) return;
    // A ladeira da abertura serve para a primeira partida livre; depois, cada tentativa muda as estrelas e a luz.
    if (!DIA && fase !== 'abertura') descidas++; outra(); vale = DIA === diaDeHoje(); venceu = false; avisado = null;
    fase = 'jogo'; pausado = false; falaEm = t + 3; cmd.soltar(); mostrarTelas(); som.unlock(); ouvir(0); som.play({ type: 'start' });
        comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    recado(ALVO ? `${FACA} ${valor(ALVO)}!` : 'Desça até a praça!', 1.8); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  function avisar(a: Aviso) {
    switch (a) {
      case 'estrela': som.play({ type: 'star', count: (partida.pegas - 1) % 5 }); break;
      case 'manobra': recado(`Manobra! +${POR_MANOBRA}`, 1.2); break;
      case 'bateu': recado('Caiu! Já volta para a rua.', 1.5); break;
      case 'chegou': recado('Chegou!', 2.4); $('falado').textContent = 'Você chegou à praça!'; break;
      case 'tempo': recado('O tempo acabou!', 2.4); break;
    }
    if (ALVO && !venceu && partida.pontos >= ALVO && !partida.acabou) { venceu = true; recado('Desafio vencido! Continue!', 2.2); $('falado').textContent = 'Desafio vencido!'; }
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [], venceu = false;
  /** O que as conquistas, as estrelas e as missoes medem. */
  const feitos = () => ({ estrelas: partida.pegas, manobras: partida.manobras, limpa: partida.chegou && !partida.quedas ? partida.pegas : 0, chegou: Number(partida.chegou), ar: Math.round(partida.ar * 10) / 10, enfeitados: partida.chegou && partida.manobras >= partida.saltos ? partida.saltos : 0 });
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
      : encerrou ? 'Você encerrou antes da hora. Quando quiser, tente de novo!' : `${partida.pegas} de 100 estrelas, ${partida.manobras} ${partida.manobras === 1 ? 'manobra' : 'manobras'} e ${partida.chegou ? `${partida.rapidez} pontos pela rapidez` : 'o tempo acabou antes da praça'}.${partida.quedas ? ` Você caiu ${partida.quedas} ${partida.quedas === 1 ? 'vez' : 'vezes'}: freie antes das curvas.` : ' E sem cair nenhuma vez!'}`;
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
    $('dica').textContent = DIA ? `Hoje: ${partida.trecho.nome}, ${atual.luz === 'day' ? 'de dia' : 'no fim da tarde'}.` : cmd.temControle ? 'Analógico esquerdo: vira. B (○): freia. A (✕): manobra no salto.' : cmd.toque ? 'Arraste à esquerda para virar. Botões: freio e manobra.' : 'Setas ou A e D: viram. Seta para baixo: freia. Espaço: manobra.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { $('musica').setAttribute('aria-pressed', String(musica)); $('balanco').setAttribute('aria-pressed', String(balanco)); }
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
  $('balanco').addEventListener('click', () => { balanco = !balanco; gravar(`${ID}.balanco`, balanco ? 'sim' : 'nao'); opcoes(); });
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
    if (fase === 'abertura') { if (balanco) { partida.passo(dt, null); if (partida.acabou && (parou += dt) > 3) outra(); } return; }
    if (partida.acabou) { parou += dt; if (fase === 'jogo' && parou > 2.6) terminar(); return; }
    if (fase !== 'jogo') return;
    const c: Comando | null = robo ? null : cmd.ler(), avisos = partida.passo(dt, c); for (const e of partida.eventos) if (e.type !== 'split') som.play(e); for (const a of avisos) avisar(a);
  }
  /** O som acompanha a bicicleta: pneu, vento, plateia e musica. Nas telas, so a musica, baixinha, e nada na abertura. */
  function ouvir(dt: number) { som.update(figura(), dt, { screen: pausado ? 'pause' : fase === 'jogo' ? partida.acabou ? 'runout' : 'ride' : 'results', volume: mudo || fase === 'abertura' ? 0 : volumeGeral(), sound: !mudo, music: musica, camera: 'chase' }); }
  const figura = () => partida.chegou ? freando(partida.b, parou) : partida.b;
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); if (fase === 'jogo') painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  function desenhar(dt = 0) { cena.desenhar(figura(), partida.estrelas, t, dt, 'chase', fase === 'jogo'); }
  let ultimo = 0, andando = 0, par = false;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado || tutorial.aberto) return;
    // Na abertura e no resultado, 30 quadros por segundo bastam e poupam a bateria.
    if (fase !== 'jogo' && (par = !par)) return; desenhar(dt); ouvir(dt);
    // Aparelho que nao acompanha perde nitidez e sombra, um degrau por vez, em vez de engasgar.
    nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.close(); }); };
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
    /** Joga sozinho, pelo mesmo caminho de quem joga, sem desenhar. */
    robo(seg: number) { robo = true; for (let n = 0; n < seg * 30 && fase === 'jogo'; n++) { t += 1 / 30; mover(1 / 30); } robo = false; if (fase === 'jogo') painel(); },
    /** Um quadro com o piloto jogando, com imagem. */
    quadro(dt: number) { t += dt; robo = true; mover(dt); robo = false; if (fase === 'jogo') painel(); if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; } desenhar(dt); },
    estado: () => { const b = partida.b; return { fase, pausado, balanco, musica, trecho: atual.trecho, luz: atual.luz, semente: atual.semente, inicio: partida.inicio, fim: partida.fim, s: b.s, x: b.x, rumo: b.yaw, velocidade: b.speed, noChao: b.grounded, caido: b.crash, falta: partida.falta, estrelas: partida.pegas, manobras: partida.manobras, saltos: partida.saltos, quedas: partida.quedas, rapidez: partida.rapidez, pontos: partida.pontos, segundos: partida.segundos, acabou: partida.acabou, chegou: partida.chegou, venceu, nivel: cena.nivel, som: som.debug() }; },
    partida: () => partida, cena, TRECHOS,
    /** Para as fotos: outra descida, neste trecho e luz, ja depois de `s` metros da ladeira. */
    ir(n: number, luz: Luz, semente: number, s = 0) { atual = { trecho: n, luz, semente }; partida = new Partida(n, semente, luz); cena.carregar(partida.trecho.line, luz); parou = 0; fase = 'jogo'; robo = true; for (let k = 0; k < 9000 && !partida.acabou && partida.b.s < s; k++) { t += 1 / 60; partida.passo(1 / 60, null); } robo = false; cena.recuar(false); painel(); },
    /** Muda o recorte da imagem (dx, dy e zoom, em partes da tela) e desenha. */
    foto(dx = 0, dy = 0, zoom = 1, vista = 'chase', guia = false) { cena.enquadrar({ dx, dy, zoom }); cena.desenhar(figura(), partida.estrelas, t, 0, vista, guia); },
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
