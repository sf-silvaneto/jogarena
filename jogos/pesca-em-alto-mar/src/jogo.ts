// Pesca em Alto-Mar. Liga o motor do mar (mar/App.js) as pecas comuns da Jogarena: telas, tutorial, pausa, som, ranking, desafio, limite de tempo e controle.
// Sao dois modos. A pescaria do dia dura 4 minutos, no mesmo lugar e com o mesmo equipamento para todos: vale recorde, desafio e ranking. A vida de pescador fica guardada e nao tem fim.
import './jogo.css';
import { criarComandos } from './comandos.ts';
import type { Motor, Pescado } from './motor.ts';
import { DURACAO, EQUIPAMENTO, Partida, ROTEIROS, sortear } from './partida.ts';
import { GameState } from './mar/game/GameState.js';
import { colorir, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar, type Jogo } from '../../comum/album.ts';
import { esconderAvisoDoTempo, mostrarAvisoDoTempo, OUTRO_DIA } from '../../comum/aviso-de-tempo.ts';
import { REGRAS } from '../../cadastro.ts';
import { menosMovimento } from '../../comum/conforto.ts';
import { contarJogada } from '../../comum/contar.ts';
import { vigiarQueda } from '../../comum/controle-caiu.ts';
import { pararComAviso, protegerQuadro } from '../../comum/erro-no-meio.ts';
import { esconderSeta, encerrarComCerteza, linhaDaMeta, mostrarEstado, setasNasTelas } from '../../comum/menu-de-pausa.ts';
import { criarMissoes } from '../../comum/missoes.ts';
import { criarNitidez } from '../../comum/nitidez.ts';
import { criarRanking } from '../../comum/ranking.ts';
import { comecaMudo, ligarSom, passoNoVolume, volumeGeral } from '../../comum/som-geral.ts';
import { avisoDoTempo, contarTempo, fraseDoTempo, gravar, guardarTempo, jogouHoje, ler, maisTempo, podePedirMais, tempoAcabou } from '../../comum/tempo.ts';
import { criarTutorial } from '../../comum/tutorial.ts';

/** O mesmo da pasta, do endereco e do que fica guardado. O tipo so conhece os jogos prontos; por isso a volta por string. */
const ID = 'pesca-em-alto-mar' as string as Exclude<Jogo, 'defenda-o-fogo'>;
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
const SEM_CENA = TESTE && HASH.has('sem-cena');
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
const relogio = (s: number) => { const t = Math.ceil(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const kg = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' kg';
const moedas = (n: number) => `${n.toLocaleString('pt-BR')} ${n === 1 ? 'moeda' : 'moedas'}`;
/** Nome do botao, conforme quem comanda. */
const BOTOES: Record<string, [string, string]> = { LMB: ['Clique', 'RT'], RMB: ['Botão direito', 'B'], E: ['E', 'A'], R: ['R', 'Y'], 'Espaço': ['Espaço', 'R3'] };
/** Quanto da ilha passa por segundo, em horas: um dia inteiro em 24 minutos. */
const PASSA = 1 / 60;

const contar = (k: number) => { const c = $('carga'), p = c.querySelector('.c-parte'); c.style.setProperty('--ready', String(Math.max(.03, k))); if (p) p.textContent = `${Math.round(Math.min(1, k) * 100)}%`; };
function semJogo(motivo: string, ajuda = '') {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; const p = document.createElement('p'); p.textContent = ajuda; p.hidden = !ajuda; c.querySelector('div')!.replaceChildren(h, p, a);
}

async function comecar() {
  // Enquanto o jogo esta aberto, o site nao troca o salvo por baixo (site/src/mundos-na-conta.ts).
  void navigator.locks?.request('jogarena.pesca-em-alto-mar', { mode: 'shared' }, () => new Promise(() => {}));
  // A barra anda sozinha durante a preparacao da luz, que e a parte longa e nao diz quanto falta.
  let parte = .03, teto = .03; const anda = setInterval(() => contar(parte += (teto - parte) * .035), 250);
  const app = await (async () => {
    const m = (SEM_CENA ? new (await import('./semcena.ts')).AppSemCena() : new (await import('./mar/App.js')).App()) as unknown as Motor;
    await m.init((p: number, _texto: string, ate?: number) => { parte = Math.max(parte, p); teto = ate ?? Math.min(.99, p + .08); contar(parte); });
    return m;
  })().finally(() => clearInterval(anda));
  contar(1);

  const jogo = app.game, cmd = criarComandos(), entrada = app.input;
  let mudo = comecaMudo();
  const som = { get mudo() { return mudo; }, ajustar(m: boolean) { mudo = m; som.acertar(); }, acertar() {
    // O motor ja curva o volume; volumeGeral() tambem. Por isso a raiz.
    app.audio?.setMasterVolume(mudo ? 0 : Math.sqrt(volumeGeral())); const c = app.audio?.ctx; if (c) void (pausado || document.hidden ? c.suspend() : c.resume()).catch(() => {});
  } };
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, venceu = false, t = 0;
  /** Do dia: 4 minutos valendo ponto. Senao, e a vida de pescador, que fica guardada. */
  let partida = new Partida(0), doDia = !!(DIA || META), viuBaleia = ler(`${ID}.baleia`) === '1', proximoSalvo = 0;
  let modo = ler(`${ID}.modo`) === 'dia' || TESTE && HASH.has('pescaria') ? 1 : 0, recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const vida = new GameState() as unknown as Motor['game']['state']; vida.load();
  const jogando = () => fase === 'jogo' && !pausado, painelAberto = () => !!jogo.hud && (jogo.hud.invOpen || jogo.hud.standOpen);
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : 'teclado');

  // --- nitidez: em degraus, lembrada neste aparelho
  const DEGRAUS = [1, .85, .7, .6, .5];
  const nitidez = criarNitidez({ ultimo: DEGRAUS.length - 1, inicio: 1, aplicar: n => app.setRenderScale(DEGRAUS[n]!), ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) });
  app.setRenderScale(DEGRAUS[nitidez.nivel]!);

  // --- recados
  let recadoAte = 0, conselhoAte = 0, falaEm = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  function conselho(texto: string, seg = 6) { const r = $('conselho'); r.textContent = texto; r.className = 'vivo'; conselhoAte = t + seg; }
  const por = (id: string, texto: string) => { const e = $(id); if (e.textContent !== texto) e.textContent = texto; };
  app.ui = { ui: { root: $('hud'), hud: $('mar-hud'), toast: (x, ms = 2000) => recado(x, ms / 1000), dica: x => conselho(x) } };
  const [tecla, frase] = [$('acao').querySelector('kbd')!, $('acao').querySelector('span')!];
  /** O que a pessoa pode fazer agora, com o nome do botao que ela esta usando. */
  function acao() {
    const p = jogo.hud?.catchOpen ? null : app.player.prompt, k = p?.key ? BOTOES[p.key]?.[cmd.noControle ? 1 : 0] ?? p.key : '';
    $('acao').hidden = !p; if (!p) return; if (tecla.textContent !== k) tecla.textContent = k; tecla.hidden = !k; if (frase.textContent !== p.text) { frase.textContent = p.text; if (p.text === 'Fisgue agora!') $('falado').textContent = p.text; }
  }
  function painel() {
    { const m = missoes.ver(doDia ? partida.pontos : 0, feitos); if (m) { recado(m, 2.4); $('falado').textContent = m; } }
    acao(); if (!doDia) return;
    por('pontos', partida.pontos.toLocaleString('pt-BR')); por('resta', relogio(partida.resta)); $('resta').classList.toggle('pouco', partida.resta < 20);
    if (t > falaEm) { falaEm = t + 25; $('falado').textContent = `${valor(partida.pontos)}, faltam ${Math.ceil(partida.resta)} segundos`; }
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA), ranking = criarRanking(ID, $('ganhou'));
  const roteiroDe = (semente: number) => DIA ? (DIA + REGRAS[ID].passo) % 4 : semente % 4;
  function abrirPescaria(semente: number) {
    partida = new Partida(roteiroDe(semente)); const r = ROTEIROS[partida.roteiro]!, e = new GameState(null) as unknown as Motor['game']['state']; e.upgrades = { ...EQUIPAMENTO };
    // Cada mordida e cada briga tem o proprio sorteio: a terceira mordida do dia e a mesma para todos, tenha a pessoa lancado como for.
    let a = 0, b = 0; jogo.acaso = { mordida: () => sortear(semente * 7919 + 2 * ++a), briga: () => sortear(semente * 104729 + 2 * ++b + 1) };
    jogo.diaria = true; jogo.usar(e); app.settings.timeSpeed = 0; app.tempo({ mar: r.mar, hora: r.hora, nuvens: r.nuvens }); app.colocar(r); app.freeCam = false; jogo.rod.equip(true);
  }
  function abrirVida() {
    jogo.acaso = { mordida: () => Math.random, briga: () => Math.random }; jogo.diaria = false; jogo.usar(vida);
    app.settings.timeSpeed = passa ? PASSA : 0; app.tempo({ mar: 'brisa', hora: 8.5, nuvens: .4 }); app.colocar(); app.freeCam = false;
  }
  function iniciar() {
    if (naTela()) return;
    doDia = !!(DIA || META || modo); prender(); entrada.soltar(); cmd.soltar();
    if (doDia) abrirPescaria(DIA || crypto.getRandomValues(new Uint32Array(1))[0]! % 99991); else abrirVida();
    vale = doDia && DIA === diaDeHoje(); venceu = false; fase = 'jogo'; pausado = false; falaEm = t + 25; proximoSalvo = t + 30; document.body.classList.toggle('do-dia', doDia); mostrarTelas();
    if (app.audio) void app.audio.resume().then(som.acertar);
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(vale ? DIA : 0);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    if (doDia) { recado(ALVO ? `${FACA} ${valor(ALVO)}!` : ROTEIROS[partida.roteiro]!.nome, 2.6); conselho(ROTEIROS[partida.roteiro]!.jeito, 8); }
    else if (!Object.keys(vida.log).length) conselho('Siga até o píer, pegue a vara e lance a linha. O Joe compra os peixes.', 12);
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  jogo.ao = (que: string, info: unknown) => {
    if (fase !== 'jogo') return;
    if (que === 'perdeu') { partida.perder(); return; }
    if (que !== 'pegou' || !doDia) return;
    const p = info as Pescado, g = partida.pegar(p.species, p.kg), extras = [g.dobro ? 'Vale o dobro hoje' : '', g.nova ? 'Espécie nova: +15' : '', g.grande ? 'Dos grandes: +25' : ''].filter(Boolean);
    p.pontos = g.pontos; p.nova = g.nova; p.kept = true; p.nota = extras.join(', '); jogo.state.inventory = [];
    if (ALVO && !venceu && partida.pontos >= ALVO) { venceu = true; setTimeout(() => { if (jogando()) recado('Desafio vencido! Continue!', 2.4); }, 2900); }
  };
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** O que as conquistas, as estrelas e as missoes medem: todo "mede" usado neste jogo precisa estar aqui. */
  const feitos = (): Record<string, number> => {
    const l = Object.values(vida.log), dela = { especies: l.length, melhorias: Object.values(vida.upgrades).reduce((n, x) => n + x, 0), baleia: viuBaleia ? 1 : 0 }, pescados = l.reduce((n, x) => n + x.count, 0), camurupim = vida.log.tarpon?.bestKg ?? 0;
    // Os peixes da pescaria rapida contam para as missoes, mas nao entram no caderno nem na caixa.
    return doDia ? { ...dela, pescados: pescados + partida.peixes, peixes: partida.peixes, variados: partida.especies, grandes: partida.grandes, seguidos: partida.melhorSeguidos, camurupim: Math.max(camurupim, partida.camurupim) } : { ...dela, pescados, camurupim };
  };
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos() {
    if (!doDia) vida.save();
    const n = doDia ? partida.pontos : 0, novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    const premio = registrar(ID, n, vale ? DIA : null, feitos()); missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && (!doDia || partida.pontos)) guardarPontos(); };
  /** encerrou: a pessoa parou antes do fim, e isso nao pode aparecer como derrota. */
  function terminar(encerrou = false) {
    guardarTempo(); const { n, novo, premio } = guardarPontos(), p = partida; ganhas = []; fase = 'fim'; soltarMouse(); vitrine();
    $('titulo').textContent = !doDia ? 'Pescaria guardada' : n ? valor(n) : encerrou ? 'Pescaria encerrada' : 'Quase!'; $('titulo').className = 'fim';
    $('texto').textContent = !doDia ? `Você tem ${moedas(vida.money)} e ${Object.keys(vida.log).length} de 18 espécies no caderno. Tudo fica salvo neste aparelho.`
      : META ? (n > META ? `Desafio vencido! Você passou a marca de ${valor(META)}.` : `Faltou pouco: ${FACA.toLowerCase()} mais ${valor(META - n + 1)} para vencer. Tente de novo!`)
      : p.peixes ? `Você pescou ${p.peixes} ${p.peixes === 1 ? 'peixe' : 'peixes'}, de ${p.especies} ${p.especies === 1 ? 'espécie' : 'espécies'}. O maior tinha ${kg(p.maior)}.` : encerrou ? 'Você encerrou antes do fim. Quando quiser, tente de novo!' : 'O tempo acabou. Espere a boia afundar e clique na hora: aí o peixe fisga.';
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !doDia || !recorde;
    const f = fraseDoResultado(ID, premio); $('ganhou').hidden = !f; $('ganhou').firstChild!.textContent = f + ' '; $('de-novo').textContent = doDia ? 'Jogar de novo' : 'Voltar a pescar';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null);
    ranking.oferecer(n); mostrarTelas();
  }
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se nao pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = $('de-novo').hidden = fim; $('fim-tempo').hidden = !fim; $('fim-tempo').textContent = 'O limite de hoje acabou. Até amanhã!'; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() {
    const menu = fase !== 'jogo', fim = menu && naTela(); entrada.enabled = jogando(); seta();
    $('tela').hidden = fase !== 'abertura'; $('fim').hidden = fase !== 'fim'; $('hud').hidden = menu; $('pausa').hidden = !pausado;
    $('dica').textContent = cmd.temControle ? 'RT (R2) lança, fisga e recolhe. Y (△) pega a vara.' : 'O mouse olha, e o clique lança, fisga e recolhe.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou || !doDia; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + (doDia ? ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.' : ' Seus peixes e moedas ficam salvos sozinhos.');
      opcoes(); if (doDia) mostrarEstado(partida.pontos.toLocaleString('pt-BR'), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      else mostrarEstado(vida.money.toLocaleString('pt-BR'), vida.money === 1 ? 'moeda' : 'moedas', `${Object.keys(vida.log).length} de 18 espécies no caderno`);
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fase === 'fim' ? fim ? 'fim-sair' : 'de-novo' : fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
    else app.engine?.domElement.focus({ preventScroll: true });
  }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou) || pausado === x) return; pausado = x; entrada.soltar(); cmd.soltar(); guardarTempo(); if (x) { soltarMouse(); if (!doDia) vida.save(); } else prender(); som.acertar(); mostrarTelas(); }

  // --- o mouse fica preso no jogo enquanto a pessoa olha em volta. O Esc do navegador solta, e isso vira pausa.
  const tela = app.engine!.domElement; let presoAntes = false;
  function prender() { if (!cmd.noControle && !painelAberto()) try { void Promise.resolve(tela.requestPointerLock?.()).catch(() => {}); } catch { /* sem trava, arrastar tambem olha */ } }
  function soltarMouse() { presoAntes = false; if (document.pointerLockElement) document.exitPointerLock(); }
  document.addEventListener('pointerlockchange', () => { const preso = document.pointerLockElement === tela; if (presoAntes && !preso && jogando() && !painelAberto()) pausar(true); presoAntes = preso; });
  tela.addEventListener('pointerdown', () => { if (jogando() && document.pointerLockElement !== tela) prender(); });
  let havia = false;
  /** Fechou a caixa ou a banca: o mouse volta para o jogo. */
  function olharPaineis() { const p = painelAberto(); if (havia && !p && jogando()) prender(); if (p !== havia) { havia = p; seta(); } }
  function seta() { esconderSeta(jogando() && !tutorial.aberto && !painelAberto()); }

  // --- opcoes da pausa
  let passa = ler(`${ID}.passa`) !== '0', giro = ler(`${ID}.mouse-leve`) === '1';
  function opcoes() { $('dia-passa').setAttribute('aria-pressed', String(passa)); $('dia-passa').hidden = doDia; $('mouse-leve').setAttribute('aria-pressed', String(giro)); entrada.giro = giro ? .55 : 1; }
  $('dia-passa').addEventListener('click', () => { passa = !passa; gravar(`${ID}.passa`, passa ? '1' : '0'); if (!doDia) app.settings.timeSpeed = passa ? PASSA : 0; opcoes(); });
  $('mouse-leve').addEventListener('click', () => { giro = !giro; gravar(`${ID}.mouse-leve`, giro ? '1' : '0'); opcoes(); }); opcoes();

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar); $('de-novo').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  $('pausar').addEventListener('click', () => pausar(true)); $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; terminar(true); });
  setasNasTelas(); ligarSom({ get mudo() { return som.mudo; }, ajustar: som.ajustar });
  addEventListener('keydown', e => {
    if (e.repeat || tutorial.aberto || e.code !== 'Escape' && e.code !== 'KeyP') return;
    if (pausado) { e.preventDefault(); pausar(false); return; }
    if (!jogando()) return; e.preventDefault();
    // Esc fecha primeiro a caixa ou a banca. So depois abre a pausa.
    if (e.code === 'Escape' && painelAberto()) { jogo.hud!.toggleInventory(false); jogo.hud!.closeStand(); } else pausar(true);
  });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden && jogando()) pausar(true); else som.acertar(); });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; }, true);

  // --- controle nas telas: meio segundo de espera para ninguem pular o resultado sem querer
  let telaAberta: HTMLElement | null = null, desde = 0; const queda = vigiarQueda();
  function menus(dt: number) {
    const q = queda(pausado); if (q.caiu && jogando()) pausar(true); $('sem-controle').hidden = !(q.avisa && pausado);
    const b = cmd.botoes(dt), el = tutorial.aberto ? $('tutorial') : !$('pausa').hidden ? $('pausa') : !$('fim').hidden ? $('fim') : !$('tela').hidden ? $('tela') : document.querySelector<HTMLElement>('.gm-panel.is-open');
    if (el !== telaAberta) { telaAberta = el; desde = 0; } desde += dt;
    if (jogando() && !tutorial.aberto) { if (b.pausa) { pausar(true); return; } if (!el) { cmd.jogar(entrada, dt); return; } if (b.fecha) { jogo.hud!.toggleInventory(false); jogo.hud!.closeStand(); return; } }
    if (!el || passoNoVolume(b.lado) || !b.passo && !b.confirma && !b.fecha && !b.pausa) return;
    document.body.dataset.controle = ''; if (desde < .5) return;
    if (el.id === 'tutorial' && b.fecha) { tutorial.fechar(); return; }
    if (el.id === 'pausa' && (b.pausa || b.fecha)) { pausar(false); return; }
    const l = [...el.querySelectorAll<HTMLElement>('button, a[href], .volume, input')].filter(e => e.offsetParent && !(e as HTMLButtonElement).disabled && (e as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLElement);
    if (b.passo) l[(Math.max(0, i) + b.passo + l.length) % l.length]?.focus(); else if (b.confirma) (l[i] ?? l[0])?.click();
  }

  // --- cada quadro
  function mover(dt: number) {
    if (fase === 'jogo') {
      if (doDia) { partida.passo(dt); if (partida.acabou) { terminar(); return; } }
      else if (t > proximoSalvo) { proximoSalvo = t + 30; const { premio } = guardarPontos(); ganhas = []; if (premio.novas.length) recado(`Carta nova: ${premio.novas[0]}`, 3); }
      const b = app.whale?.pos?.[2], c = app.camera.position;
      if (b && !viuBaleia && !doDia && b.y > -9 && Math.hypot(b.x - c.x, b.y - c.y, b.z - c.z) < 45) { viuBaleia = true; gravar(`${ID}.baleia`, '1'); recado('Você viu a baleia de perto!', 3); proximoSalvo = t; }
    }
    app.frame(dt); olharPaineis();
  }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); if (fase === 'jogo') painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
    if (conselhoAte && t > conselhoAte) { $('conselho').classList.remove('vivo'); conselhoAte = 0; }
  }
  /** Atras da abertura e do resultado, a camera passeia devagar em volta do pier. */
  function vitrine() {
    let a = .55; const parado = menosMovimento(); jogo.cancelLine(true); jogo.rod.equip(false); jogo.diaria = true; app.player.prompt = null; app.settings.timeSpeed = 0; app.tempo({ mar: 'brisa', hora: 16.6, nuvens: .45 }); app.colocar(); app.freeCam = true;
    app.passeio = (dt, c) => { if (!parado) a += dt * .012; c.position.set(55 + Math.sin(a) * 46, 7.5, 30 + Math.cos(a) * 46); c.lookAt(48, 4, -6); };
  }
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado || tutorial.aberto) return;
    nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; soltarMouse(); pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; void app.audio?.ctx?.suspend(); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('inicio-texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('inicio-texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} em 4 minutos e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('inicio-texto')); $('ver-replay').remove();
  if (ALVO) $('rotulo').textContent = `de ${ALVO.toLocaleString('pt-BR')}`;
  if (!ALVO) {
    const n = Object.keys(vida.log).length, MODOS = [{ nome: 'Vida de pescador', jeito: n ? `${moedas(vida.money)} e ${n} de 18 espécies` : 'Venda peixes e equipe o barco, sem pressa' }, { nome: 'Pescaria rápida', jeito: '4 minutos valendo pontos' }];
    const d = document.createElement('div'); d.id = 'escolha'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Modo de jogo');
    MODOS.forEach((m, i) => { const b = document.createElement('button'), s = document.createElement('strong'), q = document.createElement('span'); b.type = 'button'; s.textContent = m.nome; q.textContent = m.jeito; b.append(s, q); b.setAttribute('aria-pressed', String(modo === i));
      b.addEventListener('click', () => { modo = i; gravar(`${ID}.modo`, i ? 'dia' : 'vida'); [...d.children].forEach((x, k) => x.setAttribute('aria-pressed', String(k === i))); }); d.append(b); });
    $('jogar').before(d);
  }
  vitrine(); avancar(1 / 60); avancar(1 / 60); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) { const { criarRobo } = await import('./robo.ts'); Object.assign(window, { __jogo: {
    app, avancar, criarRobo: (o?: object) => criarRobo(app, o),
    robo: (seg: number, o?: object) => { const r = criarRobo(app, o); for (let i = 0; i < seg * 30 && fase === 'jogo'; i++) { r(1 / 30); avancar(1 / 30); } entrada.soltar(); return partida.pontos; },
    partida: () => partida,
    ir: (roteiro: number, semente = 7) => { doDia = true; abrirPescaria(semente * 4 + roteiro); },
    estado: () => ({ fase, pausado, doDia, pontos: partida.pontos, resta: partida.resta, dura: DURACAO, roteiro: partida.roteiro, feitos: feitos(), vara: jogo.rod.state, equipada: jogo.rod.equipped, x: app.player.position.x, z: app.player.position.z, yaw: app.player.yaw, modo: app.player.mode, nivel: nitidez.nivel, painel: painelAberto() }),
  } }); }
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// O iPad pode se apresentar como Mac.
const celular = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(async () => {
  if (celular && !HASH.has('tentar')) return semJogo('Este jogo abre no computador', 'O mar daqui pede teclado, mouse e placa de vídeo.');
  const placa = SEM_CENA || await (navigator as unknown as { gpu?: { requestAdapter(o?: object): Promise<unknown> } }).gpu?.requestAdapter({ powerPreference: 'high-performance' }).catch(() => null);
  if (!placa) return semJogo('Este navegador não abre o jogo', 'Ele precisa de um computador com placa de vídeo e do Chrome ou Edge atualizado.');
  comecar().catch(e => { console.error(e); semJogo('Este computador não conseguiu abrir o jogo.', 'Feche outras abas pesadas e tente de novo.'); });
}, 30));
