// Saltos no Canion, versao modificada do Dustwake, de ammosu (MIT). Este arquivo liga a partida as pecas comuns da Jogarena:
// telas, tutorial, pausa, som, ranking, desafio do dia, limite de tempo, controle e aviso de erro. As regras estao em partida.ts; a montanha, a fisica e o som, em descida/.
import './jogo.css';
import { criarComandos, type Acao } from './comandos.ts';
import { MANOBRAS, NOME_DA_MANOBRA, Partida, pilotar, planoDoDia, ROUPAS, saltosDe, TRILHAS, VEZES, type Aviso, type Comando, type Manobra, type Plano } from './partida.ts';
import { createAudio } from './descida/audio.js';
import { advice } from './descida/coach.js';
import { FINISH, LINES } from './descida/course.js';
import { createPacer } from './descida/pace.js';
import { createReplay, replayView, rollOut } from './descida/replay.js';
import { Ride } from './descida/run.js';
import { stage } from './descida/stage.js';
import { movesInFlight } from './descida/tricks.js';
import { adiantar } from '../../comum/adiantar.ts';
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
const ID = 'saltos-no-canion' satisfies Jogo;
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
const relogio = (x: number) => `${Math.floor(x / 60)}:${(Math.floor(x * 10) / 10 % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
/** Quanto da nitidez cheia a imagem usa em cada degrau. */
const NIVEIS = [1, .86, .74, .62, .5, .4];
const CAMERAS = [['helmet', 'Capacete'], ['pole', 'Perto'], ['chase', 'Atrás']] as const;
const TIPOS: Record<string, string> = { jump: 'Rampa', ridge: 'Crista', chute: 'Descida forte', drop: 'Degrau', gap: 'Vão', berm: 'Curva', rollers: 'Lombadas' };
const POUSOS: Record<string, string> = { clean: 'Pouso limpo', heavy: 'Pouso pesado', sketchy: 'Quase caiu' };
/** "Mortal para trás + 2x Giro 360" */
function juntas(nomes: Manobra[]) { const n = new Map<Manobra, number>(); for (const m of nomes) n.set(m, (n.get(m) ?? 0) + 1); return [...n].map(([m, q]) => (q > 1 ? `${q}x ` : '') + NOME_DA_MANOBRA[m]).join(' + '); }
function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  const calmo = menosMovimento(), leve = matchMedia('(hover:none) and (pointer:coarse)').matches;
  let balanco = ler(`${ID}.balanco`) ? ler(`${ID}.balanco`) === 'sim' : !calmo, musica = ler(`${ID}.musica`) !== 'nao', guia = ler(`${ID}.guia`) === 'sim', setas = ler(`${ID}.setas`) !== 'nao', mudo = comecaMudo();
  const tela = $<HTMLCanvasElement>('cena');
  const contar = (k: number) => { $('carga').style.setProperty('--ready', String(Math.max(.05, k))); const p = $('carga').querySelector('.c-parte'); if (p) p.textContent = `${Math.round(k * 100)}%`; };
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, robo = false, t = 0;
  const lido = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(ler(`${ID}.${nome}`))) || 0));
  // No desafio, trilha, roupa e manobra sao as do dia. Na partida livre, a pessoa escolhe, e a manobra muda a cada partida.
  const livre: Plano = { trilha: lido('trilha', 2), roupa: lido('roupa', ROUPAS.length - 1), manobra: 0, treino: 0 }; let camera = lido('camera', CAMERAS.length - 1);
  const sortear = () => { livre.manobra = (livre.manobra + 1 + crypto.getRandomValues(new Uint8Array(1))[0]! % (MANOBRAS.length - 1)) % MANOBRAS.length; }; sortear();
  const plano = (): Plano => DIA ? planoDoDia(DIA) : { ...livre };
  const guias = createPacer();
  /** O que a imagem e o som do original leem: em que tela esta, a descida, a camera e as preferencias. */
  const m: any = { screen: 'title', playScreen: 'ride', mode: 'practice', stack: [], ride: null, film: null, pace: null, hud: true, coarse: leve, cam: 'helmet', titleTime: 0, records: [{}, {}, {}],
    settings: { quality: leve ? 'balanced' : 'high', kit: 0, distortion: 1, shake: balanco, guide: setas, ghost: 'off' } };
  const respiro = () => new Promise<void>(r => setTimeout(r, 0));
  // --- carga: tudo e montado na hora, sem baixar imagem nem som. Cada parte solta a pagina por um instante, para a barra andar.
  const palco: any = await (stage as any)(m, tela, async (k: number) => { contar(k); await respiro(); }), som: any = createAudio(); contar(.95); await respiro();
  let partida!: Partida, atual = plano(), parou = 0, chegando = 0;
  const cartaz = new Ride(0); cartaz.simulate(8.56);
  /** Camera, balanco, setas e piloto guia: o que a pessoa muda no meio da descida. */
  function ajustar() { m.cam = CAMERAS[camera]![0]; Object.assign(m.settings, { shake: balanco, distortion: balanco ? 1 : .35, guide: setas, ghost: guia ? 'guide' : 'off', kit: atual.roupa }); m.pace = fase === 'jogo' ? guias.attach(m) : null; }
  function montar(p: Plano) { atual = p; partida = new Partida(p); m.ride = partida.descida; m.film = null; parou = chegando = 0; m.screen = 'ride'; palco.reset(); ajustar(); }
  /** A abertura mostra o filme do original: descida vista do capacete e saltos vistos de lado, com a roupa escolhida. */
  function vitrine() { montar(plano()); m.ride = cartaz; m.screen = 'title'; }
  vitrine(); palco.resize();
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const jogando = () => fase === 'jogo' && !pausado && !partida.acabou && !tutorial?.aberto, cmd = criarComandos(() => jogando(), a => fazer(a));
  function fazer(a: Acao) {
    if (a === 'camera') { camera = (camera + 1) % CAMERAS.length; gravar(`${ID}.camera`, String(camera)); if (CAMERAS[camera]![0] !== 'helmet' && partida.largou) partida.cabine = false; if (!partida.largou) partida.cabine = !camera; ajustar(); recado(CAMERAS[camera]![1], 1); }
    else if (partida.largou && !partida.b.crash) avisar({ type: partida.voltar() });
  }
  let tutorial: ReturnType<typeof criarTutorial>; tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  addEventListener('resize', () => { palco.resize(); if (pausado) desenhar(0); });
  // Sem a placa de video nao ha o que mostrar. Quando ela volta, a pagina recomeca, com o que ja foi feito guardado.
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); pausar(true); }); tela.addEventListener('webglcontextrestored', () => { guardarNoMeio(); location.reload(); });

  // --- escolha da trilha, da roupa e de onde comecar, na abertura da partida livre
  const escolha = document.createElement('div'); escolha.id = 'escolha';
  const largadas = () => [{ nome: 'Do alto', jeito: 'a descida inteira, vale pontos' }, ...saltosDe(livre.trilha).map(x => ({ nome: x.nome, jeito: 'treino, sem pontos' }))];
  function seletor(nome: 'trilha' | 'roupa' | 'treino', rotulo: string, lista: () => readonly { nome: string; jeito: string }[], mudou = () => {}) {
    const d = document.createElement('div'); d.id = nome; d.setAttribute('role', 'group'); d.setAttribute('aria-label', rotulo);
    const b = (diz: string, traco: string) => `<button type="button" aria-label="${diz}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${traco}"/></svg></button>`;
    d.innerHTML = `${b(`${rotulo}: anterior`, 'M15 4l-8 8 8 8')}<p role="status"><strong></strong><span></span></p>${b(`${rotulo}: seguinte`, 'M9 4l8 8-8 8')}`;
    const mostrar = () => { const x = lista()[livre[nome]]!; d.querySelector('strong')!.textContent = x.nome; d.querySelector('span')!.textContent = `${rotulo}: ${x.jeito}`; };
    d.querySelectorAll('button').forEach((q, i) => q.addEventListener('click', () => {
      const n = lista().length; livre[nome] = (livre[nome] + (i ? 1 : -1) + n) % n; if (nome !== 'treino') gravar(`${ID}.${nome}`, String(livre[nome])); mudou(); mostrar(); if (fase !== 'jogo') { const f = m.film, r = m.ride; vitrine(); if (fase === 'fim' && f) { m.film = f; m.ride = r; m.screen = 'replay'; } }
    })); mostrar(); escolha.append(d); return mostrar;
  }
  if (!DIA) {
    let largada = () => {}; seletor('trilha', 'Trilha', () => TRILHAS, () => { livre.treino = 0; largada(); });
    seletor('roupa', 'Roupa', () => ROUPAS); largada = seletor('treino', 'Começo', largadas);
  }
  $('jogar').before(escolha);
  $('texto').after($('soma'));

  // --- recados
  let recadoAte = 0, falaEm = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  let ensinou = 0;
  const por = (id: string, texto: string) => { const e = $(id); if (e.textContent !== texto) e.textContent = texto; };
  let faixaDe = '', alvoAntes: unknown = 0;
  function painel() {
    if (!partida.treino) { const x = missoes.ver(partida.pontos, feitos); if (x) { venceu ||= x.startsWith('Desafio'); recado(x, 2.4); $('falado').textContent = x; } }
    const b = partida.b, f = partida.descida.nextFeature, km = Math.round(b.speed * 3.6), dica: any = advice(b, f), perto = !!f?.knots && f.s - b.s < 45;
    por('pontos', String(partida.pontos)); por('kmh', String(km)); por('relogio', relogio(partida.tempo)); $('agulha').style.transform = `scaleX(${Math.min(1, km / 94)})`;
    if (f !== alvoAntes) { alvoAntes = f; por('salto', f?.name ?? 'Chegada'); } por('tipo', `${f ? TIPOS[f.kind] ?? 'Trecho' : 'Fim'} a ${Math.max(0, Math.ceil((f?.s ?? FINISH) - b.s))} m`);
    por('conselho', !setas || !dica ? '' : dica.action === 'fork' ? ['Fique à esquerda', 'Siga em frente', 'Fique à direita'][b.line]! : dica.action === 'route' ? `Trilha ${LINES[b.line].name}` : `${dica.action === 'brake' ? 'Freie' : dica.action === 'pedal' ? 'Pedale' : 'Velocidade certa'}: ${dica.range[0]} a ${dica.range[1]}${f.preload ? ', e segure o embalo' : ''}`);
    $('proximo').classList.toggle('freie', dica?.action === 'brake');
    const faixa = setas && dica?.range ? dica.range.join() : ''; if (faixa !== faixaDe) { faixaDe = faixa; $('faixa').hidden = !faixa; if (faixa) { $('faixa').style.left = `${dica.range[0] / .94}%`; $('faixa').style.width = `${(dica.range[1] - dica.range[0]) / .94}%`; } }
    por('davez', partida.treino ? '' : partida.daVez >= VEZES ? 'Manobra da vez: feita!' : `Da vez: ${NOME_DA_MANOBRA[partida.manobra]}`); $('davez').classList.toggle('feita', partida.daVez >= VEZES);
    // As manobras: enquanto voa, o que ja saiu; no pouso, como foi.
    const q = $('manobra'), x = partida.descida.card.landings.at(-1), voa = !b.grounded && !b.crash && b.airTime > .15, pousou = x && x.time > partida.descida.restart.time && b.time - x.time < 1.6 && x.moves.length;
    const nome = voa ? juntas(movesInFlight(b)) : pousou ? juntas(x.moves.map((y: any) => y.name)) : '', como = voa ? `${b.airTime.toFixed(1).replace('.', ',')} s no ar` : pousou ? `${POUSOS[x.grade]}${x.gain > 0 ? `, +${Math.round(x.gain * 90)}` : ''}` : '';
    if (q.firstChild!.textContent !== nome) q.firstChild!.textContent = nome; if (q.lastChild!.textContent !== (nome ? como : '')) q.lastChild!.textContent = nome ? como : ''; q.className = pousou && !voa ? x.grade : '';
    $('toque').classList.toggle('voando', voa || perto); $('hud').classList.toggle('mostra', !!nome); ensinar();
  }
  const dizer = (f: string, seg = 1.1) => { recado(f, seg); if (t > falaEm) { falaEm = t + 3; $('falado').textContent = f; } };
  /** Nos primeiros segundos, o que fazer, um recado por vez. */
  function ensinar() {
    if (partida.acabou) return;
    if (!partida.largou) { if (!ensinou && t > recadoAte) { ensinou = 1; dizer(`Para descer: ${cmd.temControle ? 'RT' : cmd.toque || leve ? 'segure Pedalar' : 'segure W ou a seta para cima'}.`, 60); } return; }
    if (ensinou === 1) { ensinou = 2; recadoAte = Math.min(recadoAte, t); }
    if (ensinou === 2 && !partida.treino && partida.b.s > 62 && partida.b.grounded) { ensinou = 3; dizer(`Manobra da vez: ${NOME_DA_MANOBRA[partida.manobra]}`, 2.4); }
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function iniciar() {
    if (naTela()) return;
    if (!DIA && fase !== 'abertura') sortear(); montar(plano()); vale = DIA === diaDeHoje(); venceu = false; ensinou = 0; ganhas = []; partida.cabine = !camera;
    fase = 'jogo'; m.screen = 'ride'; ajustar(); pausado = false; falaEm = t + 3; cmd.soltar(); mostrarTelas(); som.unlock();
    comecou(ID); missoes.comecar(); contarJogada(ID); if (!partida.treino) ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    recado(ALVO ? `${FACA} ${valor(ALVO)}!` : partida.treino ? 'Treino, sem pontos' : `Trilha ${TRILHAS[atual.trilha]!.nome}`, 1.6); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  function avisar(e: Aviso) {
    const p = partida;
    switch (e.type) {
      case 'volta': case 'pulou': som.play('retry'); palco.reset(); ajustar(); recado(e.type === 'pulou' ? 'Vamos para o próximo trecho' : `Caiu! De volta ao último ponto`, 1.5); return;
      case 'davez': dizer(`Manobra da vez! +500`, 1.8); som.play('medal'); return;
      case 'branch': m.pace = guias.attach(m); recado(`Trilha ${LINES[e.line].name}`, 1.4); return;
      case 'checkpoint': return;
      case 'finish': dizer('Chegou!', 2); break;
      default: break;
    }
    som.play(e);
    if (ALVO && !venceu && p.pontos >= ALVO) { venceu = true; $('falado').textContent = 'Desafio vencido!'; }
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [], venceu = false;
  /** O que as conquistas, as estrelas e as missoes medem. */
  const feitos = () => { const p = partida, c = p.acabou && !p.treino, e = p.treino ? [] : p.saltos; return { chegou: Number(c), manobras: p.treino ? 0 : p.manobras, diferentes: p.treino ? 0 : p.diferentes, limpos: p.treino ? 0 : p.limpos, voo: p.treino ? 0 : Math.floor(p.maiorVoo * 10), davez: p.treino ? 0 : p.daVez, capacete: Number(c && p.cabine), semcair: Number(c && !p.quedas), ventania: Number(c && !p.quedas && p.b.line === 2), combo: e.reduce((n, x) => x.grade === 'sketchy' ? n : Math.max(n, new Set(x.moves.map(y => y.name)).size), 0), nota: c ? Math.floor(p.nota.total) : 0, mortal: Number(e.some(x => x.moves.some(y => y.name === 'backflip' || y.name === 'frontflip'))) }; };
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
    $('titulo').textContent = n ? valor(n) : partida.treino ? 'Fim do treino' : 'Partida encerrada'; $('titulo').className = 'fim'; $('tela').classList.toggle('treinou', partida.treino);
    const p = partida, nota = p.nota, q = p.quedas;
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${META}.` : `Faltou pouco: são mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
      : p.treino ? 'Quando quiser, desça do alto e some pontos!'
      : encerrou ? 'Você encerrou antes da chegada. Os pontos até aqui valem.'
      : `Nota ${nota.total.toFixed(1).replace('.', ',')} dos juízes, em ${relogio(p.tempo)}${q ? ` e com ${q} ${q === 1 ? 'queda' : 'quedas'}` : ', sem cair'}.`;
    $('soma').hidden = p.treino || !n; $('soma').innerHTML = ([['Trilha', nota.line], ['Altura', nota.amplitude], ['Manobras', nota.style], ['Controle', nota.control], ['Ritmo', nota.flow]] as const).map(([x, v]) => `<li>${x}<b>${Math.round(v * 90)}</b></li>`).join('') + `<li>Da vez<b>${p.bonus}</b></li>${q ? `<li>Quedas<b>−${p.desconto}</b></li>` : ''}`;
    // O filme da descida passa atras do resultado, como no original.
    if (p.acabou) { m.film = createReplay(p.descida); m.screen = 'replay'; } m.pace = null;
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde;
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Jogar de novo';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null);
    if (!partida.treino) ranking.oferecer(n); else $('desafiar').hidden = true; mostrarTelas();
  }
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se nao pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() {
    const menu = fase !== 'jogo', fim = menu && naTela(); escolha.hidden = fim;
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; esconderSeta(!menu && !pausado);
    $('dica').textContent = DIA ? `Hoje: trilha ${TRILHAS[atual.trilha]!.nome}. Manobra da vez: ${NOME_DA_MANOBRA[MANOBRAS[atual.manobra]!]}.` : cmd.temControle ? 'RT (R2): pedala. LT (L2): freia. RB (R1): embalo. A B X Y (✕ ○ □ △) no ar: manobras.' : cmd.toque || leve ? 'Segure Pedalar e arraste para virar. No ar, use os botões de manobra.' : 'W A S D: dirigem. Espaço: embalo. No ar, Q E J K L U I: manobras.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { for (const [id, x] of [['musica', musica], ['guia', guia], ['setas', setas], ['balanco', balanco]] as const) $(id).setAttribute('aria-pressed', String(x)); }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; cmd.soltar(); guardarTempo(); m.screen = x ? 'pause' : 'ride'; if (!x) som.unlock(); mostrarTelas(); if (x) { desenhar(0); ouvir(0); } }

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
  $('musica').addEventListener('click', () => { musica = !musica; gravar(`${ID}.musica`, musica ? 'sim' : 'nao'); opcoes(); });
  $('guia').addEventListener('click', () => { guia = !guia; gravar(`${ID}.guia`, guia ? 'sim' : 'nao'); ajustar(); opcoes(); });
  $('setas').addEventListener('click', () => { setas = !setas; gravar(`${ID}.setas`, setas ? 'sim' : 'nao'); ajustar(); opcoes(); });
  $('balanco').addEventListener('click', () => { balanco = !balanco; gravar(`${ID}.balanco`, balanco ? 'sim' : 'nao'); ajustar(); opcoes(); });
  $('refazer').addEventListener('click', () => { if (jogando()) fazer('retry'); });
  $('ver').addEventListener('click', () => { if (jogando()) fazer('camera'); });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); pausar(!pausado); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.unlock(); }, { passive: true });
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
  const aplicar = (n: number) => { m.settings.quality = leve ? (n > 3 ? 'low' : 'balanced') : n < 2 ? 'high' : n < 4 ? 'balanced' : 'low'; palco.resize(NIVEIS[n]!); };
  const nitidez = criarNitidez({ ultimo: NIVEIS.length - 1, inicio: leve ? 0 : 1, aplicar, ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) }); aplicar(nitidez.nivel);
  let habil = 1.2;
  const parado: Comando = { steer: 0, pedal: 0, front: 0, rear: 0, pump: false, shift: 0, roll: 0, grab: '' };
  function mover(dt: number) {
    if (fase === 'abertura') { if (balanco) m.titleTime += dt; return; }
    if (fase !== 'jogo') return;
    if (partida.acabou) { m.screen = 'runout'; if ((chegando += dt) > 1.8) terminar(); return; }
    for (const a of partida.passo(dt, robo ? pilotar(partida, habil) : cmd.ler(partida.b.grounded) ?? parado)) avisar(a);
  }
  /** O som do original le a descida, a camera e a tela. Nada na abertura nem com uma tela por cima. */
  let ouvido: any = null;
  function ouvir(dt: number) { const v = mudo || tutorial.aberto || fase === 'abertura' ? 0 : volumeGeral(); som.update(ouvido ?? palco.frame ?? partida.b, dt, { volume: v * .9 * (fase === 'fim' ? .35 : 1), sound: v > 0, music: musica, camera: m.cam, screen: pausado ? 'pause' : fase === 'fim' ? (m.film && !m.film.paused ? 'replay' : 'results') : m.screen }); }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); if (fase === 'jogo') painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  let visao: any = null;
  function desenhar(dt = 1 / 60) {
    let b: any = partida.b;
    if (visao) { b = visao.b; m.cam = visao.cam; }
    else if (fase === 'jogo' && partida.acabou) b = rollOut(b, chegando);
    else if (m.film && fase === 'fim') { const f = replayView(m.film, balanco ? dt : 0); b = f.b; m.cam = f.view; if (m.film.time >= m.film.duration) m.film.paused = true; if (!balanco && m.film.highlight) m.film.time = m.film.highlight; }
    palco.draw(b, dt); ouvido = palco.frame;
  }
  let ultimo = 0, andando = 0, par = false, junto = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado || tutorial.aberto) return;
    // Na abertura e no resultado, 30 quadros por segundo bastam e poupam a bateria. Parado, nem isso.
    junto += dt; if (fase !== 'jogo' && (par = !par)) return; const passou = junto; junto = 0;
    if (fase === 'fim' && (parou += passou) > 3 && (!m.film || m.film.paused || !balanco)) return;
    desenhar(passou); ouvir(passou);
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
  avancar(1 / 60); await adiantar(palco.renderer, () => desenhar(0)); desenhar(0); contar(1); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar,
    /** Desce sozinho, pelo mesmo caminho de quem joga, sem desenhar. */
    robo(seg: number, h = 1.2) { robo = true; habil = h; for (let n = 0; n < seg * 30 && fase === 'jogo'; n++) { t += 1 / 30; mover(1 / 30); } robo = false; if (fase === 'jogo') painel(); },
    /** Um quadro com o piloto dirigindo, com imagem. */
    quadro(dt: number) { t += dt; robo = true; mover(dt); robo = false; if (fase === 'jogo') painel(); if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; } desenhar(dt); },
    estado: () => ({ fase, pausado, balanco, musica, guia, setas, camera, ...atual, s: partida.b.s, x: partida.b.x, yaw: partida.b.yaw, velocidade: partida.b.speed, noChao: partida.b.grounded, manobraNoAr: partida.b.trick, flip: partida.b.flip, largou: partida.largou, acabou: partida.acabou, pontos: partida.pontos, segundos: partida.tempo, quedas: partida.quedas, daVez: partida.daVez, recorde, tela: m.screen }),
    partida: () => partida, palco, som, m, TRILHAS, ROUPAS, MANOBRAS,
    /** Para as fotos e os testes: outra descida, ja depois de `seg` segundos com o piloto. */
    ir(p: Plano, seg = 0, h = 1.2) { montar(p); fase = 'jogo'; m.screen = 'ride'; ajustar(); habil = h; mostrarTelas(); for (let n = 0; n < seg * 60; n++) partida.passo(1 / 60, pilotar(partida, h)); painel(); desenhar(0); },
    /** Uma camera das do original (helmet, pole, chase, track), ou de lado: { x, s, y }. Sem nada, a da pessoa. */
    foto(o: any = null) { if (!o) { visao = null; ajustar(); } else visao = { cam: o.cam ?? 'track', b: { ...partida.b, director: o.director, hero: o.hero, close: o.close } }; desenhar(0); desenhar(0); },
    filme: () => { m.film = createReplay(partida.descida); return m.film; }, replayView,
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
