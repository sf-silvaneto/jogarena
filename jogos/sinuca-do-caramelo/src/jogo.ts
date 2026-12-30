// Sinuca do Caramelo. Este arquivo liga a partida (partida.ts) e o desenho (mesa/cena.js) as pecas comuns da Jogarena: telas, tutorial, pausa, som,
// ranking, desafio do dia, limite de tempo, controle e aviso de erro. A vez de cada um, com o computador pensando a parte, tambem fica aqui.
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { criarCena, type Pano, type Vista } from './mesa/cena.js';
import { Core, type Nivel, type Tacada } from './mesa/nucleo.js';
import { NIVEIS, Partida, type Escolha, type Modo, type Resultado } from './partida.ts';
import { criarSom } from './som.ts';
import { colorir, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar, type Jogo } from '../../comum/album.ts';
import { esconderAvisoDoTempo, mostrarAvisoDoTempo, OUTRO_DIA } from '../../comum/aviso-de-tempo.ts';
import { REGRAS } from '../../cadastro.ts';
import { menosMovimento } from '../../comum/conforto.ts';
import { contarJogada } from '../../comum/contar.ts';
import { vigiarQueda } from '../../comum/controle-caiu.ts';
import { pararComAviso, protegerQuadro } from '../../comum/erro-no-meio.ts';
import { encerrarComCerteza, linhaDaMeta, mostrarEstado, setasNasTelas } from '../../comum/menu-de-pausa.ts';
import { criarNitidez } from '../../comum/nitidez.ts';
import { criarMissoes } from '../../comum/missoes.ts';
import { criarRanking } from '../../comum/ranking.ts';
import { comecaMudo, ligarSom, passoNoVolume, volumeGeral } from '../../comum/som-geral.ts';
import { avisoDoTempo, contarTempo, fraseDoTempo, gravar, guardarTempo, jogouHoje, ler, maisTempo, podePedirMais, tempoAcabou } from '../../comum/tempo.ts';
import { criarVibracao } from '../../comum/vibrar.ts';
import { criarTutorial } from '../../comum/tutorial.ts';

/** O mesmo da pasta, do endereco e do que fica guardado. O tipo so conhece os jogos prontos; por isso a volta por string. */
const ID = 'sinuca-do-caramelo' as string as Exclude<Jogo, 'defenda-o-fogo'>;
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
const limitar = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), voltaMenor = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const vaiEVem = (u: number) => u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
const NOMES: Record<Nivel, string> = { barfly: 'Novato', regular: 'Veterano', shark: 'Craque' };
const GRUPOS = { solids: 'lisas', stripes: 'listradas' }, NUMEROS = { solids: [1, 2, 3, 4, 5, 6, 7], stripes: [9, 10, 11, 12, 13, 14, 15] };
const FALTAS = { '': '', scratch: 'A branca caiu', miss: 'Não acertou nenhuma bola', wrong: 'Acertou a bola errada primeiro', rail: 'Nenhuma bola chegou à tabela' };
/** O taco parado, a esta distancia da branca, e quanto recua com a forca toda. */
const PERTO = 18, RECUO = 340;

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

function comecar() {
  const calmo = menosMovimento(), som = criarSom(comecaMudo(), volumeGeral());
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, t = 0;
  // A partida que passeia ao fundo da abertura, de computador contra computador. A da pessoa nasce em iniciar().
  let partida = new Partida(1, 'shark'), nivel: Nivel = NIVEIS.find(n => n === ler(`${ID}.nivel`)) ?? 'barfly', modo: Modo = 'computador';
  let guia = ler(`${ID}.guia`) !== 'nao', pano: Pano = ler(`${ID}.pano`) === 'azul' ? 'azul' : 'verde', recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const V: Vista = { vivo: true, bolas: true, aim: 0, gap: PERTO, cueA: 0, time: 0, inHandRing: 0, stroke: null, aiBusy: false, carry: 0, appear: null, glow: 0, glowAt: -1, fino: false, curta: !guia, drops: [], flash: [], orient: [], last: [], sprite: [], dirty: [] };
  const jogando = () => fase === 'jogo' && !pausado, daPessoa = () => fase === 'jogo' && partida.daPessoa;
  const cena = criarCena({ cv: $<HTMLCanvasElement>('cena'), fx: $<HTMLCanvasElement>('taco'), mesa: () => partida.mesa, pessoa: daPessoa, cor: () => pano, V });

  // --- a vez: uma fila de passos, cada um com a sua duracao, e a tacada
  interface Passo { d: number; e: number; inicio?: () => void; durante?: (u: number) => void; fim?: () => void }
  let fila: Passo[] = [], golpe: { tacada: Tacada; de: number; e: number; d: number } | null = null, espera = 0, forca = 0, efeito: [number, number] = [0, 0], lidas = 0, desdeAVez = 0, rolava = false;
  const passo = (d: number, o: Omit<Passo, 'd' | 'e'> = {}) => { fila.push({ d, e: 0, ...o }); };
  const pode = () => daPessoa() && !partida.acabou && partida.mesa.phase === 'aim' && !golpe && !V.aiBusy && !espera && !fila.length;
  const nome = (p: number) => partida.modo === 'dois' ? `Jogador ${p + 1}` : p === 0 ? 'Você' : NOMES[partida.nivel];
  const branca = () => partida.mesa.balls[0]!;
  function mexerNaForca(p: number) { forca = p; V.gap = PERTO + p * RECUO; $('forca').style.setProperty('--p', String(p)); $('forca').setAttribute('aria-valuenow', String(Math.round(p * 100))); }
  function mexerNoEfeito(x: number, y: number) { const l = Math.max(1, Math.hypot(x, y)); efeito = [x / l, y / l]; if (Math.abs(efeito[0]) < .05) efeito[0] = 0; if (Math.abs(efeito[1]) < .05) efeito[1] = 0; pintarEfeito(); }
  let estalo = 0;
  const cmd = criarComandos(jogando, {
    pode, naMao: () => !!partida.mesa.inHand,
    perto(x, y, folga) { const [a, b] = cena.naMesa(x, y); return Math.hypot(a - branca().x, b - branca().y) < Core.R * folga; },
    mirarEm(x, y) { const [a, b] = cena.naMesa(x, y), dx = a - branca().x, dy = b - branca().y; if (Math.hypot(dx, dy) > Core.R * 1.3) V.aim = Math.atan2(dy, dx); },
    girar(r) { V.aim = voltaMenor(V.aim + r); estalo += Math.abs(r); if (estalo > .012) { estalo = 0; som.estalo(); } },
    puxou(dx, dy) { const m = cena.eixos, c = Math.cos(V.aim), s = Math.sin(V.aim), x = m.a * c + m.c * s, y = m.b * c + m.d * s; return -(dx * x + dy * y) / Math.hypot(x, y); },
    forca: mexerNaForca, tacar() { if (pode() && forca > .02) bater({ a: V.aim, p: forca, sx: efeito[0], sy: efeito[1] }); else mexerNaForca(0); },
    pegar(x, y) { const [a, b] = cena.naMesa(x, y); pega = [branca().x - a, branca().y - b]; }, levar(x, y) { const [a, b] = cena.naMesa(x, y); porBranca(a + pega[0], b + pega[1]); },
    mover(dx, dy) { const m = cena.eixos, k = cena.escala; porBranca(branca().x + (m.a * dx + m.b * dy) / k / k * .5, branca().y + (m.c * dx + m.d * dy) / k / k * .5); },
    soltarBranca: mirarSozinho, efeito: mexerNoEfeito, efeitoAtual: () => efeito, fino(x) { V.fino = x; }, abriuEfeito: () => requestAnimationFrame(pintarEfeito),
  }), vibrar = criarVibracao(() => cmd.toque);
  let pega: [number, number] = [0, 0];
  function porBranca(x: number, y: number) { const b = branca(); [b.x, b.y] = Core.nearestFree(partida.mesa, x, y); V.last[0] = [b.x, b.y]; }
  /** A mira comeca na tacada mais facil, ou na bola certa mais perto. */
  function mirarSozinho() {
    const m = partida.mesa, b = branca(), facil = Core.candidates(m)[0]; if (!m.broken) { V.aim = 0; return; } if (facil) { V.aim = facil.a; return; }
    const perto = Core.legalTargets(m, m.turn).map(n => m.balls[n]!).sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0]; if (perto) V.aim = Math.atan2(perto.y - b.y, perto.x - b.x);
  }
  function bater(tacada: Tacada) { cmd.fecharEfeito(); golpe = { tacada, de: V.gap, e: 0, d: .06 + .05 * (1 - tacada.p) }; V.stroke = golpe; }
  function acertou(tacada: Tacada) { som.taco(tacada.p); if (daPessoa()) vibrar(.2 + tacada.p * .6, 25); lidas = 0; partida.tacar(tacada); rolava = true; mexerNaForca(0); }

  // --- o computador pensa a parte. Sem isso (teste passo a passo, ou navegador que nao deixa), pensa aqui mesmo.
  let pensador: Worker | null = null, pedido = 0, resposta: ((e: Escolha) => void) | null = null;
  const manual = TESTE && HASH.has('manual');
  if (!manual) try {
    pensador = new Worker(new URL('./pensador.worker.ts', import.meta.url), { type: 'module' });
    pensador.onmessage = (e: MessageEvent<Escolha & { id: number }>) => { if (e.data.id === pedido) { const r = resposta; resposta = null; r?.(e.data); } };
    pensador.onerror = e => { e.preventDefault(); pensador = null; const r = resposta; resposta = null; r?.(partida.pensar()); };
  } catch { pensador = null; }
  function pensar(depois: (e: Escolha) => void) { pedido++; if (pensador) { resposta = depois; pensador.postMessage({ id: pedido, mesa: partida.mesa, nivel: partida.nivel }); } else depois(partida.pensar()); }
  function vezDoComputador() {
    V.aiBusy = true; let escolha: Escolha | null = null; const minha = partida; pensar(e => { escolha = e; });
    passo(.7); passo(60, { durante() { if (escolha) fila[0]!.e = 60; }, fim() {
      if (partida !== minha || !escolha) { V.aiBusy = false; return; }
      const { lugar, tacada: x } = escolha, b = branca(), de = [b.x, b.y] as const; partida.mesa.rng = escolha.rng; let a0 = 0;
      if (lugar) passo(.8, { durante(u) { const e = vaiEVem(u); b.x = de[0] + (lugar[0] - de[0]) * e; b.y = de[1] + (lugar[1] - de[1]) * e; V.last[0] = [b.x, b.y]; V.carry = Math.sin(u * Math.PI); }, fim() { V.carry = 0; Core.place(partida.mesa, ...lugar); } });
      const lado = Math.random() < .5 ? -1 : 1;
      passo(.8, { inicio() { a0 = x.a + lado * (.08 + Math.random() * .1); V.aim = a0; desdeAVez = 1; }, durante(u) { V.aim = a0 + voltaMenor(x.a - a0) * vaiEVem(u); } });
      passo(.5, { inicio() { V.aim = x.a; mexerNoEfeito(x.sx, x.sy); }, durante(u) { V.gap = PERTO + x.p * RECUO * vaiEVem(u); } });
      passo(.14, { fim() { V.aiBusy = false; bater(x); } });
    } });
  }
  function novaVez() {
    desdeAVez = 0; V.gap = PERTO; mexerNoEfeito(0, 0); placar(); if (partida.acabou) return;
    if (!daPessoa()) { vezDoComputador(); return; }
    mirarSozinho(); cmd.soltar();
  }
  /** As bolas pararam. */
  function parou() {
    const m = partida.mesa, caiu = !branca().on, r = partida.julgar(); if (caiu && branca().on) { V.appear = 0; V.last[0] = [branca().x, branca().y]; }
    if (fase === 'jogo') dizer(r); placar();
    if (!partida.acabou) { novaVez(); return; }
    if (m.reason === 'eight' && !calmo) { V.glow = .001; V.glowAt = m.balls[8]!.pocket; }
    passo(1.9, { fim() { if (fase === 'jogo') terminar(); else preparar(new Partida(Math.floor(Math.random() * 1e6), 'shark')); } });
  }
  function preparar(p: Partida) {
    partida = p; fila = []; golpe = null; V.stroke = null; espera = 0; rolava = false; V.aiBusy = false; V.carry = 0; V.appear = null; V.glow = 0; V.drops = []; V.flash = []; V.cueA = 0; lidas = 0; resposta = null; pedido++;
    cena.zerar(); mexerNaForca(0); novaVez();
  }
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  // --- tamanho e nitidez: comeca nitido, desce um degrau se pesar, sobe quando sobra folga e lembra o que o aparelho aguentou. Ver docs/guias/nitidez-no-celular.md.
  const DEGRAUS = [{ pontos: 5e6, teto: 2.5 }, { pontos: 3e6, teto: 2 }, { pontos: 1.8e6, teto: 1.5 }, { pontos: 1e6, teto: 1.25 }, { pontos: 6e5, teto: 1 }];
  const nitidez = criarNitidez({ ultimo: DEGRAUS.length - 1, aplicar: () => medir(), ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) });
  /** So as fotos do site aproximam (ver `foto`, nos atalhos de teste). */
  let lente = 1;
  function medir() {
    const l = Math.max(1, document.documentElement.clientWidth) * lente, a = Math.max(1, document.documentElement.clientHeight) * lente, d = DEGRAUS[nitidez.nivel]!, pequena = l <= 640 || a <= 480;
    const borda = getComputedStyle($('borda')), px = (v: string) => parseFloat(v) || 0, topo = px(borda.paddingTop) + (pequena ? 58 : 78), e = px(borda.paddingLeft), dir = px(borda.paddingRight), pe = px(borda.paddingBottom);
    // A mesa e a coluna de comandos ficam juntas, no meio. Para canhotos, a coluna vai para a esquerda.
    const coluna = pequena ? 48 : 64, vao = pequena ? 5 : 16, canhoto = document.body.classList.contains('canhoto'), larg = l - e - dir - coluna - vao;
    const m = cena.medir(l, a, lente > 1 ? devicePixelRatio : Math.min(devicePixelRatio || 1, d.teto, Math.sqrt(d.pontos / (l * a))), { x: e + (canhoto ? coluna + vao : 0), y: topo, w: larg, h: a - topo - pe });
    const c = $('toque').style, h = $('hud').style, x0 = Math.max(e, m.x - (canhoto ? coluna + vao : 0)); c.left = `${canhoto ? m.x - vao - coluna : m.x + m.w + vao}px`; c.top = `${m.y}px`; c.width = `${coluna}px`; c.height = `${m.h}px`;
    const larga = Math.min(l - e - dir, Math.max(340, m.w + coluna + vao)); h.left = `${Math.min(x0, l - dir - larga)}px`; h.width = `${larga}px`; h.top = `${px(borda.paddingTop)}px`;
    // Sobrando altura (celular em pe), o recado fica entre o placar e a mesa, e nao em cima das bolas.
    const vaga = m.y - topo; $('falas').style.left = `${m.x + m.w / 2}px`; $('falas').style.top = `${vaga >= 70 ? topo + (vaga - 66) / 2 : m.y + Math.min(60, m.h * .12)}px`; $('falas').style.maxWidth = `${m.w - 16}px`; pintarEfeito();
  }
  addEventListener('resize', () => { medir(); if (pausado) desenhar(); });
  $('canhoto')?.addEventListener('click', () => { medir(); desenhar(); });
  function pintarEfeito() {
    for (const [id, grande] of [['efeito-mini', false], ['efeito-bola', true]] as const) {
      const c = $<HTMLCanvasElement>(id), lado = Math.round((c.clientWidth || (grande ? 220 : 44)) * Math.min(2, devicePixelRatio || 1)); if (grande && !cmd.comEfeito) continue;
      c.width = c.height = lado; const g = c.getContext('2d')!, x = lado / 2 + efeito[0] * lado * .4, y = lado / 2 - efeito[1] * lado * .4, r = lado * (grande ? .07 : .12); g.drawImage(cena.retrato(0, lado), 0, 0);
      g.strokeStyle = '#281e1438'; g.lineWidth = Math.max(1, lado / 120); g.beginPath(); g.moveTo(lado / 2, lado * .12); g.lineTo(lado / 2, lado * .88); g.moveTo(lado * .12, lado / 2); g.lineTo(lado * .88, lado / 2); g.stroke();
      g.fillStyle = '#1f6ca6'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  }

  // --- recados
  let recadoAte = 0, faladaEm = '';
  function recado(texto: string, seg = 1.8, menor = '') {
    const r = $('recado'); r.textContent = texto; if (menor) { const m = document.createElement('small'); m.textContent = menor; r.append(m); }
    r.className = 'vivo'; recadoAte = t + seg;
  }
  function dizer(r: Resultado) {
    const eu = partida.modo === 'computador' && r.player === 0, vez = partida.mesa.turn, quem = nome(vez);
    if (r.foul) { som.falta(); if (eu) vibrar(.7, 60); }
    if (r.win >= 0) {
      if (r.win === 0 || partida.modo === 'dois') { som.vitoria(); vibrar(.8, 90); }
      recado(r.reason === 'eight' ? 'Bola 8!' : 'A bola 8 caiu cedo', 2.2, nome(r.win) === 'Você' ? 'Você ganhou' : `${nome(r.win)} ganhou`); return;
    }
    if (r.foul) recado(FALTAS[r.foul], 2.6, quem === 'Você' ? 'Falta: ponha a branca onde quiser' : `Falta: a branca é de ${quem}`);
    else if (r.respot) recado('Bola 8 na saída', 2.4, 'Ela volta para a mesa');
    else if (r.assigned) recado(nome(r.player) === 'Você' ? `Você fica com as ${GRUPOS[r.assigned]}` : `${nome(r.player)} fica com as ${GRUPOS[r.assigned]}`, 2.6, eu ? `+${r.ganhou} pontos` : '');
    else if (eu && r.ganhou > 0) recado(`+${r.ganhou}`, 1.6, partida.sequencia > 1 ? `${partida.sequencia} seguidas` : '');
    else if (partida.modo === 'dois' && !r.keep) recado(`Vez do ${quem}`, 1.6);
    if (ALVO && eu && partida.pontos >= ALVO && partida.pontos - r.ganhou < ALVO) recado('Desafio vencido! Continue!', 2.4);
  }
  // --- placar: as bolas que faltam a cada um
  const icones = Array.from({ length: 16 }, (_, n) => n ? cena.retrato(n, 40).toDataURL() : '');
  function placar() {
    const m = partida.mesa;
    for (const p of [0, 1]) {
      const g = m.groups[p]!, l = g ? [...NUMEROS[g], 8] : [], faltam = l.filter(n => m.balls[n]!.on).length; $(`l${p}`).classList.toggle('vez', partida.acabou ? m.winner === p : m.turn === p); $(`n${p}`).textContent = nome(p);
      $(`g${p}`).textContent = !g ? 'Mesa aberta' : faltam === 1 && m.balls[8]!.on ? 'Falta a 8' : GRUPOS[g][0]!.toUpperCase() + GRUPOS[g].slice(1); const caixa = $(`b${p}`);
      if (caixa.dataset.de !== String(g)) { caixa.dataset.de = String(g); caixa.replaceChildren(...l.map(n => { const i = new Image(); i.src = icones[n]!; i.alt = ''; return i; })); }
      l.forEach((n, i) => caixa.children[i]!.classList.toggle('caiu', !m.balls[n]!.on));
    }
  }

  function painel() {
    if (partida.modo === 'computador' && !recadoAte) { const m = missoes.ver(partida.pontos, feitos); if (m) { recado(m, 2.4); $('falado').textContent = m; } }
    $('pontos').textContent = String(partida.pontos); $('toque').classList.toggle('espera', !pode());
    // O que so esta desenhado tambem e dito, quando a vez muda, para quem usa leitor de tela.
    const vez = `${partida.mesa.shots}`; if (vez !== faladaEm && partida.mesa.phase === 'aim') { faladaEm = vez; $('falado').textContent = `${partida.modo === 'dois' ? '' : `${valor(partida.pontos)}. `}${nome(partida.mesa.turn) === 'Você' ? 'Sua vez' : `Vez de ${nome(partida.mesa.turn)}`}`; }
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function iniciar() {
    if (naTela()) return;
    // No desafio o adversario e o mesmo para todos: os pontos precisam valer igual.
    const desafio = !!(DIA || META); vale = DIA === diaDeHoje(); fase = 'jogo'; pausado = false; faladaEm = ''; recadoAte = 0; $('recado').classList.remove('vivo'); document.body.classList.toggle('a-dois', !desafio && modo === 'dois');
    preparar(new Partida(DIA || crypto.getRandomValues(new Uint32Array(1))[0]!, desafio ? 'regular' : nivel, desafio ? 'computador' : modo)); mostrarTelas(); som.abrir(); som.pausar(false);
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    recado(ALVO ? `${FACA} ${valor(ALVO)}!` : cmd.temControle ? 'Mire, segure A e solte' : cmd.toque ? 'Mire e puxe o taco ao lado' : 'Mire, puxe para trás e solte', 3.2); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** O que as conquistas, as estrelas e as missoes medem: todo "mede" usado neste jogo precisa estar aqui. */
  const feitos = () => ({ sequencia: partida.melhorSequencia, bolas: partida.encacapadas, vitoria: partida.vitorias, limpa: partida.vitorias && !partida.faltas ? 1 : 0, craque: partida.vitorias && partida.nivel === 'shark' ? 1 : 0 });
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos() {
    const n = partida.pontos, novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    // Os feitos que as conquistas medem (o "mede" de jogos/comum/album.ts) vao no ultimo argumento.
    const premio = registrar(ID, n, vale ? DIA : null, feitos()); missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && partida.modo === 'computador' && partida.pontos) guardarPontos(); };
  /** encerrou: a pessoa parou antes do fim, e isso nao pode aparecer como derrota. */
  function terminar(encerrou = false) {
    fase = 'fim'; guardarTempo(); fila = []; golpe = null; V.stroke = null; V.aiBusy = true; resposta = null; pedido++; cmd.soltar(); $('jogar').textContent = 'Jogar de novo'; $('titulo').className = 'fim';
    if (partida.modo === 'dois') {
      $('titulo').textContent = partida.acabou ? `${nome(partida.mesa.winner)} ganhou!` : 'Partida encerrada'; $('texto').textContent = partida.acabou ? 'Querem a revanche?' : 'Quando quiserem, joguem outra!';
      for (const id of ['recorde', 'ganhou', 'desafiar']) $(id).hidden = true; ranking.oferecer(0); mostrarTelas(); return;
    }
    const { n, novo, premio } = guardarPontos(), ganhou = partida.vitorias > 0, dele = nome(1); ganhas = [];
    $('titulo').textContent = n ? valor(n) : encerrou ? 'Partida encerrada' : 'Quase!';
    const placarFinal = ganhou ? `Você ganhou do ${dele}!` : encerrou ? 'Você encerrou antes do fim. Quando quiser, tente de novo!' : partida.mesa.reason === 'eight' ? `O ${dele} ganhou desta vez.` : 'Você perdeu na bola 8: ela só pode cair no fim, e sem falta.';
    $('texto').textContent = META ? (n > META ? `${ganhou ? placarFinal + ' ' : ''}Desafio vencido! Você passou a marca de ${META}.` : `${encerrou ? '' : placarFinal + ' '}Faltou pouco: são mais ${META - n + 1} para vencer o desafio.`) : placarFinal;
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde;
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' ';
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
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('toque').hidden = menu || pausado; $('falas').hidden = menu || pausado; $('escolha').hidden = !!(DIA || META) || fim; escolhas();
    $('dica').textContent = DIA || META ? 'No desafio, o adversário é o Veterano para todos.' : '';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + (partida.modo === 'dois' ? '' : ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'); opcoes();
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { $('guia').setAttribute('aria-pressed', String(guia)); $('azul').setAttribute('aria-pressed', String(pano === 'azul')); }
  const botoesDoNivel = [...$('escolha').querySelectorAll<HTMLElement>('button')];
  function escolhas() { for (const b of botoesDoNivel) b.setAttribute('aria-pressed', String(modo === 'dois' ? b.dataset.nivel === 'dois' : b.dataset.nivel === nivel)); }
  for (const b of botoesDoNivel) b.addEventListener('click', () => { const n = NIVEIS.find(x => x === b.dataset.nivel); modo = n ? 'computador' : 'dois'; if (n) { nivel = n; gravar(`${ID}.nivel`, n); } escolhas(); });
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; cmd.soltar(); guardarTempo(); som.pausar(x); mostrarTelas(); }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; som.pausar(false); terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return som.mudo; }, ajustar(mudo) { som.ajustar(mudo, volumeGeral()); if (jogando()) som.abrir(); } });
  $('guia').addEventListener('click', () => { guia = !guia; V.curta = !guia; gravar(`${ID}.guia`, guia ? 'sim' : 'nao'); opcoes(); desenhar(); });
  $('azul').addEventListener('click', () => { pano = pano === 'azul' ? 'verde' : 'azul'; gravar(`${ID}.pano`, pano); V.dirty = V.dirty.map(() => true); opcoes(); desenhar(); });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); if (e.code === 'Escape' && cmd.comEfeito) cmd.fecharEfeito(); else pausar(!pausado); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.abrir(); }, { passive: true });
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
    const l = [...el.querySelectorAll<HTMLElement>('button, a[href], .volume')].filter(e => e.offsetParent && (e as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLElement);
    if (b.passo) l[(Math.max(0, i) + b.passo + l.length) % l.length]!.focus(); else if (b.confirma) (l[i] ?? l[0]!).click();
  }

  // --- cada quadro
  function ouvir() {
    const l = partida.mesa.ev?.log; if (!l) return;
    for (; lidas < l.length; lidas++) {
      const e = l[lidas]!; if (e.k === 'ball') som.batida(e.v); else if (e.k === 'rail') som.tabela(e.v);
      else { som.cacapa(); if (daPessoa() && e.n) vibrar(.5, 35); const b = partida.mesa.balls[e.n]!; V.drops.push({ n: e.n, p: e.p, x: b.x, y: b.y, t: 0 }); if (!calmo) V.flash.push({ p: e.p, t: 0 }); }
    }
  }
  function mover(dt: number) {
    V.time += dt; V.inHandRing += dt; desdeAVez += dt;
    const p = fila[0]; if (p) { if (!p.e) p.inicio?.(); p.e += dt; p.durante?.(limitar(p.e / p.d)); if (p.e >= p.d) { fila.shift(); p.fim?.(); } }
    if (golpe) { const g = golpe; g.e += dt; const u = limitar(g.e / g.d); V.gap = g.de + (8 - g.de) * u * u; if (u >= 1) { golpe = null; V.stroke = null; acertou(g.tacada); } }
    if (rolava) { const anda = partida.passo(dt); ouvir(); if (!anda) { rolava = false; espera = .45; } }
    cena.girar(dt);
    if (espera > 0) { espera -= dt; if (espera <= 0) { espera = 0; parou(); } }
    V.drops = V.drops.filter(d => (d.t += dt) < .5); V.flash = V.flash.filter(f => (f.t += dt) < .6); if (V.glow > 0) V.glow += dt; if (V.appear != null && (V.appear += dt) > 1) V.appear = null;
    const mostra = !!V.stroke || (partida.mesa.phase === 'aim' && !partida.acabou && !espera && desdeAVez > .4 && (daPessoa() || fila.length < 4)); V.cueA = limitar(V.cueA + (mostra ? dt / .35 : -dt / .2));
  }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    if (fase === 'jogo') cmd.quadro(dt); if (fase !== 'fim') mover(dt); if (fase === 'jogo') painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  function desenhar() { cena.desenhar(); }
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado) return;
    desenhar(); nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.pausar(true); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (ALVO) $('rotulo').textContent = `de ${ALVO}`;
  medir(); preparar(partida); void document.fonts?.ready.then(() => cena.letraPronta());
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  avancar(1 / 60); desenhar(); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar,
    /** Joga sozinho, pelo mesmo caminho de quem joga, sem desenhar. Conta as tacadas dos dois lados. como: a mao de quem joga pela pessoa. facil: o adversario so encosta na branca. */
    robo(tacadas: number, como: Nivel = 'regular', facil = false) {
      fila = []; golpe = null; V.stroke = null; V.aiBusy = false; pedido++; resposta = null;
      for (let n = 0; n < tacadas && fase === 'jogo' && !partida.acabou; n++) { if (!rolava) { const e = partida.pensar(partida.daPessoa ? como : partida.nivel); partida.tacar(facil && !partida.daPessoa ? { ...e.tacada, p: .01 } : e.tacada); } rolava = false; espera = 0; while (partida.passo(1 / 60)); ouvir(); V.drops = []; const r = partida.julgar(); dizer(r); }
      cena.zerar(); if (partida.acabou) terminar(); else if (fase === 'jogo') { novaVez(); painel(); }
    },
    tacar(a: number, p: number, sx = 0, sy = 0) { if (pode()) bater({ a, p, sx, sy }); },
    /** Aproxima a mesa, com esta bola (ou este ponto da mesa) no lugar [px, py] da tela, de 0 a 1. */
    foto(zoom: number, alvo: number | [number, number], px = .5, py = .5) {
      lente = zoom; const b = typeof alvo === 'number' ? [partida.mesa.balls[alvo]!.x, partida.mesa.balls[alvo]!.y] as const : alvo, L = document.documentElement.clientWidth, A = document.documentElement.clientHeight;
      medir(); const [x, y] = cena.naTela(...b), prende = (v: number, sobra: number) => limitar(v, sobra, 0);
      for (const id of ['cena', 'taco']) Object.assign($(id).style, { right: 'auto', bottom: 'auto', width: `${L * zoom}px`, height: `${A * zoom}px`, left: `${prende(L * px - x, L - L * zoom)}px`, top: `${prende(A * py - y, A - A * zoom)}px` });
      desenhar();
    },
    /** Arma a tacada sem bater, para a foto. */
    armar(a: number, p: number) { V.aim = a; mexerNaForca(p); V.cueA = 1; desenhar(); },
    mesa: () => partida.mesa, facil: () => Core.candidates(partida.mesa)[0],
    naTela: (n: number) => cena.naTela(partida.mesa.balls[n]!.x, partida.mesa.balls[n]!.y),
    estado: () => ({ fase, pausado, pontos: partida.pontos, vez: partida.mesa.turn, tacadas: partida.mesa.shots, pode: pode(), rolando: rolava, forca, efeito, mira: V.aim, naMao: partida.mesa.inHand, modo: partida.modo, adversario: partida.nivel, venceu: partida.vitorias, bolas: partida.mesa.balls.map(b => [Math.round(b.x), Math.round(b.y), b.on]), pensaAParte: !!pensador, toque: cmd.toque, guia, pano, nivel: nitidez.nivel }),
  } });
  if (!manual) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  try { comecar(); } catch (e) { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); }
}, 30));
