// Cata-Certo. Este arquivo liga a esteira do original (usina/) às peças comuns da Jogarena: telas, tutorial, pausa, som,
// ranking, desafio do dia, limite de tempo, controle e aviso de erro. A esteira, os itens e os turnos são os do original.
import './usina/hud.css';
import './usina/title.css';
import './usina/paper.css';
import './usina/records.css';
import './usina/book.css';
import './usina/arrival.css';
import './usina/pick-zone.css';
import './usina/key-lesson.css';
import './usina/board.css';
import './usina/career.css';
import './usina/inspection.css';
import './usina/phone.css';
import './usina/phone-panels.css';
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { pontuar, sementeDe } from './partida.ts';
import { adiantar } from '../../comum/adiantar.ts';
import { colorir, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar } from '../../comum/album.ts';
import { esconderAvisoDoTempo, mostrarAvisoDoTempo, OUTRO_DIA } from '../../comum/aviso-de-tempo.ts';
import { REGRAS } from '../../cadastro.ts';
import { contarJogada } from '../../comum/contar.ts';
import { vigiarQueda } from '../../comum/controle-caiu.ts';
import { pararComAviso, protegerQuadro } from '../../comum/erro-no-meio.ts';
import { encerrarComCerteza, linhaDaMeta, mostrarEstado, setasNasTelas } from '../../comum/menu-de-pausa.ts';
import { criarMissoes } from '../../comum/missoes.ts';
import { criarRanking } from '../../comum/ranking.ts';
import { comecaMudo, ligarSom, passoNoVolume, volumeGeral } from '../../comum/som-geral.ts';
import { avisoDoTempo, contarTempo, fraseDoTempo, gravar, guardarTempo, jogouHoje, ler, maisTempo, podePedirMais, tempoAcabou } from '../../comum/tempo.ts';
import { criarTutorial } from '../../comum/tutorial.ts';

/** O mesmo da pasta, do endereco e do que fica guardado. O tipo so conhece os jogos prontos; por isso a volta por string. */
const ID = 'cata-certo';
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;

interface Turno { running: boolean; paused: boolean; dialog: string | null; bookOpen: boolean; shiftN: number; score: number; pulled: number; firstTry: number; bestStreak: number; finds: Set<string>; result: { stars: number } | null; endless: boolean }
interface Motor {
  estoque(): void; preparo: Promise<void>; renderer: Parameters<typeof adiantar>[0]; S: Turno; startShift(n?: number): boolean; endShift(): void; render(): void; step(seg: number): void;
  sound: { suspend(on: boolean): void; unlock(): void; ajustar(mudo: boolean, volume: number): void };
  CH: { rim: { color: { set(c: number): void; copy(c: unknown): void } }; baseColor: unknown }[];
}
declare global { interface Window { TS: Motor; CATA: { opcoes: string; mudo: boolean; volume: number; semente?: number; preso?: () => boolean } } }

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  // Nos testes, o relogio do original fica parado e quem anda e o teste; o desenho so sai quando pedido.
  const manual = TESTE && HASH.has('manual');
  window.CATA = { opcoes: [manual ? 'manual=1' : '', TESTE && HASH.has('toque') ? 'touch=1' : ''].filter(Boolean).join('&'), mudo: comecaMudo(), volume: volumeGeral() };
  const pronto = new Promise<void>(ok => document.addEventListener('ts-ready', () => ok(), { once: true }));
  await import('./usina/arrival.js');
  await import('./usina/game.js');
  await pronto;
  const motor = window.TS, S = motor.S;
  // Com o limite do dia estourado, nenhuma tecla do original tira da pausa.
  window.CATA.preso = () => esgotou;

  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, t = 0, turnoEscolhido = 0;
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const jogando = () => fase === 'jogo' && !pausado, cmd = criarComandos();
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');
  /** Desafio do dia e convite valem sempre o primeiro turno, igual para todos. */
  const fixa = () => !!(META || DIA);

  let recadoAte = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  function falar(texto: string) { $('falado').textContent = texto; }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  const pontos = () => pontuar(S.score);
  /** O que as conquistas, as estrelas e as missoes medem: todo "mede" usado neste jogo precisa estar aqui. */
  const feitos = () => ({ itens: S.pulled, certos: S.firstTry, sequencia: S.bestStreak, achados: S.finds.size, estrelas: S.result?.stars ?? 0 });
  /** O motor comecou um turno (pelas telas daqui ou pelo quadro de turnos dele). */
  function comecouTurno() {
    fase = 'jogo'; pausado = false; vale = DIA === diaDeHoje();
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    if (ALVO) recado(`${FACA} ${valor(ALVO)}!`, 2.6); falar('O turno começou.'); mostrarTelas(); (document.activeElement as HTMLElement | null)?.blur();
  }
  function iniciar() {
    if (naTela()) return;
    window.CATA.semente = DIA ? sementeDe(DIA) : undefined;
    motor.sound.unlock(); motor.sound.suspend(false);
    const n = fixa() ? 1 : turnoEscolhido; turnoEscolhido = 0;
    if (motor.startShift(n || undefined)) comecouTurno();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }

  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos() {
    const n = pontos(), novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    const premio = registrar(ID, n, vale && n ? DIA : null, feitos()); missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && S.pulled) guardarPontos(); };

  function terminar() {
    fase = 'fim'; pausado = false; guardarTempo(); const { n, novo, premio } = guardarPontos(), estrelas = S.result?.stars ?? 0; ganhas = [];
    $('recado').className = '';
    $('titulo').textContent = valor(n); $('titulo').className = 'fim';
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${META}.` : `Faltou pouco: são mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
      : `${S.endless ? 'Fim da linha.' : estrelas ? `Turno cumprido: ${'★'.repeat(estrelas)}${'☆'.repeat(3 - estrelas)}.` : 'Acerte 70% de primeira para ganhar uma estrela.'} ${S.firstTry} certos de primeira, maior sequência de ${S.bestStreak}.`;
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
    const menu = fase !== 'jogo', fim = menu && naTela();
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('op-turnos').hidden = !menu || fixa(); $('op-album').hidden = !menu;
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.';
      const n = pontos(); mostrarEstado(String(n), REGRAS[ID].unidade[n === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  /** A pausa do motor e a do botao dele; a tela e a comum. */
  function pausar(x: boolean) {
    if (fase !== 'jogo' || (!x && esgotou)) return;
    if (x !== S.paused) $(x ? 'pausar' : 'resumeBtn').click();
    pausado = S.paused; guardarTempo(); mostrarTelas();
  }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); turnoEscolhido = S.shiftN; pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; if (S.paused) $('resumeBtn').click(); pausado = false; motor.endShift(); terminar(); });
  setasNasTelas();
  ligarSom({ get mudo() { return window.CATA.mudo; }, ajustar(mudo) { window.CATA.mudo = mudo; motor.sound.ajustar(mudo, volumeGeral()); if (jogando()) motor.sound.unlock(); } });
  // O quadro de turnos e o album sao do original: os botoes dele fazem o trabalho.
  $('op-turnos').addEventListener('click', () => $('coverBoardBtn').click());
  $('op-album').addEventListener('click', () => $('coverBookBtn').click());
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) motor.sound.unlock(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden && jogando()) pausar(true); });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; }, true);

  // --- controle: nas telas anda entre os botoes; na esteira escolhe a cacamba
  let telaAberta: HTMLElement | null = null, desde = 0, cacamba = -1; const queda = vigiarQueda();
  function marcar(i: number) {
    if (cacamba >= 0) motor.CH[cacamba]!.rim.color.copy(motor.CH[cacamba]!.baseColor);
    cacamba = i; if (i >= 0) motor.CH[i]!.rim.color.set(0xffffff);
  }
  const estadoDoMotor = () => (window as unknown as { __state(): { pick: number | null } }).__state();
  const mandar = (id: number, i: number) => (window as unknown as { __sort(id: number, cacamba: number): boolean }).__sort(id, i + 1);
  function menus(dt: number) {
    const q = queda(pausado); if (q.caiu && jogando()) pausar(true); $('sem-controle').hidden = !(q.avisa && pausado);
    const b = cmd.botoes(dt), noOriginal = S.dialog ? $(S.dialog) : S.bookOpen ? $('book') : null;
    const el = tutorial.aberto ? $('tutorial') : noOriginal ?? (!$('pausa').hidden ? $('pausa') : !$('tela').hidden ? $('tela') : null);
    if (el !== telaAberta) { telaAberta = el; desde = 0; } desde += dt;
    if (!el) {
      if (b.pausa) { pausar(true); return; }
      if (b.lado) { marcar(cacamba < 0 ? 2 : (cacamba + b.lado + 5) % 5); }
      if (b.confirma && cacamba >= 0) { const id = estadoDoMotor().pick; if (id !== null) mandar(id, cacamba); }
      return;
    }
    if (passoNoVolume(b.lado)) return;
    const passo = b.passo || (noOriginal ? b.lado : 0);
    if (!passo && !b.confirma && !b.fecha && !b.pausa) return;
    document.body.dataset.controle = ''; if (desde < .5) return;
    if (el.id === 'tutorial' && b.fecha) { tutorial.fechar(); return; }
    if (noOriginal && b.fecha) { $(S.bookOpen ? 'closeBook' : S.dialog === 'shifts' ? 'closeBoard' : 'cancelReset').click(); return; }
    if (el.id === 'pausa' && (b.pausa || b.fecha)) { pausar(false); return; }
    const l = [...el.querySelectorAll<HTMLButtonElement>('button, a[href], .volume')].filter(e => e.offsetParent && !e.disabled && (e as unknown as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLButtonElement);
    if (passo) l[(Math.max(0, i) + passo + l.length) % l.length]!.focus(); else if (b.confirma) (l[i] ?? l[0]!).click();
  }

  /** A pausa pode vir do botao ou das teclas do original: a tela comum acompanha na hora. */
  function sincronizar() { if (fase === 'jogo' && S.running && S.paused !== pausado) { pausado = S.paused; guardarTempo(); mostrarTelas(); } }
  for (const id of ['pausar', 'resumeBtn']) for (const ev of ['click', 'touchend']) $(id).addEventListener(ev, sincronizar);
  addEventListener('keydown', sincronizar);

  // --- cada quadro: o motor anda sozinho; aqui so se confere o que mudou nele
  /** real: o tempo de verdade desde o ultimo quadro, que e o que vale para o limite do dia. */
  function acompanhar(dt: number, real = dt) {
    menus(dt); t += dt;
    if (S.running && fase !== 'jogo') comecouTurno();
    else if (!S.running && fase === 'jogo') terminar();
    sincronizar();
    if (jogando() && !tutorial.aberto) {
      contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo());
      const n = pontos(), m = missoes.ver(n, feitos); if (m) { recado(m, 2.4); falar(m); }
    }
    if (recadoAte && t > recadoAte) { $('recado').className = ''; recadoAte = 0; }
  }
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => { const real = agora - (ultimo || agora), dt = Math.min(.05, real / 1000); ultimo = agora; acompanhar(dt, real / 1000); };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; if (S.running) $('pausar').click(); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} no primeiro turno e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  // Os programas de imagem ficam prontos ainda na tela de carregamento, antes de dar para começar.
  if (manual) motor.render(); else {
    await Promise.race([motor.preparo, new Promise(ok => setTimeout(ok, 15000))]);
    await adiantar(motor.renderer, () => { motor.estoque(); motor.render(); });
  }
  $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  if (!manual) andando = requestAnimationFrame(girar);
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar: (dt: number) => { if (!pausado) motor.step(dt); acompanhar(dt); }, desenhar: () => motor.render(), motor,
    estado: () => ({ fase, pausado, turno: S.shiftN, pontos: pontos(), itens: S.pulled, certos: S.firstTry, sequencia: S.bestStreak, toque: cmd.toque }),
  } });
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
