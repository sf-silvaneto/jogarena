// Sapo Estagiário. Este arquivo liga a montanha e a língua às peças comuns da Jogarena: telas, tutorial, pausa, som,
// ranking, desafio do dia, limite de tempo, controle e aviso de erro. A física, a montanha e o sapo são os do original, em morro/.
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { cargoDe, pontuar, sorteDe, tempoDe } from './partida.ts';
import { criarCena, DEGRAUS } from './morro/cena.js';
import { criarEscalada, REACH } from './morro/escalada.js';
import { criarSom } from './morro/som.js';
import { ZONES } from './morro/montanha.js';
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
const ID = 'sapo-estagiario';
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
type Modo = 'semvolta' | 'descanso';
const MODOS: [Modo, string][] = [['semvolta', 'Sem volta'], ['descanso', 'Com descanso']];

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  const calmo = menosMovimento(), som = criarSom(); som.ajustar(comecaMudo(), volumeGeral());
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, t = 0;
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0), alturaRecorde = Math.max(0, Math.floor(Number(ler(`${ID}.altura`))) || 0);
  let modo: Modo = ler(`${ID}.modo`) === 'descanso' ? 'descanso' : 'semvolta', modoDaPartida: Modo = 'semvolta';
  const jogando = () => fase === 'jogo' && !pausado, cmd = criarComandos(), vibrar = criarVibracao(() => cmd.toque);
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');
  /** Desafio do dia e convite valem sempre a escalada sem volta, como no original. */
  const fixa = () => !!(META || DIA);

  // --- recados e falas
  let recadoAte = 0, falaAte = 0, chegadaEm = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  function falar(texto: string) { $('falado').textContent = texto; }
  function dizer(texto: string, seg = 2.6) { const f = $('fala'); f.textContent = texto; f.className = 'vivo'; falaAte = t + seg; falar(texto); }

  // --- a montanha
  let foto: HTMLCanvasElement | null = null, querFoto = false;
  const escalada = criarEscalada({
    som, dizer,
    poeira: (x: number, y: number, n: number) => cena.poeira(x, y, n),
    tremer: (f: number) => { cena.tremer(f); if (fase === 'jogo') vibrar(f, 40); },
    foto: () => { querFoto = true; },
    chegou: () => { if (fase === 'jogo') chegadaEm = 3.6; },
  });
  const cena = await criarCena($<HTMLCanvasElement>('cena'), escalada, calmo);

  const nitidez = criarNitidez({ ultimo: DEGRAUS.length - 1, aplicar: () => medir(), ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) });
  function medir() { cena.medir(nitidez.nivel); }
  addEventListener('resize', () => { medir(); if (pausado) desenhar(); }); medir();

  // --- a escolha da abertura
  function escolhas() {
    const travado = fixa();
    $('op-modo').textContent = MODOS.find(m => m[0] === (travado ? 'semvolta' : modo))![1];
    $<HTMLButtonElement>('op-modo').disabled = travado;
    $('dica').textContent = !travado && modo === 'descanso' ? 'Queda grande volta ao último trecho. Não vale para o ranking.'
      : cmd.temControle ? 'Aponte com o analógico e segure A para lamber.' : cmd.toque ? 'Segure em uma pedra, arraste para puxar e solte para voar.' : 'Segure o mouse em uma pedra, arraste para puxar e solte para voar.';
  }
  $('op-modo').addEventListener('click', () => { modo = modo === 'semvolta' ? 'descanso' : 'semvolta'; gravar(`${ID}.modo`, modo); escolhas(); som.destravar(); });

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  const pontos = () => pontuar(escalada.stats.max, escalada.topo, escalada.stats.t);
  /** O que as conquistas, as estrelas e as missoes medem: todo "mede" usado neste jogo precisa estar aqui. */
  const feitos = () => ({ metros: Math.round(escalada.stats.max), lambidas: escalada.stats.licks, pombos: escalada.stats.birds, trechos: escalada.zona, topo: escalada.topo ? 1 : 0, firme: escalada.stats.falls ? 0 : Math.round(escalada.stats.max) });
  function painel() {
    const n = pontos(); { const m = missoes.ver(n, feitos); if (m) { recado(m, 2.4); falar(m); } }
    $('pontos').textContent = String(n); $('rotulo').textContent = ALVO ? `de ${ALVO}` : 'pontos';
    $('altura').textContent = `${Math.round(escalada.altura)} m`; $('melhor').textContent = `Melhor ${Math.max(alturaRecorde, Math.round(escalada.stats.max))} m`;
  }
  function iniciar() {
    if (naTela()) return;
    modoDaPartida = fixa() ? 'semvolta' : modo; vale = DIA === diaDeHoje(); chegadaEm = 0; foto = null; querFoto = false;
    escalada.reiniciar({ semente: DIA ? sorteDe(DIA) : undefined, comDescanso: modoDaPartida === 'descanso' }); cena.recomecar(); fonte = 'ponteiro'; mira.x = mira.y = 0; acumulado = 0;
    fase = 'jogo'; pausado = false; mostrarTelas(); som.destravar(); som.pausar(false);
    comecou(ID); missoes.comecar(); contarJogada(ID); if (modoDaPartida === 'semvolta') ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    painel(); if (ALVO) recado(`${FACA} ${valor(ALVO)}!`, 2.6); dizer('Segure em uma pedra para lamber. Arraste para puxar o Zé. Solte para voar.', 6); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }

  // --- a lingua: mouse e dedo na tela, teclado e controle
  const tela = $('cena'), teclas = new Set<string>();
  /** De onde vem a mira: o dedo ou o mouse (um lugar na tela), ou um rumo a partir do sapo (teclado e controle). */
  let fonte: 'ponteiro' | 'rumo' = 'ponteiro', ponteiro = { x: .2, y: .5 }, mira = { x: 0, y: 0 }, segurava = false;
  const mirando = () => jogando() && !tutorial.aberto;
  const levar = (e: PointerEvent) => { fonte = 'ponteiro'; ponteiro = { x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }; cena.noMundo(ponteiro.x, ponteiro.y, escalada.cur); };
  tela.addEventListener('pointerdown', e => { if (!mirando() || !e.isPrimary || e.button !== 0) return; e.preventDefault(); try { tela.setPointerCapture(e.pointerId); } catch { /* sem captura */ } levar(e); som.destravar(); escalada.apertar(); });
  tela.addEventListener('pointermove', e => { if (mirando() && e.isPrimary) levar(e); });
  tela.addEventListener('pointerup', e => { if (e.isPrimary) { if (mirando()) levar(e); escalada.soltar(); } });
  tela.addEventListener('pointercancel', () => escalada.soltar());
  function rumo() { if (fonte === 'rumo') return; fonte = 'rumo'; mira = { x: escalada.cur.x - escalada.p.x, y: escalada.cur.y - escalada.p.y }; }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !mirando()) return;
    if (e.code.startsWith('Arrow') || ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) { e.preventDefault(); rumo(); teclas.add(e.code); }
    else if (e.code === 'Space') { if (e.target instanceof HTMLButtonElement) return; e.preventDefault(); if (!e.repeat) { som.destravar(); rumo(); escalada.apertar(); } }
  });
  addEventListener('keyup', e => { teclas.delete(e.code); if (e.code === 'Space') escalada.soltar(); });
  addEventListener('blur', () => { teclas.clear(); escalada.soltar(); });
  function apontar(dt: number) {
    const a = cmd.alavanca;
    if (a) {
      if (a.x || a.y) { fonte = 'rumo'; const l = Math.max(1, Math.hypot(a.x, a.y)); mira = { x: a.x / l * REACH, y: a.y / l * REACH }; }
      if (a.segura !== segurava && desde > .35) { segurava = a.segura; if (a.segura) { som.destravar(); rumo(); escalada.apertar(); } else escalada.soltar(); }
    }
    const eixo = (mais: string[], menos: string[]) => Number(mais.some(c => teclas.has(c))) - Number(menos.some(c => teclas.has(c)));
    const x = eixo(['ArrowRight', 'KeyD'], ['ArrowLeft', 'KeyA']), y = eixo(['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS']);
    if (x || y) { mira.x += x * dt * 9; mira.y += y * dt * 9; const l = Math.hypot(mira.x, mira.y); if (l > REACH) { mira.x *= REACH / l; mira.y *= REACH / l; } }
    if (fonte === 'rumo') { escalada.cur.x = escalada.p.x + mira.x; escalada.cur.y = escalada.p.y + mira.y; } else cena.noMundo(ponteiro.x, ponteiro.y, escalada.cur);
  }

  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos() {
    const n = modoDaPartida === 'semvolta' ? pontos() : 0, novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    const altura = Math.round(escalada.stats.max); if (modoDaPartida === 'semvolta' && altura > alturaRecorde) { alturaRecorde = altura; gravar(`${ID}.altura`, String(altura)); }
    // Na escalada com descanso nada vale para as cartas nem para o desafio.
    const premio = registrar(ID, n, vale && n ? DIA : null, modoDaPartida === 'semvolta' ? feitos() : {}); if (modoDaPartida === 'semvolta') missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && escalada.stats.licks) guardarPontos(); };

  // --- o cartao do resultado, como no original
  function cartao(venceu: boolean) {
    const s = escalada.stats, o = document.createElement('canvas'); o.width = 1200; o.height = 675; const c = o.getContext('2d')!, I = 'Impact,"Arial Black",sans-serif', N = 'Georgia,serif';
    c.fillStyle = '#2c342b'; c.fillRect(0, 0, 1200, 675); c.save(); c.translate(300, 325); c.rotate(-.04); c.fillStyle = '#f5f2ea'; c.fillRect(-250, -265, 500, 570); c.drawImage(foto!, -230, -245, 460, 460); c.fillStyle = '#222'; c.textAlign = 'center'; c.font = 'italic 27px ' + N; c.fillText(venceu ? 'funcionário do mês' : s.worst > 7 ? 'Zé, instantes antes da reunião' : 'Zé, segunda-feira', 0, 265); c.restore();
    const linha = (texto: string, y: number, z: number, f: string, cor = '#f5f2ea') => { c.font = z + 'px ' + f; c.fillStyle = cor; c.fillText(texto, 595, y, 560); };
    linha(venceu ? 'O ZÉ ALCANÇOU A IAG' : 'O ZÉ SUBIU NA LÍNGUA', 112, 44, I); linha(Math.round(s.max) + ' m', 270, 168, I, '#ffc93c'); linha(cargoDe(s.max).toUpperCase(), 340, 44, I);
    linha(`${s.licks} ${s.licks === 1 ? 'lambida' : 'lambidas'} em ${tempoDe(s.t)}`, 412, 30, N); linha(`Caiu ${s.falls} ${s.falls === 1 ? 'vez' : 'vezes'}. Maior queda: ${Math.round(s.worst)} m`, 456, 30, N); linha(`Pombos lambidos: ${s.birds}`, 500, 30, N); linha('SAPO ESTAGIÁRIO', 588, 34, I); linha('jogarena.pages.dev', 626, 24, N);
    return o.toDataURL('image/png');
  }
  $('salvar').addEventListener('click', () => { const a = document.createElement('a'); a.href = $<HTMLImageElement>('cartao').src; a.download = 'sapo-estagiario.png'; a.click(); });

  /** encerrou: a pessoa parou antes do topo. */
  function terminar(encerrou = false) {
    fase = 'fim'; guardarTempo(); const venceu = escalada.topo, s = escalada.stats, { n, novo, premio } = guardarPontos(); ganhas = []; chegadaEm = 0; teclas.clear(); escalada.soltar();
    if (!foto || venceu) foto = cena.foto();
    $('recado').className = $('fala').className = '';
    $('titulo').textContent = n ? valor(n) : `${Math.round(s.max)} m`; $('titulo').className = 'fim';
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${META}.` : `Faltou pouco: são mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
      : `${venceu ? 'Você chegou ao topo!' : encerrou ? `Você parou nos ${Math.round(s.max)} m.` : ''} Cargo: ${cargoDe(s.max)}.`;
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde || modoDaPartida !== 'semvolta';
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Jogar de novo';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null);
    $<HTMLImageElement>('cartao').src = cartao(venceu);
    if (modoDaPartida === 'semvolta') ranking.oferecer(n); mostrarTelas();
  }
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se nao pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() {
    const menu = fase !== 'jogo', fim = menu && naTela();
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('op-modo').hidden = !menu; $('cartao').hidden = $('salvar').hidden = fase !== 'fim'; esconderSeta(!menu && !pausado);
    escolhas();
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.';
      const n = pontos(); mostrarEstado(String(n), REGRAS[ID].unidade[n === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; teclas.clear(); escalada.soltar(); guardarTempo(); som.pausar(x); mostrarTelas(); }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; som.pausar(false); terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return som.mudo; }, ajustar(mudo) { som.ajustar(mudo, volumeGeral()); if (jogando()) som.destravar(); } });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape')) { if (fase === 'jogo') { e.preventDefault(); pausar(!pausado); } } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.destravar(); }, { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && jogando()) { pausar(true); desenhar(); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (jogando()) pausar(true); else som.pausar(true); } else if (pausado) desenhar(); else som.pausar(false); });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; }, true);

  // --- controle nas telas: meio segundo de espera para ninguem pular o resultado sem querer
  let telaAberta: HTMLElement | null = null, desde = 0; const queda = vigiarQueda();
  function menus(dt: number) {
    const q = queda(pausado); if (q.caiu && jogando()) pausar(true); $('sem-controle').hidden = !(q.avisa && pausado);
    const b = cmd.botoes(dt), el = tutorial.aberto ? $('tutorial') : !$('pausa').hidden ? $('pausa') : !$('tela').hidden ? $('tela') : null;
    if (el !== telaAberta) { telaAberta = el; desde = 0; } desde += dt;
    if (!el) { if (b.pausa) pausar(true); return; }
    if (passoNoVolume(b.lado)) return;
    if (!b.passo && !b.confirma && !b.fecha && !b.pausa) return;
    document.body.dataset.controle = ''; if (desde < .5) return;
    if (el.id === 'tutorial' && b.fecha) { tutorial.fechar(); return; }
    if (el.id === 'pausa' && (b.pausa || b.fecha)) { pausar(false); return; }
    const l = [...el.querySelectorAll<HTMLButtonElement>('button, a[href], .volume')].filter(e => e.offsetParent && !e.disabled && (e as unknown as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLButtonElement);
    if (b.passo) l[(Math.max(0, i) + b.passo + l.length) % l.length]!.focus(); else if (b.confirma) (l[i] ?? l[0]!).click();
  }

  // --- cada quadro
  let acumulado = 0, hudEm = 0;
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); apontar(dt); }
    if (fase !== 'fim') {
      const tempo = escalada.stats.t; acumulado += dt; while (acumulado >= 1 / 120) { escalada.passo(1 / 120); acumulado -= 1 / 120; }
      // Na abertura o sapo só assenta no chão: o relógio não anda.
      if (fase === 'abertura') escalada.stats.t = tempo;
    }
    cena.atualizar(dt, fase === 'jogo');
    som.vento(escalada.p.y, Math.hypot(escalada.p.vx, escalada.p.vy));
    if (querFoto && !semCena) { querFoto = false; foto = cena.foto(); }
    if (chegadaEm > 0 && (chegadaEm -= dt) <= 0 && fase === 'jogo') terminar();
    if (recadoAte && t > recadoAte) { $('recado').className = ''; recadoAte = 0; }
    if (falaAte && t > falaAte) { $('fala').className = ''; falaAte = 0; }
    if (fase === 'jogo' && (hudEm -= dt) <= 0) { hudEm = .1; painel(); }
  }
  /** Sem placa de video, os testes de regras pulam o desenho. */
  const semCena = TESTE && HASH.has('sem-cena');
  function desenhar() { if (!semCena) cena.desenhar(); }
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.05, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado || tutorial.aberto) return;
    if (fase !== 'fim') desenhar(); nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.pausar(true); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  avancar(1 / 60);
  if (!semCena) await cena.preparar();
  desenhar(); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar: (dt: number) => { avancar(dt); if (!pausado) desenhar(); }, desenhar, escalada, cena, zonas: ZONES,
    /** Poe o sapo em um lugar da montanha. */
    ir(x: number, y: number) { escalada.ir(x, y); },
    estado: () => ({ fase, pausado, modo: modoDaPartida, pontos: pontos(), altura: escalada.altura, max: escalada.stats.max, lambidas: escalada.stats.licks, quedas: escalada.stats.falls, pombos: escalada.stats.birds, segundos: escalada.stats.t, topo: escalada.topo, lingua: escalada.lingua?.s ?? '', x: escalada.p.x, y: escalada.p.y, mira: [escalada.cur.x, escalada.cur.y], toque: cmd.toque, nitidez: nitidez.nivel }),
  } });
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
