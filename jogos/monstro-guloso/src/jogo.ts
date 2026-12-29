// Monstro Guloso, versao modificada de Eat Everything, de Anas Lakhani (MIT). Este arquivo liga a partida as pecas comuns da Jogarena:
// telas, tutorial, pausa, som, ranking, desafio do dia, limite de tempo, controle e aviso de erro. O jogo em si esta em ilha/.
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { clamp, Run, levels } from './ilha/island.js';
import * as som from './ilha/sound.js';
import { makeWorld } from './ilha/world.js';
import { colorir, cartaDoDia, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar, type Jogo } from '../../comum/album.ts';
import { esconderAvisoDoTempo, mostrarAvisoDoTempo, OUTRO_DIA } from '../../comum/aviso-de-tempo.ts';
import { REGRAS } from '../../cadastro.ts';
import { menosMovimento } from '../../comum/conforto.ts';
import { contarJogada } from '../../comum/contar.ts';
import { vigiarQueda } from '../../comum/controle-caiu.ts';
import { pararComAviso, protegerQuadro } from '../../comum/erro-no-meio.ts';
import { encerrarComCerteza, esconderSeta, linhaDaMeta, mostrarEstado, setasNasTelas } from '../../comum/menu-de-pausa.ts';
import { criarMissoes } from '../../comum/missoes.ts';
import { criarRanking } from '../../comum/ranking.ts';
import { comecaMudo, ligarSom, passoNoVolume, volumeGeral } from '../../comum/som-geral.ts';
import { avisoDoTempo, contarTempo, fraseDoTempo, gravar, guardarTempo, jogouHoje, ler, maisTempo, podePedirMais, tempoAcabou } from '../../comum/tempo.ts';
import { criarVibracao } from '../../comum/vibrar.ts';
import { adiantar } from '../../comum/adiantar.ts';
import { criarTutorial } from '../../comum/tutorial.ts';

/** O mesmo da pasta, do endereco e do que fica guardado. O tipo so conhece os jogos prontos; por isso a volta por string. */
const ID = 'monstro-guloso' as string as Exclude<Jogo, 'defenda-o-fogo'>;
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
/** A duracao da partida, a do primeiro mapa do original (Snack City). */
export const DURACAO = 45, MAPA = 0, HEROI = 0;
/** O que o monstro come em cada tamanho, e o que falta para o proximo. Do original, em portugues. */
const ALVOS = ['Cones e latas', 'Carros e árvores', 'Lojas', 'Torres', 'Hambúrguer gigante'];
const CHAMADAS = ['', 'Coma os cones!', 'Coma os carros!', 'Coma as lojas!', 'Coma as torres!'];
/** O original guarda parte do estado do Run em Object.assign; aqui ficam os campos que este liga usa. */
interface Evento { type: string; it: { tier: number }; level: number }
type Corrida = InstanceType<typeof Run> & { xp: number; level: number; count: number; dashes: number; events: Evento[]; combo: number; chainTime: number; cool: number; boss: { x: number; z: number } | null; destination: { x: number; z: number } | null };
const novaCorrida = (semente: number) => new Run(semente, MAPA, HEROI) as Corrida;
const relogio = (s: number) => { const t = Math.ceil(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  const calmo = menosMovimento(), leve = matchMedia('(hover:none) and (pointer:coarse)').matches || navigator.maxTouchPoints > 1, tela = $<HTMLCanvasElement>('cena');
  let world: ReturnType<typeof makeWorld>;
  try { world = makeWorld(tela, calmo, leve, Number(ler(`${ID}.nitidez`)) || 0, (n: number) => gravar(`${ID}.nitidez`, String(n))); } catch (e) { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); return; }
  // O world usa o proprio fôlego: cai a resolucao quando pesa e devolve quando sobra folga.
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, robo = false, t = 0, pan = 0, fimEm = 0, mudo = comecaMudo();
  let musica = ler(`${ID}.musica`) ? ler(`${ID}.musica`) === 'sim' : !calmo, ultimoDt = 0, recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const semente = () => DIA ? Math.imul(DIA, 2654435761) >>> 2 : crypto.getRandomValues(new Uint32Array(1))[0]! >>> 2;
  let proxima = semente(), run = novaCorrida(1);
  const jogando = () => fase === 'jogo' && !pausado && !esgotou && !fimEm;
  const cmd = criarComandos({
    jogando, tela,
    ponto: (x, y) => { const p = world.pick(x, y) as { x: number; z: number } | null; return p ? { x: p.x, z: p.z } : null; },
    moverPara: (x, z) => run.moveTo(x, z),
    limparDestino: () => { run.destination = null; $('marcador').hidden = true; },
    impulso,
  });
  const vibrar = criarVibracao(() => cmd.toque);
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  // --- som: o do original, com o volume e o liga-desliga que valem para todos os jogos
  const ouvir = () => { som.volume(.54 * volumeGeral()); som.enable(!mudo); };
  const destravar = () => { if (!mudo) som.enable(true); };
  ouvir();

  // --- recados
  let recadoAte = 0, falaEm = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  function painel() {
    const m = missoes.ver(run.xp, feitos); if (m) { recado(m, 2.4); $('falado').textContent = m; }
    $('pontos').textContent = String(run.xp); $('resta').textContent = relogio(run.secondsLeft); $('resta').classList.toggle('pouco', run.secondsLeft <= 10);
    $('tamanho').textContent = `Tamanho ${run.level + 1}`; $('alvo').textContent = run.boss ? 'Pegue o hambúrguer!' : `Próximo: ${ALVOS[Math.min(run.level, ALVOS.length - 1)]}`;
    $('barra').style.transform = `scaleX(${run.level >= levels.length - 1 ? 1 : run.progress})`;
    $('sequencia').hidden = run.combo <= 1;
    if (run.combo > 1) { $('multi').textContent = `${run.combo}× sequência`; $('sequencia-barra').style.transform = `scaleX(${clamp(run.chainTime / run.hero.chain)})`; }
    const cd = run.cool > 0 ? Math.ceil(100 * run.cool / run.hero.cool) : 0;
    $('impulso').style.setProperty('--cd', cd + '%'); $('impulso').setAttribute('aria-disabled', String(cd > 0));
    if (t > falaEm) { falaEm = t + 10; $('falado').textContent = `${valor(run.xp)}, faltam ${run.secondsLeft} segundos`; }
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  /** Apertou um instante antes de o impulso voltar: ele sai assim que der, em vez de se perder. */
  let querImpulso = 0;
  function impulso() {
    if (!jogando()) return;
    const alvo = run.destination, [dx, dz] = alvo ? [alvo.x - run.x, alvo.z - run.z] : cmd.direcao(), d = Math.hypot(dx, dz);
    if (d > .07) { run.hx = dx / d; run.hz = dz / d; }
    if (!run.dash() && run.cool > 0 && run.cool < .25) querImpulso = t + .3;
  }
  function iniciar() {
    if (naTela()) return;
    run = novaCorrida(DIA ? proxima : (proxima = semente())); world.reset(); pan = calmo ? 1 : 0; fimEm = 0; pStay = pSide = pTry = 0;
    vale = DIA === diaDeHoje(); fase = 'jogo'; pausado = false; falaEm = t + 10; cmd.soltar(); mostrarTelas();
    destravar(); som.up(); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA); comecou(ID);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    recado(ALVO ? `${FACA} ${valor(ALVO)}!` : 'Coma a cidade!', 2.6); (document.activeElement as HTMLElement | null)?.blur();
    painel();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  /** Os acontecimentos da partida: som, recado e o que muda a tela. */
  function handle() {
    let maior = -1;
    for (const ev of run.events) {
      world.effect(ev);
      if (ev.type === 'chomp') maior = Math.max(maior, ev.it.tier);
      if (ev.type === 'large' && t > recadoAte) recado(`Precisa de tamanho ${ev.it.tier + 1}!`, 1.1);
      if (ev.type === 'dash') { som.dash(); vibrar(.35, 30); }
      if (ev.type === 'bump') { som.bump(); vibrar(.6, 45); }
      if (ev.type === 'grow' && !run.finish) {
        som.up(); vibrar(.8, 90);
        if (!run.boss && ev.level <= CHAMADAS.length - 1) recado(CHAMADAS[ev.level]!, 1.4);
      }
      if (ev.type === 'timeout') { terminar(); return; }
      if ((ev.type === 'island' || ev.type === 'goal') && !fimEm) { fimEm = t + 4.3; cmd.soltar(); som.up(true); }
    }
    if (maior >= 0) som.bite(maior, run.chain);
    if (maior >= 1) vibrar(.15 + .17 * maior, 18 + 12 * maior);
    run.events.length = 0;
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** O que as conquistas, as estrelas e as missoes medem: todo "mede" usado neste jogo precisa estar aqui. */
  const feitos = () => ({ mordidas: run.count, sequencia: run.longest, tamanho: run.level + 1, impulsos: run.dashes, hamburguer: run.finish ? 1 : 0 });
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos() {
    const n = run.xp, novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    // Os feitos que as conquistas medem (o "mede" de jogos/comum/album.ts) vao no ultimo argumento.
    const premio = registrar(ID, n, vale ? DIA : null, feitos()); missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && run.xp) guardarPontos(); };
  /** encerrou: a pessoa parou antes do fim, e isso nao pode aparecer como derrota. pegou: comeu o hamburguer. */
  function terminar(encerrou = false, pegou = false) {
    if (fase === 'fim') return;
    fase = 'fim'; fimEm = 0; guardarTempo(); const { n, novo, premio } = guardarPontos(); ganhas = []; cmd.soltar();
    $('titulo').textContent = n ? valor(n) : encerrou ? 'Partida encerrada' : 'Quase!'; $('titulo').className = 'fim';
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${valor(META)}.` : `Faltou pouco: são mais ${valor(META - n + 1)} para vencer o desafio. Tente de novo!`)
      : pegou ? `Você devorou a cidade e ainda pegou o hambúrguer, com ${run.count} mordidas!` : encerrou ? 'Você encerrou antes do fim. Quando quiser, tente de novo!' : `O tempo acabou com ${run.count} mordidas, no tamanho ${run.level + 1}.`;
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde;
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Jogar de novo';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null);
    ranking.oferecer(n); mostrarTelas(); som.up(true);
  }
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se nao pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() {
    const menu = fase !== 'jogo', fim = menu && naTela();
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('toque').hidden = menu || pausado || !cmd.toque;
    $('marcador').hidden = menu || pausado || !run.destination; if (menu || pausado || !run.boss || run.finish) $('seta').setAttribute('hidden', '');
    esconderSeta(!menu && !pausado);
    $('dica').textContent = cmd.temControle ? 'O analógico esquerdo anda. A (✕) dá o impulso.' : cmd.toque ? 'Toque onde quiser ir, ou arraste para guiar. O raio é o impulso.' : 'WASD ou setas: anda. Espaço: impulso.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(String(run.xp), REGRAS[ID].unidade[run.xp === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { $('musica').setAttribute('aria-pressed', String(musica)); }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; cmd.soltar(); guardarTempo(); mostrarTelas(); }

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
  $('musica').addEventListener('click', () => { musica = !musica; gravar(`${ID}.musica`, musica ? 'sim' : 'nao'); opcoes(); });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); pausar(!pausado); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (!mudo) destravar(); }, { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && jogando()) { pausar(true); desenhar(); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (jogando()) pausar(true); } else if (pausado) desenhar(); });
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
    const l = [...el.querySelectorAll<HTMLElement>('button, a[href], .volume')].filter(e => e.offsetParent && (e as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLElement);
    if (b.passo) l[(Math.max(0, i) + b.passo + l.length) % l.length]!.focus(); else if (b.confirma) (l[i] ?? l[0]!).click();
  }

  // --- cada quadro
  let pStay = 0, pSide = 0, pTry = 0, pX = 0, pZ = 0;
  function piloto(): [number, number] {
    let alvo = run.boss, d = alvo ? (alvo.x - run.x) ** 2 + (alvo.z - run.z) ** 2 : Infinity;
    if (!alvo) for (const it of run.items) { if (it.state || it.hidden || it.pad || it.tier > run.level) continue; const dd = (it.x - run.x) ** 2 + (it.z - run.z) ** 2; if (dd < d) { d = dd; alvo = it; } }
    let ex = 0, ez = 0;
    if (alvo) { const dx = alvo.x - run.x, dz = alvo.z - run.z, m = Math.hypot(dx, dz) || 1; ex = dx / m; ez = dz / m; }
    // Preso atras de uma loja? Tenta de lado, do outro lado e para tras antes de insistir.
    if (Math.hypot(run.x - pX, run.z - pZ) < .03 && alvo) pStay++; else pStay = Math.max(0, pStay - 1);
    pX = run.x; pZ = run.z;
    if (pStay > 12 && pSide <= 0) { pStay = 0; pTry = (pTry + 1) % 3; pSide = 18; }
    if (!alvo) return [0, 0];
    if (pSide > 0) { pSide--; return pTry === 0 ? [-ez, ex] : pTry === 1 ? [ez, -ex] : [-ex, -ez]; }
    return [ex, ez];
  }
  function mover(dt: number, real: number) {
    if (fase === 'abertura') return;
    pan = clamp(pan + dt * 1.947);
    if (pan > 0.53) {
      const [x, z] = fimEm ? [0, 0] : robo ? piloto() : cmd.direcao();
      if (robo && run.cool <= 0 && fimEm === 0) run.dash();
      if (querImpulso && run.cool <= 0) { const vale = querImpulso >= t; querImpulso = 0; if (vale) impulso(); }
      // O passo de colisao fica pequeno mesmo em quadro lento e no impulso.
      const partes = Math.ceil(dt * 100);
      for (let i = 0; i < partes && fase === 'jogo'; i++) run.step(dt / partes, x, z, real / partes);
      if (fase === 'jogo') handle();
      if (fase === 'jogo' && fimEm && t >= fimEm) terminar(false, true);
    }
  }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt; ultimoDt = dt;
    if (fase === 'jogo' && !fimEm) { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt, real); if (fase === 'jogo') painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  function desenhar() { world.render(run, t, ultimoDt, fase === 'abertura' ? 0 : pan, cmd.olhar); }
  /** A seta aponta para o hamburguer; o marcador, para onde a pessoa tocou. */
  function tracker() {
    const marcador = $('marcador');
    marcador.hidden = !run.destination;
    if (run.destination) { const [x, y] = world.project(run.destination.x, 0, run.destination.z) as [number, number]; marcador.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }
    const seta = $('seta'), b = run.boss;
    if (!b || run.finish || fase !== 'jogo') { seta.setAttribute('hidden', ''); return; }
    const [u, v] = world.project(b.x, 5.31, b.z) as [number, number], dx = u - innerWidth / 2, dz = v - innerHeight / 2, comprimento = Math.hypot(dx, dz) || 1;
    const raio = clamp(Math.min(innerWidth, innerHeight) * .075, 30, 64), topo = $('progresso').getBoundingClientRect().bottom + raio * .82;
    const fora = u < raio || u > innerWidth - raio || v < topo + raio * 1.11 || v > innerHeight - raio * 1.75;
    const alcance = Math.min((innerWidth * .5 - raio) / Math.max(Math.abs(dx), 1), Math.max(0, innerHeight * .5 - (dz < 0 ? topo : raio * 2.35)) / Math.max(Math.abs(dz), 1), 1);
    const x = fora ? innerWidth / 2 + dx * alcance : u, y = fora ? innerHeight / 2 + dz * alcance : v - raio * 1.11;
    seta.toggleAttribute('hidden', !fora || comprimento < raio * .68);
    seta.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) rotate(${fora ? Math.atan2(dz, dx) : Math.PI * .5}rad)`;
  }
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado || tutorial.aberto) return;
    som.menu(!mudo && musica && fase === 'abertura' && !document.hidden);
    desenhar(); if (fase === 'jogo') tracker();
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe a carta ${cartaDoDia(DIA).nome}.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (ALVO) $('rotulo').textContent = `de ${ALVO}`;
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  avancar(1 / 60); await adiantar(world.renderer, desenhar); desenhar(); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar: () => { if (!HASH.has('sem-cena')) desenhar(); },
    /** Joga sozinho, pelo mesmo caminho de quem joga, sem desenhar. */
    robo(seg: number) { robo = true; for (let n = 0; n < seg * 30 && fase !== 'fim'; n++) avancar(1 / 30); robo = false; if (fase === 'jogo') painel(); },
    /** Comeca uma partida com a semente escolhida, sem tutorial nem tela: para as fotos. */
    comecar(semente: number) { if (naTela()) return; run = novaCorrida(semente); world.reset(); pan = 0; fimEm = 0; vale = false; fase = 'jogo'; pausado = false; cmd.soltar(); mostrarTelas(); pStay = pSide = pTry = 0; painel(); },
    estado: () => ({ fase, pausado, x: run.x, z: run.z, pontos: run.xp, resta: run.secondsLeft, dura: DURACAO, mordidas: run.count, nivel: run.level, sequencia: run.longest, combo: run.combo, fim: run.finish, boss: !!run.boss, dest: !!run.destination, impulsos: run.dashes, cool: run.cool, toque: cmd.toque, musica }),
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
