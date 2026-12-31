// Pedra no Rio. Este arquivo liga a partida as pecas comuns da Jogarena: telas, tutorial, pausa, som, ranking, desafio do dia,
// limite de tempo, controle e aviso de erro. O rio, a fisica, as pedras e os sons sao os do original, em rio/;
// a partida esta em partida.ts. O porque de cada parte esta em docs/guias/padrao-dos-jogos.md.
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { ARREMESSOS, liberada, motivo, Partida, perfeito, type Arremesso, type Pedra } from './partida.ts';
import { sampleArc, simulateThrow, spinFor, stoneById, STONES } from './rio/fisica.js';
import { drawStone, getDescription, Preview } from './rio/pedras.js';
import { GameRiver } from './rio/rio.js';
import { Sound } from './rio/som.js';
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
const ID = 'pedra-no-rio';
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
const CARGA = 1.2;

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

function comecar() {
  const calmo = menosMovimento(), tela = $<HTMLCanvasElement>('cena'), rio = new GameRiver(tela, $<HTMLCanvasElement>('efeitos')), som = new Sound(!comecaMudo(), volumeGeral());
  if (calmo) rio.reduced = true;
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, t = 0;
  /** Em que ponto do arremesso: andando ate a margem, mirando, carregando, soltando, voando, comemorando ou vendo o resultado. */
  type Momento = 'andar' | 'mirar' | 'carregar' | 'soltar' | 'voar' | 'reagir' | 'depois';
  let momento: Momento = 'mirar', passou = 0, forca = 0, angulo = 20, naVerde = false, dono: number | string | null = null;
  interface Voo extends Arremesso { t: number; i: number; acabou: boolean }
  const voo = (a: Arremesso): Voo => ({ ...a, t: 0, i: 0, acabou: false });
  let corrida: Voo | null = null, demo: Voo | null = null, demoRelogio = 0;
  let partida = new Partida(1), recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  let melhor = Math.max(0, Math.floor(Number(ler(`${ID}.melhor`))) || 0);
  let pedra: Pedra = stoneById(ler(`${ID}.pedra`) ?? '') ?? STONES[0]!;
  if (!liberada(pedra, melhor)) pedra = STONES[0]!;
  const jogando = () => fase === 'jogo' && !pausado, cmd = criarComandos(), vibrar = criarVibracao(() => cmd.toque);
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  // --- tamanho e nitidez: comeca nitido, desce um degrau se pesar, sobe quando sobra folga.
  const DEGRAUS = [1.65, 1.4, 1.2, 1, .8];
  const nitidez = criarNitidez({ ultimo: DEGRAUS.length - 1, aplicar: () => medir(), ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) });
  function medir() { rio.teto = DEGRAUS[nitidez.nivel]!; rio.resize(); }
  addEventListener('resize', () => { medir(); if (pausado) desenhar(); }); medir();

  // --- recados
  let recadoAte = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  function painel() {
    { const m = missoes.ver(partida.pontos, feitos); if (m) { recado(m, 2.4); $('falado').textContent = m; } }
    $('pontos').textContent = String(partida.pontos); $('resta').textContent = `${Math.min(ARREMESSOS, partida.feitos.length + (momento === 'reagir' || momento === 'depois' ? 0 : 1))}/${ARREMESSOS}`;
  }
  function falar(texto: string) { $('falado').textContent = texto; }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function iniciar() {
    if (naTela()) return;
    partida = new Partida(DIA || crypto.getRandomValues(new Uint32Array(1))[0]!); vale = DIA === diaDeHoje();
    fase = 'jogo'; pausado = false; corrida = demo = null; rio.clearRun(); mostrarTelas(); som.unlock(); som.pausar(false);
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    preparar(!rio.reduced);
    recado(ALVO ? `${FACA} ${valor(ALVO)}!` : `São ${ARREMESSOS} arremessos`, 2.6); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }

  // --- o arremesso
  let dicaVista = false;
  function preparar(andando = false) {
    corrida = null; rio.clearRun(); rio.setStone(pedra); momento = andando ? 'andar' : 'mirar'; passou = 0; forca = 0; dono = null;
    $('contador').hidden = $('aviso').hidden = $('depois').hidden = true; $('base').hidden = false;
    $('dica-mira').hidden = dicaVista; $('dica-mira').textContent = cmd.temControle ? 'O analógico mira. Segure A e solte.' : cmd.toque ? 'Arraste na água para mirar. Segure Lançar e solte.' : 'Setas miram. Segure Espaço e solte.';
    botaoDaPedra(); mostrarForca(0); mostrarAngulo(angulo); painel();
  }
  function mostrarAngulo(v: number) { angulo = Math.min(40, Math.max(5, Math.round(v))); $('graus').textContent = `${angulo}°`; $('graus').classList.toggle('certo', angulo >= 15 && angulo <= 25); }
  const mirando = () => jogando() && (momento === 'mirar' || momento === 'carregar') && !tutorial.aberto && $('pedras').hidden;
  function mostrarForca(f: number) {
    const verde = perfeito(f), cheia = f >= 1;
    $('cheio').style.width = $('agulha').style.left = `${f * 100}%`; $('forca-n').textContent = `${Math.round(f * 100)}%`; $('forca-n').classList.toggle('certo', verde); $('lancar').classList.toggle('certo', verde);
    $('forca-dica').textContent = cheia ? 'Força demais!' : verde ? 'Solte agora!' : f > 0 ? 'Solte para lançar' : 'Segure e solte';
  }
  function carregar(quem: number | string) {
    if (momento !== 'mirar' || !mirando() || dono !== null) return;
    som.unlock(); dono = quem; momento = 'carregar'; passou = 0; forca = 0; naVerde = false; dicaVista = true; $('dica-mira').hidden = true; $('lancar').classList.add('apertado'); botaoDaPedra();
  }
  function cancelar() { if (momento === 'carregar') { momento = 'mirar'; forca = 0; mostrarForca(0); botaoDaPedra(); } dono = null; $('lancar').classList.remove('apertado'); }
  function lancar(quem: number | string) {
    if (momento !== 'carregar' || dono !== quem) return;
    corrida = voo(partida.lancar(pedra.id, forca, angulo)); dono = null; momento = 'soltar'; passou = 0; $('lancar').classList.remove('apertado'); $('base').hidden = true; botaoDaPedra();
    avisoCurto(perfeito(corrida.inputs.power) ? 'Giro perfeito!' : corrida.inputs.power > .945 ? 'Força demais' : ''); som.throw(); vibrar(.4, 25);
  }
  function avisoCurto(texto: string) { $('aviso').textContent = texto; $('aviso').hidden = !texto; }
  function contar(n: number) { $('contador').hidden = false; $('quiques').textContent = String(n); $('quiques-rotulo').textContent = n === 1 ? 'QUIQUE' : 'QUIQUES'; $('contador').classList.remove('pulo'); void $('contador').offsetWidth; $('contador').classList.add('pulo'); }
  /** Anda a pedra e devolve onde ela esta, ou null quando afunda. */
  function voar(r: Voo, dt: number, ensaio: boolean) {
    if (r.acabou) return null;
    let s = r.path[r.i]; const lento = !ensaio && !rio.reduced && r.skips >= 10 && !!s && s.hit > 0 && s.hit > r.skips - 3;
    r.t += dt * (lento ? .48 : ensaio ? .82 : 1);
    while (s && r.t >= s.end) {
      rio.splash(ensaio ? Math.min(s.x1 * .37, rio.w * .41 / rio.unit) : s.x1, s.hit, !s.hit);
      if (!s.hit) { r.acabou = true; if (!ensaio) afundou(); return null; }
      if (!ensaio) { som.skip(s.hit); vibrar(.25, s.hit >= 10 ? 17 : 8); contar(s.hit); if (ALVO && partida.pontos + s.hit === ALVO) { recado('Desafio vencido!', 2.4); som.good(); } }
      s = r.path[++r.i];
    }
    return s ? sampleArc(s, r.t) : null;
  }
  function afundou() {
    const a = corrida!; momento = 'reagir'; passou = 0; som.sink(); contar(a.skips); avisoCurto(motivo(a));
    const antes = melhor, novas = STONES.filter(p => 'unlock' in p && !liberada(p, antes) && liberada(p, a.skips));
    partida.contar(a); if (a.skips > melhor) { melhor = a.skips; gravar(`${ID}.melhor`, String(melhor)); if (antes) { rio.celebrate(); som.good(); } }
    if (novas.length) recado(`Pedra nova: ${novas.map(p => p.name).join(', ')}!`, 3.5); else if (antes && a.skips > antes) recado('Seu melhor arremesso!', 2.2);
    falar(`${a.skips} quiques neste arremesso, ${partida.pontos} no total`); painel();
  }
  function depois() {
    momento = 'depois'; const n = partida.feitos.at(-1) ?? 0;
    if (partida.acabou) { terminar(); return; }
    $('contador').hidden = $('aviso').hidden = true; $('depois-n').textContent = valor(n); $('depois-motivo').textContent = `${motivo(corrida!)}. Faltam ${ARREMESSOS - partida.feitos.length}.`;
    $('depois').hidden = false; botaoDaPedra(); $('proximo').focus({ preventScroll: true });
  }
  function botaoDaPedra() {
    $<HTMLButtonElement>('pedra').disabled = !(momento === 'mirar' || momento === 'andar' || momento === 'depois'); $('pedra-nome').textContent = pedra.name;
    drawStone($<HTMLCanvasElement>('pedra-atual'), pedra); $('trocar-pedra').textContent = `Pedra: ${pedra.name} · Trocar`;
  }

  // --- a escolha da pedra
  let previa: InstanceType<typeof Preview> | null = null, vista: Pedra = pedra, voltarPara: HTMLElement | null = null;
  const grade = STONES.map(p => {
    const b = document.createElement('button'), c = document.createElement('canvas'), n = document.createElement('span'); b.type = 'button'; c.width = 192; c.height = 100; drawStone(c, p); b.append(c, n); $('grade').append(b);
    b.addEventListener('click', () => { vista = p; som.click(); pintarPedras(); }); return { p, b, n };
  });
  function pintarPedras() {
    for (const { p, b, n } of grade) { const presa = !liberada(p, melhor); b.classList.toggle('presa', presa); b.setAttribute('aria-pressed', String(p === vista)); n.textContent = presa ? `${(p as { unlock: number }).unlock} quiques` : p.name; b.setAttribute('aria-label', presa ? `${p.name}: faça ${(p as { unlock: number }).unlock} quiques em um arremesso para liberar` : p.name); }
    $('colecao').textContent = `${STONES.filter(p => liberada(p, melhor)).length} de ${STONES.length} pedras · seu melhor arremesso: ${melhor}`;
    $('ficha-nome').textContent = vista.name; $('ficha-rara').textContent = 'unlock' in vista ? 'RARA' : ''; $('ficha-texto').textContent = getDescription(vista.id);
    $('ficha-barras').replaceChildren(...([['flat', 'Chatura'], ['weight', 'Peso'], ['size', 'Tamanho'], ['grip', 'Giro']] as const).map(([k, nome]) => { const d = document.createElement('div'); d.innerHTML = `<span>${nome}</span><i><u style="width:${vista[k]}%"></u></i><b>${vista[k]}</b>`; return d; }));
    const presa = !liberada(vista, melhor); $<HTMLButtonElement>('usar').disabled = presa; $('usar').textContent = presa ? `Libera com ${(vista as { unlock: number }).unlock} quiques` : 'Usar esta pedra';
    previa?.set(vista);
  }
  function abrirPedras(de: HTMLElement) {
    if (momento === 'carregar' || momento === 'soltar' || momento === 'voar') if (fase === 'jogo') return;
    voltarPara = de; vista = pedra; $('pedras').hidden = false; try { previa ??= new Preview($<HTMLCanvasElement>('previa')); } catch { /* sem a pedra em 3D: a escolha continua */ } pintarPedras(); $('usar').focus({ preventScroll: true });
  }
  function fecharPedras() { $('pedras').hidden = true; voltarPara?.focus({ preventScroll: true }); }
  $('usar').addEventListener('click', () => { pedra = vista; gravar(`${ID}.pedra`, pedra.id); rio.setStone(pedra); botaoDaPedra(); fecharPedras(); });
  $('pedras-fechar').addEventListener('click', fecharPedras);
  $('pedra').addEventListener('click', () => abrirPedras($('pedra')));
  $('trocar-pedra').addEventListener('click', () => abrirPedras($('trocar-pedra')));
  $('proximo').addEventListener('click', () => { if (momento === 'depois' && !pausado) preparar(); });
  for (const [id, lado] of [['mais', 1], ['menos', -1]] as const) {
    let repete = 0; const parar = () => clearInterval(repete);
    $(id).addEventListener('pointerdown', e => { if (!mirando() || e.button !== 0) return; e.preventDefault(); $(id).setPointerCapture(e.pointerId); parar(); mostrarAngulo(angulo + lado); repete = window.setInterval(() => { if (mirando()) mostrarAngulo(angulo + lado); else parar(); }, 115); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) $(id).addEventListener(ev, parar);
    $(id).addEventListener('click', e => { if (e.detail === 0 && mirando()) mostrarAngulo(angulo + lado); });
  }
  const botao = $('lancar');
  botao.addEventListener('pointerdown', e => { if (e.button !== 0) return; e.preventDefault(); carregar(e.pointerId); if (dono === e.pointerId) botao.setPointerCapture(e.pointerId); });
  botao.addEventListener('pointerup', e => { e.preventDefault(); lancar(e.pointerId); });
  for (const ev of ['pointercancel', 'lostpointercapture'] as const) botao.addEventListener(ev, e => { if (dono === e.pointerId) cancelar(); });
  // Arrastar na agua mira.
  let arrasto: { id: number; y: number; angulo: number } | null = null;
  tela.addEventListener('pointerdown', e => { if (!mirando() || arrasto || e.button !== 0 || !rio.isWaterPoint(e.clientX, e.clientY)) return; arrasto = { id: e.pointerId, y: e.clientY, angulo }; tela.setPointerCapture(e.pointerId); dicaVista = true; $('dica-mira').hidden = true; });
  tela.addEventListener('pointermove', e => { if (arrasto?.id === e.pointerId && mirando()) mostrarAngulo(arrasto.angulo + (arrasto.y - e.clientY) / 8); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) tela.addEventListener(ev, e => { if (arrasto?.id === e.pointerId) arrasto = null; });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !mirando()) return;
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { e.preventDefault(); mostrarAngulo(angulo + (e.code === 'ArrowUp' ? 1 : -1)); }
    else if (e.code === 'Space') { const f = e.target as HTMLElement; if (f instanceof HTMLButtonElement && !['lancar', 'mais', 'menos'].includes(f.id)) return; e.preventDefault(); if (!e.repeat) carregar('tecla'); }
  });
  addEventListener('keyup', e => { if (e.code === 'Space' && dono === 'tecla') { e.preventDefault(); lancar('tecla'); } });
  addEventListener('blur', cancelar);

  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** O que as conquistas, as estrelas e as missoes medem: todo "mede" usado neste jogo precisa estar aqui. */
  const feitos = () => ({ melhor: partida.melhor, perfeitos: partida.perfeitos, menor: partida.menor });
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos() {
    const n = partida.pontos, novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    // Os feitos que as conquistas medem (o "mede" de jogos/comum/album.ts) vao no ultimo argumento.
    const premio = registrar(ID, n, vale ? DIA : null, feitos()); missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && partida.pontos) guardarPontos(); };
  /** encerrou: a pessoa parou antes do fim, e isso nao pode aparecer como derrota. */
  function terminar(encerrou = false) {
    fase = 'fim'; momento = 'depois'; guardarTempo(); const { n, novo, premio } = guardarPontos(); ganhas = [];
    $('contador').hidden = $('aviso').hidden = $('depois').hidden = true; $('base').hidden = true;
    $('titulo').textContent = n ? valor(n) : encerrou ? 'Partida encerrada' : 'Quase!'; $('titulo').className = 'fim';
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${META}.` : `Faltou pouco: são mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
      : encerrou ? 'Você encerrou antes do fim. Quando quiser, tente de novo!' : `Seus arremessos: ${partida.feitos.join(', ')}.`;
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde;
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Jogar de novo';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null);
    ranking.oferecer(n); botaoDaPedra(); mostrarTelas(); som.good();
  }
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se nao pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() {
    const menu = fase !== 'jogo', fim = menu && naTela();
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('escolha').hidden = !menu; if (pausado) $('pedras').hidden = true; esconderSeta(!menu && !pausado);
    $('dica').textContent = cmd.temControle ? 'Segure A e solte para lançar.' : cmd.toque ? 'Segure Lançar e solte no verde.' : 'Segure Espaço e solte no verde.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; 
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; cancelar(); guardarTempo(); som.pausar(x); mostrarTelas(); }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; som.pausar(false); terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return !som.enabled; }, ajustar(mudo) { som.ajustar(mudo, volumeGeral()); if (jogando()) som.unlock(); } });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape')) { if (!$('pedras').hidden) { e.preventDefault(); e.stopImmediatePropagation(); fecharPedras(); } else if (fase === 'jogo') { e.preventDefault(); pausar(!pausado); } } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.unlock(); }, { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && jogando()) { pausar(true); desenhar(); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (jogando()) pausar(true); else som.pausar(true); } else if (pausado) desenhar(); else som.pausar(false); });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; }, true);

  // --- controle nas telas: meio segundo de espera para ninguem pular o resultado sem querer
  let telaAberta: HTMLElement | null = null, desde = 0; const queda = vigiarQueda();
  function menus(dt: number) {
    const q = queda(pausado); if (q.caiu && jogando()) pausar(true); $('sem-controle').hidden = !(q.avisa && pausado);
    const b = cmd.botoes(dt), el = tutorial.aberto ? $('tutorial') : !$('pedras').hidden ? $('pedras') : !$('depois').hidden && !pausado && fase === 'jogo' ? $('depois') : !$('pausa').hidden ? $('pausa') : !$('tela').hidden ? $('tela') : null;
    if (el !== telaAberta) { telaAberta = el; desde = 0; } desde += dt;
    if (!el) {
      if (b.pausa) { pausar(true); return; }
      // O A segurado carrega, soltar lanca; o analogico mira.
      if (cmd.segura) { if (desde > .35) carregar('controle'); } else lancar('controle');
      if (b.passo && mirando()) mostrarAngulo(angulo - b.passo);
      return;
    }
    if (passoNoVolume(b.lado)) return;
    if (!b.passo && !b.confirma && !b.fecha && !b.pausa) return;
    document.body.dataset.controle = ''; if (desde < .5) return;
    if (el.id === 'tutorial' && b.fecha) { tutorial.fechar(); return; }
    if (el.id === 'pedras' && b.fecha) { fecharPedras(); return; }
    if (el.id === 'pausa' && (b.pausa || b.fecha)) { pausar(false); return; }
    const l = [...el.querySelectorAll<HTMLElement>('button, a[href], .volume')].filter(e => e.offsetParent && (e as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLElement);
    if (b.lado && el.id === 'pedras') l[(Math.max(0, i) + b.lado + l.length) % l.length]!.focus(); else if (b.passo) l[(Math.max(0, i) + b.passo + l.length) % l.length]!.focus(); else if (b.confirma) (l[i] ?? l[0]!).click();
  }

  // --- cada quadro
  /** Anda o jogo e, se `pintar`, desenha o rio. */
  function mover(dt: number) {
    passou += dt;
    const v: Record<string, unknown> = { screen: fase === 'abertura' ? 'title' : 'bank', pose: 'idle', angle: angulo, power: forca };
    if (fase === 'abertura') {
      if (!rio.reduced) {
        demoRelogio += dt;
        if (demoRelogio > 1.65 && !demo) { const inputs = { stoneId: 'slate', power: .56, angleDeg: 20, spin: spinFor(.56), seed: 94 }; demo = voo({ ...simulateThrow(inputs), inputs }); }
        if (demo && !demo.acabou) { const p = voar(demo, dt, true); if (p) v.stonePos = { x: Math.min(p.x * .37, rio.w * .41 / rio.unit), y: p.y }; v.pose = demo.t < .55 ? 'throw' : 'idle'; v.poseProgress = demo.t / .55; }
        else if (!demo && demoRelogio > .96) { v.pose = 'charge'; v.power = (demoRelogio - .96) / .7; }
        if (demoRelogio > 7.5) { demo = null; demoRelogio = 0; rio.clearRun(); }
      }
    } else if (fase === 'fim') { v.returning = true; v.pose = (partida.feitos.at(-1) ?? 0) >= 10 ? 'happy' : 'idle'; }
    else if (momento === 'andar') { const u = Math.min(1, passou / 1.12); v.walk = 1 - (1 - u) ** 2; v.pose = 'walk'; if (u >= 1) { momento = 'mirar'; passou = 0; } }
    else if (momento === 'mirar') v.aim = true;
    else if (momento === 'carregar') {
      forca = Math.min(1, passou / CARGA); const verde = perfeito(forca); if (verde && !naVerde) som.green(); naVerde = verde; mostrarForca(forca);
      v.aim = true; v.pose = 'charge'; v.power = forca;
    } else if (momento === 'soltar') {
      v.pose = 'throw'; v.poseProgress = rio.reduced ? .32 : passou / .58;
      if (passou >= (rio.reduced ? .025 : .18)) { momento = 'voar'; passou = 0; v.stonePos = sampleArc(corrida!.path[0]!, 0); }
    } else if (momento === 'voar') {
      v.stonePos = voar(corrida!, dt, false); v.pose = passou < .4 ? 'throw' : 'idle'; v.poseProgress = Math.min(1, (passou + .18) / .58); v.keepCamera = true;
      if (passou > .85 && momento === 'voar') avisoCurto('');
    } else { const n = partida.feitos.at(-1) ?? 0; v.returning = true; v.pose = n >= 10 ? 'happy' : n === 0 ? 'sad' : 'idle'; if (momento === 'reagir' && passou > (rio.reduced ? 1.15 : 1.95)) depois(); }
    som.update();
    return v;
  }
  let cena: Record<string, unknown> = { screen: 'title', pose: 'idle', angle: 20, power: 0 };
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto || !$('pedras').hidden) { previa?.update(rio.reduced ? 0 : dt, t += dt); return; }
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    cena = mover(dt);
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  function desenhar(dt = 0) { rio.update(dt, t, cena); }
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado || tutorial.aberto || !$('pedras').hidden) return;
    desenhar(dt); nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.pausar(true); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (ALVO) $('rotulo').textContent = `de ${ALVO}`;
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  rio.setStone(pedra); botaoDaPedra(); avancar(1 / 60); desenhar(1 / 60); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar: (dt: number) => { avancar(dt); if (!pausado) desenhar(dt); }, desenhar, rio,
    /** Arremessa sozinho ate acabar a partida, sempre no verde e com pequenas variacoes de angulo. */
    robo(vezes = ARREMESSOS) { for (let n = 0; n < vezes && fase === 'jogo' && !pausado; n++) { if (momento === 'depois') preparar(); momento = 'mirar'; corrida = voo(partida.lancar(pedra.id, .9, 20)); momento = 'voar'; for (let i = 0; i < 900 && momento === 'voar'; i++) voar(corrida, 1 / 30, false); momento = 'reagir'; depois(); } if (fase === 'jogo') painel(); },
    estado: () => ({ fase, pausado, momento, semente: partida.semente, pontos: partida.pontos, feitos: [...partida.feitos], angulo, forca, pedra: pedra.id, melhor, toque: cmd.toque, nivel: nitidez.nivel }),
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  try { comecar(); } catch (e) { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); }
}, 30));
