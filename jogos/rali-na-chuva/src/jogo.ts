// Rali na Chuva, versao modificada do Rainline, de ammosu (MIT). Este arquivo liga a partida as pecas comuns da Jogarena:
// telas, tutorial, pausa, som, ranking, desafio do dia, limite de tempo, controle e aviso de erro. As regras estao em partida.ts, e a imagem, em cena.js.
import './jogo.css';
import { CAMERAS, criarCena, NIVEIS } from './cena.js';
import { criarComandos } from './comandos.ts';
import { estradaDe, LUGARES, Partida, planoDoDia, type Aviso, type Comando, type Nota, type Plano } from './partida.ts';
import { createAudio } from './estrada/audio.js';
import { adiantar } from '../../comum/adiantar.ts';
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
const ID = 'rali-na-chuva' satisfies Jogo;
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
const relogio = (x: number) => `${Math.floor(x / 60)}:${(Math.floor(x * 10) / 10 % 60).toFixed(1).padStart(4, '0')}`;
function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  const calmo = menosMovimento(), leve = matchMedia('(hover:none) and (pointer:coarse)').matches;
  let balanco = ler(`${ID}.balanco`) ? ler(`${ID}.balanco`) === 'sim' : !calmo, ajuda = ler(`${ID}.ajuda`) !== 'nao', voz = ler(`${ID}.voz`) !== 'nao';
  const tela = $<HTMLCanvasElement>('cena'), gl = tela.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('sem WebGL 2');
  const cena: any = criarCena(tela, gl, leve, () => balanco), som: any = createAudio(); let mudo = comecaMudo();
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, robo = false, t = 0, parou = 0;
  // No desafio, o lugar e a estrada sao os do dia. Na partida livre, a pessoa escolhe o lugar, e a estrada muda a cada vez.
  const lido = (nome: string, lista: readonly unknown[], padrao = 0) => { const n = lista.findIndex((_, i) => String(i) === ler(`${ID}.${nome}`)); return n < 0 ? padrao : n; };
  // De lado se ve o carro inteiro, mas em tela em pe sobra pouca estrada: ali, comeca na frente do carro.
  let lugar = lido('lugar', LUGARES), camera = lido('camera', CAMERAS, innerWidth < innerHeight ? 2 : 1); cena.camera = camera;
  const plano = (): Plano => DIA ? planoDoDia(DIA) : { lugar, semente: crypto.getRandomValues(new Uint32Array(1))[0]! % 1e6 };
  let atual = plano(), partida!: Partida, estrada: any, nome = '';
  const montar = (p: Plano) => { const k = `${p.lugar}:${p.semente}`; if (k !== nome) { nome = k; estrada = estradaDe(p); cena.montar(estrada, k); } atual = p; partida = new Partida(p, estrada); partida.troncos = cena.troncos; partida.ajuda = ajuda; cena.grudar(); parou = 0; vezNota = -1; vistas = ''; };
  let vezNota = -1, vistas = '';
  /** A abertura mostra o carro andando sozinho na estrada que vem a seguir. */
  const embalar = () => { partida.largou = true; partida.carro.place(estrada.start + 200); for (let n = 0; n < 60 * 5; n++) partida.carro.step(1 / 60, { steer: 0, gas: 0, brake: 0, hand: 0, hold: true }, null); for (let n = 0; n < 60 * 4; n++) partida.passo(1 / 60, null, .7); };
  const vitrine = () => { montar(plano()); embalar(); };
  vitrine();
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const jogando = () => fase === 'jogo' && !pausado && !partida.acabou, cmd = criarComandos(jogando), vibrar = criarVibracao(() => cmd.toque);
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  addEventListener('resize', () => { cena.medir(); if (pausado) desenhar(); });
  // Sem a placa de video nao ha o que mostrar. Quando ela volta, a pagina recomeca, com o que ja foi feito guardado.
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); pausar(true); }); tela.addEventListener('webglcontextrestored', () => { guardarNoMeio(); location.reload(); });

  // --- escolha do lugar (so na partida livre) e da camera, na abertura
  const escolha = document.createElement('div'); escolha.id = 'escolha';
  function seletor(nome: string, rotulo: string, total: number, ver: () => [string, string], ir: (passo: number) => void) {
    const d = document.createElement('div'); d.id = nome; d.setAttribute('role', 'group'); d.setAttribute('aria-label', rotulo);
    const b = (diz: string, traco: string) => `<button type="button" aria-label="${diz}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${traco}"/></svg></button>`;
    d.innerHTML = `${b(`${rotulo} anterior`, 'M15 4l-8 8 8 8')}<p role="status"><strong></strong><span></span></p>${b(`${rotulo} seguinte`, 'M9 4l8 8-8 8')}`;
    const mostrar = () => { const [a, c] = ver(); d.querySelector('strong')!.textContent = a; d.querySelector('span')!.textContent = c; };
    d.querySelectorAll('button').forEach((q, i) => q.addEventListener('click', () => { ir(i ? 1 : -1); mostrar(); olhar(1 / 60); desenhar(); })); mostrar(); escolha.append(d); return total;
  }
  if (!DIA) seletor('lugar', 'Lugar', LUGARES.length, () => { const { nome, jeito } = LUGARES[lugar]!; return [nome, jeito[0]!.toUpperCase() + jeito.slice(1)]; }, n => { lugar = (lugar + n + LUGARES.length) % LUGARES.length; gravar(`${ID}.lugar`, String(lugar)); vitrine(); });
  /** No volante, o painel do carro ja mostra a velocidade. */
  const painelDoCarro = () => { $('kmh').parentElement!.hidden = camera === 1; }; painelDoCarro();
  const outraCamera = (n: number) => { camera = (camera + n + CAMERAS.length) % CAMERAS.length; cena.camera = camera; painelDoCarro(); gravar(`${ID}.camera`, String(camera)); };
  seletor('camera', 'Câmera', CAMERAS.length, () => { const { nome, jeito } = CAMERAS[camera]!; return [nome, jeito[0]!.toUpperCase() + jeito.slice(1)]; }, outraCamera);
  $('jogar').before(escolha);

  // --- recados
  let recadoAte = 0, falaEm = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  let ensinou = 0;
  const por = (id: string, texto: string) => { const e = $(id); if (e.textContent !== texto) e.textContent = texto; };
  function painel() {
    { const m = missoes.ver(partida.pontos, feitos); if (m) { venceu ||= m.startsWith('Desafio'); recado(m, 2.4); $('falado').textContent = m; } }
    por('tempo', relogio(partida.tempo)); por('pontos', String(partida.pontos)); por('kmh', String(partida.kmh)); $('carrinho').style.bottom = `${partida.caminho * 100}%`;
    copiloto(); ensinar();
  }
  // --- copiloto: mostra as tres proximas curvas e diz a primeira em voz alta
  const JEITO = ['', '', 'muito fechada', 'fechada', 'média', 'aberta', 'leve'], frase = (n: Nota) => n.crest ? 'Lombada' : `${n.dir > 0 ? 'Esquerda' : 'Direita'} ${JEITO[n.sev]}${n.long ? ' e longa' : ''}`, curta = (n: Nota) => n.crest ? 'Lombada' : JEITO[n.sev]![0]!.toUpperCase() + JEITO[n.sev]!.slice(1);
  function seta(n: Nota) {
    if (n.crest) return '<svg viewBox="0 0 60 60"><path d="M6 44Q30 6 54 44"/></svg>'; const a = [0, 0, 105, 80, 58, 38, 20][n.sev]! * Math.PI / 180, s = n.dir > 0 ? -1 : 1, R = 26 / Math.max(a, .5) * .75, x0 = 30 - s * (n.sev < 4 ? 12 : 6), l: [number, number][] = []; for (let i = 0; i <= 10; i++) { const b = a * i / 10; l.push([x0 + s * R * (1 - Math.cos(b)), 40 - R * Math.sin(b)]); }
    const e = l[10]!, X = e[0] + s * Math.sin(a) * 14, Y = e[1] - Math.cos(a) * 14, h = (o: number) => `${X + s * Math.sin(a + o) * -11},${Y + Math.cos(a + o) * 11}`; return `<svg viewBox="0 0 60 60"><path d="M${x0} 55L${l.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}L${X} ${Y}M${h(.7)}L${X} ${Y}L${h(-.7)}"/></svg>`;
  }
  function copiloto() {
    const c = partida.carro, l = partida.notas, i = l.findIndex(n => c.s <= (n.crest ? n.s : n.s + (n.end - n.s) * .55)), lista = i < 0 || partida.acabou ? [] : l.slice(i, i + 3).filter(n => n.s - c.s < 330), falta = (n: Nota) => Math.round(Math.max(0, n.s - c.s) / 10) * 10;
    const html = lista.map(n => `<li${n.sev && n.sev <= 3 && falta(n) < 90 ? ' class="forte"' : ''}>${seta(n)}${curta(n)}<small>${falta(n) ? falta(n) + ' m' : 'agora'}</small></li>`).join(''); if (html !== vistas) $('notas').innerHTML = vistas = html;
    const k = Math.max(vezNota + 1, i), n = i < 0 ? undefined : l[k]; if (n && partida.andando && n.s - c.s < Math.max(55, c.speed * 3.4)) { vezNota = k; let f = frase(n); const m = l[k + 1]; if (m && m.s - n.end < 42) { f += ', depois ' + frase(m).toLowerCase(); vezNota = k + 1; } som.say(f); }
  }
  const dizer = (f: string, seg = 1.1) => { recado(f, seg); if (t > falaEm) { falaEm = t + 3; $('falado').textContent = f; } };
  /** Nos primeiros segundos, o que fazer, um recado por vez. */
  function ensinar() {
    if (partida.acabou || !partida.andando) return;
    if (ensinou === 0 && partida.tempo > 3) { ensinou = 1; dizer('A seta no alto mostra a próxima curva.', 2.8); } else if (ensinou === 1 && partida.tempo > 14) { ensinou = 2; if (partida.saidas) dizer(`Freie antes da curva: ${cmd.temControle ? 'LT' : cmd.toque ? 'botão Frear' : 'seta para baixo'}.`, 2.8); }
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function iniciar() {
    if (naTela()) return;
    // A primeira partida livre usa a estrada que ja esta na tela. As outras trocam de estrada.
    if (fase === 'abertura') montar(atual); else montar(plano()); vale = DIA === diaDeHoje(); venceu = false; ensinou = 0;
    fase = 'jogo'; pausado = false; falaEm = t + 3; cmd.soltar(); mostrarTelas(); som.start(); som.pause(false); ouvir(0);
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    recado(ALVO ? `${FACA} ${valor(ALVO)}!` : 'Prepare-se!', .5); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  function avisar(a: Aviso) {
    const p = partida;
    switch (a) {
      case 'conta': recado(String(Math.ceil(p.falta)), .9); som.beep(440, .14); break;
      case 'largou': recado('Já!', .8); som.beep(880, .45); break;
      case 'curva': recado(p.seguidas >= 5 && p.seguidas % 5 === 0 ? `${p.seguidas} curvas limpas seguidas!` : `Curva limpa: +${p.ultimo}`, 1); break;
      case 'saiu': recado('Saiu da estrada!', .9); vibrar(.4, 60); break;
      case 'bateu': cena.bater(p.carro.hit / 8); vibrar(Math.max(.4, Math.min(1, p.carro.hit / 8)), 80); recado('Opa!', .8); break;
      case 'salto': cena.bater(p.carro.land / 9); vibrar(Math.max(.25, Math.min(.8, p.carro.land / 9)), 45); break;
      case 'preso': dizer(cmd.toque || cmd.temControle ? 'Já vamos voltar para a estrada.' : 'Aperte R para voltar à estrada.', 1.8); break;
      case 'voltou': cena.grudar(); recado('De volta à estrada: +3 segundos', 1.8); break;
      case 'metade': dizer('Metade do caminho!', 1.4); break;
      case 'contramao': dizer('Vire! É para o outro lado.', 2); break;
      case 'chegou': recado(`Chegou em ${relogio(p.tempo)}!`, 3); $('falado').textContent = 'Você chegou.'; som.beep(880, .5); break;
      case 'tempo': recado('O tempo acabou!', 2.4); break;
      default: break;
    }
    if (ALVO && !venceu && partida.pontos >= ALVO && !partida.acabou) { venceu = true; recado('Desafio vencido! Continue!', 2.2); $('falado').textContent = 'Desafio vencido!'; }
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let semAjuda = false, ganhas: string[] = [], venceu = false;
  /** O que as conquistas, as estrelas e as missoes medem. */
  const feitos = () => { const p = partida; return { chegou: Number(p.chegou), curvas: p.limpas, seguidas: p.melhor, rapido: Math.floor(p.rapido), semajuda: semAjuda ? p.limpas : 0, noite: Number(p.chegou && p.plano.lugar === 2 && !p.voltas), perfeita: Number(p.chegou && p.limpas === p.totalDeCurvas), semsair: Number(p.chegou && !p.voltas), ritmo: p.chegou ? Math.max(0, Math.round((2 - p.tempo / p.referencia) * 100)) : 0 }; };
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
      : encerrou ? 'Você encerrou antes da hora. Quando quiser, tente de novo!' : partida.chegou ? `Você chegou em ${relogio(partida.tempo)}, com ${partida.limpas} de ${partida.totalDeCurvas} curvas limpas.` : 'O tempo acabou antes da chegada. Tente de novo!';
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
    $('dica').textContent = DIA ? `Hoje: ${LUGARES[atual.lugar]!.nome}, ${LUGARES[atual.lugar]!.jeito}.` : cmd.temControle ? 'Analógico esquerdo: vira. RT (R2): acelera. LT (L2): freia. Y (△): volta à estrada.' : cmd.toque ? 'O carro acelera sozinho. Arraste à esquerda para virar.' : 'Setas: dirigem. Espaço: freio de mão. R: volta à estrada.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { for (const [id, x] of [['ajuda', ajuda], ['voz', voz], ['balanco', balanco]] as const) $(id).setAttribute('aria-pressed', String(x)); }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; cmd.soltar(); guardarTempo(); ouvir(0); if (!x) { som.start(); som.pause(false); } mostrarTelas(); }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return mudo; }, ajustar(m) { mudo = m; if (jogando()) som.start(); ouvir(0); } });
  $('ajuda').addEventListener('click', () => { ajuda = partida.ajuda = !ajuda; semAjuda = false; gravar(`${ID}.ajuda`, ajuda ? 'sim' : 'nao'); opcoes(); });
  $('voz').addEventListener('click', () => { voz = som.voiceOn = !voz; gravar(`${ID}.voz`, voz ? 'sim' : 'nao'); if (!voz) som.hush(); opcoes(); }); som.voiceOn = voz;
  $('balanco').addEventListener('click', () => { balanco = !balanco; gravar(`${ID}.balanco`, balanco ? 'sim' : 'nao'); opcoes(); desenhar(); });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); pausar(!pausado); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.start(); }, { passive: true });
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
    if (fase === 'abertura') { if (balanco) { partida.passo(dt, null, .7); if (partida.carro.s > estrada.finish - 80) { montar(atual); embalar(); } } return; }
    if (partida.acabou) { partida.passo(dt, null); if (fase === 'jogo' && (parou += dt) > 3) terminar(); return; }
    if (fase !== 'jogo') return;
    comando = robo ? null : cmd.ler(); for (const a of partida.passo(dt, comando)) avisar(a); if (!partida.largou) semAjuda = !ajuda; else if (ajuda) semAjuda = false;
  }
  let comando: Comando | null = null;
  const olhar = (dt: number) => { if (cmd.trocou() && fase === 'jogo') { outraCamera(1); recado(CAMERAS[camera]!.nome, 1); } cena.olhar(dt, partida.carro); };
  /** Motor, chuva, pneus e a voz do copiloto. Nada na abertura nem na pausa. */
  function ouvir(dt: number) {
    const calado = mudo || pausado || tutorial.aberto || fase === 'abertura'; som.volume(calado ? 0 : volumeGeral()); if (dt && !calado) som.update(partida.carro, estrada.st.rain, cena.velLimpador, fase === 'jogo', dt);
  }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); olhar(dt); if (fase === 'jogo') painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  function desenhar() { cena.desenhar(); }
  let ultimo = 0, andando = 0, par = false;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado || tutorial.aberto) return;
    // Na abertura e no resultado, 30 quadros por segundo bastam e poupam a bateria.
    if (fase !== 'jogo' && (par = !par)) return; desenhar(); ouvir(dt);
    // Aparelho que nao acompanha perde nitidez e sombra, um degrau por vez, em vez de engasgar.
    nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.volume(0); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe a carta ${cartaDoDia(DIA).nome}.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (ALVO) $('rotulo').textContent = `de ${ALVO}`;
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  avancar(1 / 60); await adiantar(cena.renderer, desenhar); desenhar(); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar,
    /** Corre sozinho, pelo mesmo caminho de quem joga, sem desenhar. */
    robo(seg: number) { robo = true; for (let n = 0; n < seg * 30 && fase === 'jogo'; n++) { t += 1 / 30; mover(1 / 30); } robo = false; olhar(1 / 30); if (fase === 'jogo') painel(); },
    /** Um quadro com o piloto dirigindo, com imagem. */
    quadro(dt: number) { t += dt; robo = true; mover(dt); robo = false; olhar(dt); if (fase === 'jogo') painel(); if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; } desenhar(); },
    estado: () => { const k = partida.carro; return { fase, pausado, balanco, ajuda, voz, camera, ...atual, s: k.s, d: k.d, rumo: k.psi, velocidade: k.u, deslize: k.slip, caminho: partida.caminho, andando: partida.andando, acabou: partida.acabou, segundos: partida.tempo, referencia: partida.referencia, pontos: partida.pontos, limpas: partida.limpas, total: partida.totalDeCurvas, voltas: partida.voltas, saidas: partida.saidas, batidas: partida.batidas, ...feitos(), chegou: partida.chegou }; },
    partida: () => partida, cena, LUGARES,
    /** Para as fotos e os testes: outra etapa, ja depois de `seg` segundos com o piloto. */
    ir(p: Plano, seg = 0) { montar(p); fase = 'jogo'; mostrarTelas(); partida.largou = true; for (let n = 0; n < seg * 60; n++) partida.passo(1 / 60, null); cena.grudar(); olhar(1 / 60); painel(); },
    /** Muda o recorte da imagem (dx, dy e zoom, em partes da tela) e desenha. `filmar`: ver cena.js. */
    foto(dx = 0, dy = 0, zoom = 1, filmar?: number[]) { cena.filmar(filmar ?? null); cena.enquadrar({ dx, dy, zoom }); cena.olhar(1 / 60, partida.carro); cena.desenhar(); },
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
