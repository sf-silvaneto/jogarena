// Xadrez de Caderno. Este arquivo liga o tabuleiro às peças comuns da Jogarena: telas, tutorial, pausa, som, ranking, desafio do dia,
// limite de tempo, controle e aviso de erro. As regras estão em partida.ts e regras/; o desenho, em tabuleiro.ts.
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { DURACAO, Partida, VIDAS, type Lance, type Modo, type Rival } from './partida.ts';
import type { Move, Square } from './regras/board.ts';
import { criarSom } from './som.ts';
import { criarTabuleiro } from './tabuleiro.ts';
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
import { criarVibracao } from '../../comum/vibrar.ts';
import { criarTutorial } from '../../comum/tutorial.ts';
import type { Pedido } from './maquina.worker.ts';

/** O mesmo da pasta, do endereço e do que fica guardado. O tipo só conhece os jogos prontos; por isso a volta por string. */
const ID = 'xadrez-de-caderno';
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereço, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto é preciso fazer: passar o amigo ou chegar à meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
const relogio = (s: number) => { const t = Math.ceil(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const MODOS: Modo[] = ['problemas', 'chess', 'xiangqi'], RIVAIS: Rival[] = ['novice', 'normal', 'expert', 'master', 'amigo'];
const NOMES: Record<Rival, string> = { novice: 'Iniciante', normal: 'Aprendiz', expert: 'Craque', master: 'Mestre', amigo: 'Amigo' };
const PECAS: Record<string, string> = { K: 'rei', Q: 'dama', R: 'torre', B: 'bispo', N: 'cavalo', P: 'peão', A: 'guarda', C: 'canhão' };
const PEDIDO: Record<number, string> = { 1: 'Xeque-mate em 1 jogada', 2: 'Ganhe uma peça', 3: 'Xeque-mate em 2 jogadas' };

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  const tela = $<HTMLCanvasElement>('cena'), tab = criarTabuleiro(tela), som = criarSom(comecaMudo(), volumeGeral()), manual = TESTE && HASH.has('manual');
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, t = 0;
  let modo: Modo = MODOS.find(m => m === ler(`${ID}.modo`)) ?? 'problemas', rival: Rival = RIVAIS.find(r => r === ler(`${ID}.rival`)) ?? 'novice';
  let partida = new Partida('chess', 1, 'amigo'), recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  let escolhida: Square | null = null, alvos: Square[] = [], ultima: [Square, Square] | null = null, dica: [Square, Square] | null = null, cursor: Square | null = null, promocao: Move | null = null;
  const jogando = () => fase === 'jogo' && !pausado, cmd = criarComandos(), vibrar = criarVibracao(() => cmd.toque);
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');
  /** Desafio do dia e convite valem sempre os problemas, iguais para todos. */
  const fixa = () => !!(META || DIA);

  // --- o que espera para acontecer (a resposta do outro lado, o próximo problema), no relógio do jogo
  let fila: { em: number; fazer: () => void }[] = [];
  const depois = (seg: number, fazer: () => void) => { fila.push({ em: t + seg, fazer }); };

  // --- o computador pensa em outro fio, para a tela não travar
  let pedido = 0, resposta: ((m: Move | null) => void) | null = null, pensador: Worker | null = null;
  let pensarAqui: ((p: Omit<Pedido, 'id'>) => Move | null) | null = null;
  if (manual) pensarAqui = (await import('./maquina.worker.ts')).pensar;
  else try {
    pensador = new Worker(new URL('./maquina.worker.ts', import.meta.url), { type: 'module' });
    pensador.onmessage = (e: MessageEvent<{ id: number; jogada: Move | null }>) => { if (e.data.id === pedido) resposta?.(e.data.jogada); };
    pensador.onerror = () => { pensador = null; void import('./maquina.worker.ts').then(m => { pensarAqui = m.pensar; }); };
  } catch { pensarAqui = (await import('./maquina.worker.ts')).pensar; }
  function pensar(nivel: Pedido['nivel'], aoResponder: (m: Move | null) => void, tempo?: number) {
    const p = { variante: partida.jogo.variant, jogadas: partida.jogo.moves.map(m => ({ from: m.from, to: m.to, ...(m.promotion ? { promotion: m.promotion } : {}) })), nivel, semente: partida.semente + partida.jogo.moves.length, ...(tempo ? { tempo } : {}) };
    pedido++; if (pensador) { resposta = aoResponder; pensador.postMessage({ id: pedido, ...p }); } else aoResponder(pensarAqui?.(manual ? { ...p, tempo: 60 } : p) ?? null);
  }

  // --- tamanho
  function medir() {
    const l = Math.max(1, document.documentElement.clientWidth), a = Math.max(1, document.documentElement.clientHeight), baixo = a <= 480, problema = partida.modo === 'problemas';
    tab.medir(l, a, Math.min(devicePixelRatio || 1, 2), baixo ? 62 : 108, baixo ? 4 : problema ? 14 : 76);
  }
  addEventListener('resize', () => { medir(); desenhar(true); });

  // --- recados
  let recadoAte = 0;
  function recado(texto: string, seg = 1.6) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  const falar = (texto: string) => { $('falado').textContent = texto; };

  // --- tabuleiro e placar
  function xeque(): Square | null {
    if (!partida.jogo.inCheck) return null;
    for (const [y, linha] of partida.jogo.board.entries()) for (const [x, p] of linha.entries()) if (p?.type === 'K' && p.side === partida.jogo.turn) return [x, y];
    return null;
  }
  const marcar = () => tab.marcar({ escolhida, alvos, ultima, dica, cursor, xeque: xeque() });
  function soltar() { escolhida = null; alvos = []; promocao = null; $('promo').hidden = true; marcar(); }
  const nomeDoLado = () => partida.jogo.turn === 'r' ? (partida.jogo.variant === 'chess' ? 'brancas' : 'vermelhas') : 'pretas';
  function painel() {
    const problemas = partida.modo === 'problemas';
    $('pontos').textContent = String(partida.pontos); $('marcador').hidden = !problemas; $('acoes').hidden = problemas;
    if (problemas) {
      $('resta').textContent = relogio(partida.resta); $('resta').classList.toggle('pouco', partida.resta < 15);
      const v = VIDAS - partida.erros, vidas = $('vidas'); if (vidas.dataset.n !== String(v)) { vidas.dataset.n = String(v); vidas.textContent = '♥'.repeat(Math.max(0, v)) + '♡'.repeat(Math.min(VIDAS, partida.erros)); vidas.setAttribute('aria-label', `${v} de ${VIDAS} chances`); }
      $('enunciado').textContent = `${PEDIDO[partida.problema!.level]}: ${partida.lado === 'r' ? 'brancas' : 'pretas'} jogam`;
    } else {
      const amigo = partida.rival === 'amigo';
      $('enunciado').textContent = partida.jogo.over ? 'Fim de jogo' : amigo ? `Vez das ${nomeDoLado()}${partida.jogo.inCheck ? ': xeque!' : ''}` : partida.daPessoa ? (partida.jogo.inCheck ? 'Xeque! Proteja o rei' : 'Sua vez') : `${NOMES[partida.rival]} pensando…`;
      $<HTMLButtonElement>('desfazer').disabled = !partida.daPessoa || partida.jogo.moves.length < (amigo ? 1 : 2);
      $<HTMLButtonElement>('dica').disabled = !partida.daPessoa;
    }
    const m = missoes.ver(partida.pontos, feitos); if (m) { recado(m, 2.4); falar(m); }
  }

  // --- jogadas
  function mostrar(l: Lance, devagar = false) {
    if (l.tipo !== 'jogou') return;
    const j = l.jogada; ultima = [j.from!, j.to]; dica = null; escolhida = null; alvos = [];
    tab.mover(j.from!, j.to, partida.jogo.board, devagar);
    som.toque(j.captured ? 220 : 330, .1); if (j.captured) { som.toque(150, .14, .04); vibrar(.4, 30); } if (j.check) som.toque(880, .25, .08);
    marcar(); painel();
    falar(`${PECAS[partida.jogo.board[j.to[1]]![j.to[0]]!.type]} para ${String.fromCharCode(97 + j.to[0])}${j.to[1] + 1}${j.captured ? ', captura' : ''}${j.check ? ', xeque' : ''}`);
  }
  function tentar(m: Move) {
    const antes = partida.pontos, comoEstava = partida.jogo.board, l = partida.jogar(m);
    if (l.tipo !== 'jogou') { soltar(); return; }
    mostrar(l);
    if (l.fim === 'resolvido') {
      som.toque(660, .18, .05); som.toque(990, .3, .16); vibrar(.6, 60); recado(`Isso! +${partida.pontos - antes}`, 1.1);
      if (ALVO && antes < ALVO && partida.pontos >= ALVO) depois(.6, () => recado('Desafio vencido! Continue!', 2));
      depois(1.2, proximo);
    } else if (l.fim === 'errou') {
      som.toque(196, .35); som.toque(156, .45, .12); vibrar(.8, 90); recado('Não era essa', 1.4);
      const certa = partida.solucao[partida.passo]!; dica = [certa.from!, certa.to];
      depois(.55, () => { tab.posicionar(partida.jogo.variant, comoEstava, partida.lado === 'b'); ultima = null; marcar(); });
      depois(2.1, () => { if (partida.acabou) terminar(); else proximo(); });
    } else if (l.fim === 'partida') depois(1.4, () => terminar());
    else if (partida.modo === 'problemas') depois(.45, () => mostrar(partida.responder(), true));
    else if (partida.rival !== 'amigo') depois(.35, vezDoComputador);
  }
  function vezDoComputador() {
    if (partida.acabou || partida.daPessoa || partida.rival === 'amigo') return;
    const desde = t, dona = partida;
    pensar(partida.rival, m => depois(Math.max(0, .45 - (t - desde)), () => {
      if (dona !== partida || !m) return;
      const l = partida.responder(m); mostrar(l, true);
      if (l.tipo === 'jogou' && l.fim === 'partida') depois(1.6, () => terminar());
      else if (partida.jogo.inCheck) { recado('Xeque!'); vibrar(.5, 50); }
    }));
  }
  function proximo() {
    if (partida.acabou) return;
    partida.proximo(); ultima = dica = null; cursor = cursor && [3, 3]; escolhida = null; alvos = [];
    tab.posicionar('chess', partida.jogo.board, partida.lado === 'b'); marcar(); painel(); falar($('enunciado').textContent!);
  }
  /** Um toque (ou o cursor) numa casa: escolhe a peça, ou leva a escolhida para lá. */
  function escolher(casa: Square) {
    if (!jogando() || !partida.daPessoa || fila.length || promocao) return;
    const peca = partida.jogo.board[casa[1]]![casa[0]];
    if (escolhida && alvos.some(a => a[0] === casa[0] && a[1] === casa[1])) {
      const m: Move = { from: escolhida, to: casa };
      if (partida.jogo.needsPromotion(escolhida, casa)) { promocao = m; $('promo').hidden = false; $('promo').querySelector('button')!.focus(); return; }
      tentar(m); return;
    }
    if (peca && peca.side === partida.jogo.turn) { escolhida = casa; alvos = partida.jogo.legalTargets(casa); som.toque(520, .06); vibrar(.2, 12); falar(`${PECAS[peca.type]} escolhido`); marcar(); return; }
    soltar();
  }
  function desfazer() { if (jogando() && partida.daPessoa && !fila.length && partida.desfazer()) { ultima = dica = null; escolhida = null; alvos = []; tab.posicionar(partida.jogo.variant, partida.jogo.board, false); marcar(); painel(); som.toque(260, .1); } }
  function pedirDica() {
    if (!jogando() || !partida.daPessoa || partida.modo === 'problemas' || fila.length) return;
    const dona = partida, n = partida.jogo.moves.length;
    pensar('expert', m => { if (dona === partida && n === partida.jogo.moves.length && m) { dica = [m.from!, m.to]; marcar(); recado('A dica está em verde', 1.4); } }, 700);
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  /** O que as conquistas, as estrelas e as missões medem: todo "mede" usado neste jogo precisa estar aqui. */
  const feitos = () => ({ resolvidos: partida.resolvidos, sequencia: partida.melhorSequencia, vitorias: partida.vitorias, capturas: partida.capturas, xeques: partida.xeques, mestre: partida.vitorias && partida.rival === 'master' ? 1 : 0, chines: partida.vitorias && partida.modo === 'xiangqi' ? 1 : 0 });
  function iniciar() {
    if (naTela()) return;
    const m = fixa() ? 'problemas' : modo;
    partida = new Partida(m, DIA || crypto.getRandomValues(new Uint32Array(1))[0]!, rival); vale = DIA === diaDeHoje() && m === 'problemas';
    fase = 'jogo'; pausado = false; fila = []; pedido++; escolhida = null; alvos = []; ultima = dica = null; promocao = null; $('promo').hidden = true; cursor = cmd.temControle ? [3, 1] : null;
    medir(); tab.posicionar(partida.jogo.variant, partida.jogo.board, m === 'problemas' && partida.lado === 'b'); marcar(); mostrarTelas(); painel(); som.abrir(); som.pausar(false);
    comecou(ID); missoes.comecar(); contarJogada(ID); if (m === 'problemas') ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    if (ALVO) recado(`${FACA} ${valor(ALVO)}!`, 2); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  /** Cartas ganhas por quem recomeçou no meio: aparecem no próximo resultado. */
  let ganhas: string[] = [];
  /** Guarda recorde, desafio e cartas. O recorde e o ranking são só dos problemas. Vale também para quem recomeça ou sai no meio. */
  function guardarPontos() {
    const problemas = partida.modo === 'problemas', n = problemas ? partida.pontos : 0, novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    const premio = registrar(ID, n, vale && n ? DIA : null, feitos()); missoes.ver(partida.pontos, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && (partida.pontos || partida.vitorias)) guardarPontos(); };
  /** encerrou: a pessoa parou antes do fim. */
  function terminar(encerrou = false) {
    fase = 'fim'; pausado = false; fila = []; pedido++; guardarTempo(); const { n, novo, premio } = guardarPontos(), problemas = partida.modo === 'problemas'; ganhas = [];
    const r = partida.jogo.result;
    $('titulo').className = 'fim';
    if (problemas) {
      $('titulo').textContent = n ? valor(n) : encerrou ? 'Partida encerrada' : 'Quase!';
      $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${META}.` : `Faltou pouco: são mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
        : `${partida.resolvidos === 1 ? '1 problema resolvido' : `${partida.resolvidos} problemas resolvidos`}${partida.melhorSequencia > 1 ? `, maior sequência de ${partida.melhorSequencia}` : ''}.`;
    } else {
      $('titulo').textContent = !r ? 'Partida encerrada' : r === 'draw' ? 'Empate' : partida.rival === 'amigo' ? `Vitória das ${r === 'r' ? (partida.modo === 'chess' ? 'brancas' : 'vermelhas') : 'pretas'}` : r === 'r' ? 'Você venceu!' : `${NOMES[partida.rival]} venceu`;
      $('texto').textContent = partida.rival === 'amigo' ? `${partida.jogo.moves.length} jogadas.` : `${valor(partida.pontos)} na partida contra ${NOMES[partida.rival]}.`;
    }
    $('recorde').textContent = novo ? 'Novo recorde!' : `Recorde nos problemas: ${valor(recorde)}`; $('recorde').hidden = !recorde || !problemas;
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Jogar de novo';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null);
    if (problemas) ranking.oferecer(n);
    mostrarTelas(); som.toque(784, .5); som.toque(1047, .7, .18);
  }
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se não pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function escolhas() {
    for (const b of document.querySelectorAll<HTMLElement>('#escolha [data-modo]')) b.setAttribute('aria-pressed', String(b.dataset.modo === modo));
    for (const b of document.querySelectorAll<HTMLElement>('#escolha [data-rival]')) b.setAttribute('aria-pressed', String(b.dataset.rival === rival));
    $('rivais').hidden = modo === 'problemas';
  }
  function mostrarTelas() {
    const menu = fase !== 'jogo', fim = menu && naTela();
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('escolha').hidden = fixa(); escolhas();
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.';
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; guardarTempo(); som.pausar(x); mostrarTelas(); }

  // --- botões, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; som.pausar(false); terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return som.mudo; }, ajustar(mudo) { som.ajustar(mudo, volumeGeral()); if (jogando()) som.abrir(); } });
  for (const b of document.querySelectorAll<HTMLElement>('#escolha button')) b.addEventListener('click', () => {
    if (b.dataset.modo) { modo = b.dataset.modo as Modo; gravar(`${ID}.modo`, modo); } else { rival = b.dataset.rival as Rival; gravar(`${ID}.rival`, rival); }
    escolhas(); if (fase === 'abertura') vitrine();
  });
  tela.addEventListener('pointerdown', e => { if (e.button > 0) return; cursor = null; const c = tab.casaEm(e.clientX, e.clientY); if (c) escolher(c); else if (jogando()) soltar(); });
  $('desfazer').addEventListener('click', desfazer); $('dica').addEventListener('click', pedirDica);
  for (const b of document.querySelectorAll<HTMLElement>('#promo button')) b.addEventListener('click', () => { const m = promocao; promocao = null; $('promo').hidden = true; if (m) tentar({ ...m, promotion: b.dataset.peca as Move['promotion'] }); });
  /** O cursor do teclado e do controle anda como a pessoa vê a tela. */
  function andarCursor(dx: number, dy: number) {
    const colunas = partida.jogo.board[0]!.length, linhas = partida.jogo.board.length, s = tab.virado ? -1 : 1;
    const c = cursor ?? escolhida ?? [3, 1];
    cursor = cursor ? [Math.min(colunas - 1, Math.max(0, c[0] + dx * s)), Math.min(linhas - 1, Math.max(0, c[1] + dy * s))] : [c[0], c[1]];
    marcar(); const p = partida.jogo.board[cursor[1]]![cursor[0]]; falar(`${String.fromCharCode(97 + cursor[0])}${cursor[1] + 1}${p ? `, ${PECAS[p.type]} ${p.side === 'r' ? 'branco' : 'preto'}` : ''}`);
  }
  const SETAS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1] };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || fase !== 'jogo' || tutorial.aberto) return;
    if (!e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) { e.preventDefault(); if (promocao) soltar(); else pausar(!pausado); return; }
    if (pausado || promocao) return;
    if (SETAS[e.code]) { e.preventDefault(); andarCursor(...SETAS[e.code]!); }
    else if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (cursor) escolher(cursor); }
    else if (e.code === 'KeyZ' || e.code === 'Backspace') { e.preventDefault(); desfazer(); }
    else if (e.code === 'KeyH') pedirDica();
  });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.abrir(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (jogando()) pausar(true); else som.pausar(true); } else { if (!pausado) som.pausar(false); desenhar(true); } });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; }, true);
  document.addEventListener('contextmenu', e => e.preventDefault());

  // --- controle: nas telas, meio segundo de espera para ninguém pular o resultado sem querer
  let telaAberta: HTMLElement | null = null, desde = 0; const queda = vigiarQueda();
  function menus(dt: number) {
    const q = queda(pausado); if (q.caiu && jogando()) pausar(true); $('sem-controle').hidden = !(q.avisa && pausado);
    const b = cmd.botoes(dt), el = tutorial.aberto ? $('tutorial') : !$('pausa').hidden ? $('pausa') : !$('tela').hidden ? $('tela') : !$('promo').hidden ? $('promo') : null;
    if (el !== telaAberta) { telaAberta = el; desde = 0; } desde += dt;
    if (!el) {
      if (b.pausa) pausar(true);
      if (b.lado || b.passo) andarCursor(b.lado, -b.passo);
      if (b.confirma) { if (cursor) escolher(cursor); else andarCursor(0, 0); }
      if (b.fecha) soltar(); if (b.desfaz) desfazer(); if (b.dica) pedirDica();
      return;
    }
    if (passoNoVolume(b.lado)) return;
    const passo = b.passo || (el.id !== 'pausa' ? b.lado : 0);
    if (!passo && !b.confirma && !b.fecha && !b.pausa) return;
    document.body.dataset.controle = ''; if (el.id !== 'promo' && desde < .5) return;
    if (el.id === 'tutorial' && b.fecha) { tutorial.fechar(); return; }
    if (el.id === 'pausa' && (b.pausa || b.fecha)) { pausar(false); return; }
    if (el.id === 'promo' && b.fecha) { soltar(); return; }
    const l = [...el.querySelectorAll<HTMLElement>('button, a[href], .volume')].filter(e => e.offsetParent && (e as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLElement);
    if (passo) l[(Math.max(0, i) + passo + l.length) % l.length]!.focus(); else if (b.confirma) (l[i] ?? l[0]!).click();
  }

  // --- cada quadro
  /** real: o tempo de verdade desde o último quadro. Em aparelho lento ele passa do dt, e é ele que vale para os relógios. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += real; tab.passo(dt);
    if (fase !== 'jogo') return;
    contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo());
    if (!promocao) partida.tempo(real);
    const prontas = fila.filter(f => f.em <= t); if (prontas.length) { fila = fila.filter(f => f.em > t); for (const f of prontas) if (fase === 'jogo') f.fazer(); }
    if (fase !== 'jogo') return;
    // O relógio zerou no meio de um problema.
    if (partida.modo === 'problemas' && partida.resta === 0 && !fila.length) { terminar(); return; }
    painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  const desenhar = (forcar = false) => { tab.desenhar(forcar); };
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => { const real = Math.min(1, (agora - (ultimo || agora)) / 1000); ultimo = agora; avancar(Math.min(.067, real), real); desenhar(); };
  /** Guarda o que a pessoa já fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.pausar(true); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  /** O tabuleiro parado, atrás da abertura. */
  function vitrine() {
    partida = new Partida(modo === 'xiangqi' && !fixa() ? 'xiangqi' : 'chess', 1, 'amigo'); escolhida = null; alvos = []; ultima = dica = cursor = null;
    medir(); tab.posicionar(partida.jogo.variant, partida.jogo.board, false); marcar();
  }
  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)} nos problemas.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} nos problemas e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (recorde) { $('recorde').textContent = `Recorde nos problemas: ${valor(recorde)}`; $('recorde').hidden = false; }
  vitrine(); await tab.pronto(); desenhar(true); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  if (!manual) andando = requestAnimationFrame(girar);
  // Atalhos que mudam a partida só existem na versão de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar: (dt: number) => avancar(dt), desenhar: () => desenhar(true), escolher,
    /** Tabuleiro cheio na tela, sem o espaço do placar: para as fotos. */
    justo: () => { tab.medir(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2), 0, 0); desenhar(true); },
    naTela: (c: Square) => tab.naTela(c),
    /** A jogada certa do problema, ou a do computador mais fraco na partida. */
    certa: () => partida.modo === 'problemas' ? partida.solucao[partida.passo] ?? null : pensarAqui?.({ variante: partida.jogo.variant, jogadas: partida.jogo.moves.map(m => ({ from: m.from, to: m.to, ...(m.promotion ? { promotion: m.promotion } : {}) })), nivel: 'normal', semente: 7, tempo: 80 }) ?? null,
    estado: () => ({ fase, pausado, modo: partida.modo, rival: partida.rival, pontos: partida.pontos, resta: partida.resta, dura: DURACAO, erros: partida.erros, resolvidos: partida.resolvidos, indice: partida.indice, problema: partida.problema?.id ?? null, lances: partida.jogo.moves.length, vez: partida.jogo.turn, daPessoa: partida.daPessoa, esperando: fila.length > 0, escolhida, alvos: alvos.length, toque: cmd.toque }),
  } });
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
