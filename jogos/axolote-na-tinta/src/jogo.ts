// Axolote na Tinta, versao modificada do Pip & Pigment, de LinusKon (MIT). Este arquivo liga a partida as pecas comuns da Jogarena:
// telas, tutorial, pausa, som, ranking, desafio do dia, limite de tempo, controle e aviso de erro. As regras estao em partida.ts, e a imagem, em visual/.
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { MUNDOS, Partida, type Aviso, type Comando } from './partida.ts';
import PERCURSOS from './percursos.json';
import { breaks } from './motor/encounters.js';
import { flight } from './motor/race.js';
import { createMusic } from './musica.js';
import { createSound } from './som.js';
import { makeWorld } from './visual/world.js';
import { WebGLRenderer } from 'three';
import { colorir, cartaDoDia, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar, type Jogo } from '../../comum/album.ts';
import { esconderAvisoDoTempo, mostrarAvisoDoTempo, OUTRO_DIA } from '../../comum/aviso-de-tempo.ts';
import { REGRAS } from '../../cadastro.ts';
import { menosMovimento } from '../../comum/conforto.ts';
import { criarVibracao } from '../../comum/vibrar.ts';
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
const ID = 'axolote-na-tinta' satisfies Jogo;
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
/** O que fazer da proxima vez, conforme o que acabou com a partida. */
const DICAS: Record<string, string> = { fold: 'Pule as dobras vermelhas.', hand: 'Fique na ponta livre até a mão passar.', puff: 'Atire no pulador ou passe por cima.', glider: 'Atire no voador ou mude de faixa.', thorn: 'O escudo dourado segura a tinta: desvie dele.' };

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  const calmo = menosMovimento(), leve = matchMedia('(hover:none) and (pointer:coarse)').matches;
  let musica = ler(`${ID}.musica`) !== 'nao'; let balanco = ler(`${ID}.balanco`) ? ler(`${ID}.balanco`) === 'sim' : !calmo; const parado = () => !balanco;
  const cena = $<HTMLCanvasElement>('cena'), gl = cena.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('sem WebGL 2');
  const renderer = new WebGLRenderer({ canvas: cena, context: gl }), mundo: any = await makeWorld(renderer, leve, parado);
  const som: any = createSound(createMusic); som.setVolume(volumeGeral()); som.toggle(!comecaMudo()); som.setMusic(musica);
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, robo = false, t = 0, queda = 0;
  // O desafio tem um percurso por dia, igual para todos; a partida livre sorteia um dos mesmos percursos ja conferidos.
  const sorteado = () => crypto.getRandomValues(new Uint32Array(1))[0]! % PERCURSOS.length; let percurso = DIA || sorteado(), partida = new Partida(percurso);
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const jogando = () => fase === 'jogo' && !pausado && !partida.acabou, cmd = criarComandos(jogando, () => partida.run.target, x => { partida.run.target = x; }), vibrar = criarVibracao(() => cmd.toque);
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  // Comeca nitido, desce se pesar, sobe quando sobra folga, e o celular lembra o degrau: ver jogos/comum/nitidez.ts.
  const nitidez = criarNitidez({ ultimo: mundo.ultimoDegrau, aplicar: n => mundo.nitidez(n), ...(leve ? { ler: () => ler(`${ID}.nitidez`), gravar: (n: string) => gravar(`${ID}.nitidez`, n) } : {}) }); if (nitidez.nivel) mundo.nitidez(nitidez.nivel);
  addEventListener('resize', () => { mundo.resize(); if (pausado) desenhar(); });
  cena.addEventListener('webglcontextlost', () => pausar(true)); cena.addEventListener('webglcontextrestored', () => { mundo.light(); desenhar(); });

  // --- recados
  let recadoAte = 0, falaEm = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  let vistos = -1;
  function painel() {
    { const m = missoes.ver(partida.pontos, feitos); if (m) { venceu ||= m.startsWith('Desafio'); recado(m, 2.4); $('falado').textContent = m; } }
    const p = partida.pontos; if (p !== vistos) { vistos = p; $('pontos').textContent = String(p); }
    $('cristais').textContent = String(partida.cristais); $('metros').textContent = `${partida.metros} m`; $('tinta').style.setProperty('--carga', `${Math.round(partida.run.charge * 360)}deg`); $('tinta').classList.toggle('mira', partida.run.charge >= 1 && breaks(partida.run.inSight?.species));
    ensinar();
  }
  /** A mao, a dobra e os bichos: o que fazer, dito a tempo. A mao avisa sempre; o resto, so no comeco da partida. */
  function ensinar() {
    const r = partida.run, falta = r.course.handTime - r.seconds; let f = '';
    if (falta > 0 && falta < 1.3) f = r.course.safeSide > 0 ? 'Mão! Tudo para a direita!' : 'Mão! Tudo para a esquerda!';
    else if (r.shot?.hit && r.seconds - r.shot.hit.time < .65 && !r.shot.hit.removed) f = r.shot.hit.species === 'thorn' ? 'Escudo! Desvie!' : r.shot.hit.species === 'fold' ? 'Dobra! Pule!' : '';
    else if (r.seconds < 16) { const i = r.items.find((x: any) => x.kind !== 'gem' && !x.taken && x.s > r.s - .5), perto = i && i.s - r.s < 26; if (perto) f = i.kind === 'fold' ? (r.jumpWindow() ? 'Pule!' : 'Dobra na pista!') : i.species === 'thorn' ? 'Escudo! Desvie!' : r.charge >= 1 ? 'Atire a tinta!' : 'Desvie!'; }
    if (f && $('recado').textContent !== f) { recado(f, .7); if (t > falaEm) { falaEm = t + 3; $('falado').textContent = f; } } else if (f) recadoAte = t + .5;
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function iniciar() {
    if (naTela()) return;
    // O percurso da abertura serve para a primeira partida; no desafio, para todas. Na partida livre, cada nova tentativa muda o percurso.
    if (!DIA && fase !== 'abertura') percurso = (percurso + 1 + sorteado() % (PERCURSOS.length - 1)) % PERCURSOS.length;
    partida = new Partida(percurso); mundo.field.reset(); vale = DIA === diaDeHoje(); venceu = false; queda = 0;
    fase = 'jogo'; pausado = false; falaEm = t + 3; cmd.soltar(); mostrarTelas(); som.unlock(); som.start();
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    recado(ALVO ? `${FACA} ${valor(ALVO)}!` : 'Corra na tinta!', 1.8); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  function avisar(a: Aviso) {
    switch (a) {
      case 'cristal': som.gem(partida.cristais); vibrar(.1, 10); break;
      case 'salto': cmd.pulou(); som.jump(); vibrar(.25, 20); break;
      case 'tinta': cmd.atirou(); som.fire(); vibrar(.4, 28); break;
      case 'mundo': if (!venceu || t > recadoAte) recado(partida.mundo, 1.6); break;
      case 'bateu': mundo.field.impact(partida.run.impact, partida.run.s, t); som.end(partida.pontos > recorde); vibrar(1, 110); $('recado').classList.remove('vivo'); break;
      case 'chegou': som.end(true); recado('Você foi até o fim!', 3); break;
    }
    if (ALVO && !venceu && partida.pontos >= ALVO && !partida.acabou) { venceu = true; recado('Desafio vencido! Continue!', 2.2); $('falado').textContent = 'Desafio vencido!'; }
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [], venceu = false;
  /** O que as conquistas, as estrelas e as missoes medem. */
  const feitos = () => ({ cristais: partida.cristais, bichos: partida.acertos, mundos: partida.mundos.size, planadores: partida.planadores, certos: partida.certos });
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
      : partida.chegou ? 'Você chegou ao máximo de pontos. Não tem mais para onde correr!' : encerrou ? 'Você encerrou antes da hora. Quando quiser, tente de novo!' : `${partida.metros} metros, ${partida.cristais} ${partida.cristais === 1 ? 'cristal' : 'cristais'} e ${partida.acertos} ${partida.acertos === 1 ? 'bicho pintado' : 'bichos pintados'}. ${DICAS[partida.motivo] ?? ''}`;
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
    const menu = fase !== 'jogo', fim = menu && naTela(); mundo.recuar(menu || pausado, pausado || fase === 'abertura');
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('toque').hidden = menu || pausado || !cmd.toque; esconderSeta(!menu && !pausado);
    $('dica').textContent = cmd.temControle ? 'Analógico esquerdo: muda de faixa. A (✕): pula. X (□): tinta.' : cmd.toque ? 'Arraste para os lados e toque para pular. O botão atira tinta.' : 'Setas ou A e D: mudam de faixa. Espaço: pula. E: tinta.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { $('musica').setAttribute('aria-pressed', String(musica)); $('balanco').setAttribute('aria-pressed', String(balanco)); }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; cmd.soltar(); guardarTempo(); if (x) som.pause(); else som.unlock(); mostrarTelas(); }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return som.muted; }, ajustar(mudo) { som.setVolume(volumeGeral()); som.toggle(!mudo); if (jogando()) som.unlock(); } });
  $('musica').addEventListener('click', () => { musica = !musica; gravar(`${ID}.musica`, musica ? 'sim' : 'nao'); som.setMusic(musica); opcoes(); });
  $('balanco').addEventListener('click', () => { balanco = !balanco; gravar(`${ID}.balanco`, balanco ? 'sim' : 'nao'); opcoes(); });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); pausar(!pausado); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.unlock(); }, { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && jogando()) { pausar(true); desenhar(); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (jogando()) pausar(true); else som.pause(); } else if (pausado) desenhar(); });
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
  const pegou = (i: any) => mundo.field.pickup(i, partida.run.s, t);
  function mover(dt: number) {
    if (fase !== 'jogo') { if (fase === 'fim') queda += dt; return; }
    if (partida.acabou) { if ((queda += dt) > 1.15) terminar(); return; }
    const c: Comando | null = robo ? null : cmd.ler(); for (const a of partida.passo(dt, c, pegou)) avisar(a);
  }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); if (fase === 'jogo') painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  function desenhar() { mundo.render(partida.run, t, partida.acabou ? Math.max(queda, .001) : 0, partida.acabou ? 0 : partida.resto); if (jogando()) som.frame(partida.run, mundo.pose.step, mundo.pose.slide); }
  let ultimo = 0, andando = 0, par = false;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado || tutorial.aberto) return;
    // Parado na abertura e no resultado, 30 quadros por segundo bastam e poupam a bateria.
    if (fase !== 'jogo' && (fase === 'abertura' || queda > 1.6) && (par = !par)) return; desenhar(); nitidez.quadro(jogando() ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.pause(); }); };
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
    quadro(dt: number) { t += dt; robo = true; mover(dt); robo = false; painel(); if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; } desenhar(); },
    estado: () => ({ fase, pausado, balanco, musica, s: partida.run.s, base: partida.run.base, x: partida.run.x, alvo: partida.run.target, altura: partida.run.height, carga: partida.run.charge, metros: partida.metros, cristais: partida.cristais, bichos: partida.acertos, mundos: partida.mundos.size, mundo: partida.mundo, pontos: partida.pontos, segundos: partida.segundos, acabou: partida.acabou, chegou: partida.chegou, motivo: partida.motivo, percurso, itens: partida.run.items.map((i: any) => [i.kind, i.species ?? '', Math.round(i.s * 10), Math.round(i.x * 10)].join()).join(' '), toque: cmd.toque, recorde }),
    partida: () => partida, mundo, MUNDOS, flight,
    /** Para as fotos: outra partida, com esta semente, a partir deste metro da pista, ja depois de `seg` segundos do piloto. */
    ir(semente: number, inicio: number, seg: number) { partida = new Partida([semente, inicio]); mundo.field.reset(); queda = 0; fase = 'jogo'; mundo.recuar(false, true); for (let n = 0; n < seg * 60 && !partida.acabou; n++) { t += 1 / 60; robo = true; mover(1 / 60); robo = false; } painel(); },
    /** Muda o recorte da imagem (dx, dy e zoom, em partes da tela) e desenha. */
    foto(dx = 0, dy = 0, zoom = 1) { mundo.enquadrar({ dx, dy, zoom }); desenhar(); },
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
