// Kart dos Bichos, versao modificada do Turbo Kart Rally, da BridgeMind (MIT). Este arquivo liga a partida as pecas comuns da Jogarena:
// telas, tutorial, pausa, som, ranking, desafio do dia, limite de tempo, controle e aviso de erro. As regras estao em partida.ts, e a imagem, em cena.js.
import './jogo.css';
import { criarCena, NIVEIS } from './cena.js';
import { criarComandos } from './comandos.ts';
import { DESENHOS } from './desenhos.ts';
import { BICHOS, CEUS, Partida, PERCURSOS, planoDoDia, RIVAIS, VOLTAS, type Aviso, type Comando, type Plano } from './partida.ts';
import { AudioEngine } from './pista/audio.js';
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
const ID = 'kart-dos-bichos' satisfies Jogo;
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

async function comecar() {
  const calmo = menosMovimento(), leve = matchMedia('(hover:none) and (pointer:coarse)').matches;
  let musica = ler(`${ID}.musica`) !== 'nao'; let balanco = ler(`${ID}.balanco`) ? ler(`${ID}.balanco`) === 'sim' : !calmo;
  const tela = $<HTMLCanvasElement>('cena'), gl = tela.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('sem WebGL 2');
  const cena: any = criarCena(tela, gl, leve, () => balanco), som: any = new AudioEngine(); som.setMusicOn(musica); let mudo = comecaMudo();
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, robo = false, t = 0, parou = 0;
  // No desafio, o percurso, a hora e o bicho sao os do dia. Na partida livre, a pessoa escolhe; a hora se reveza e os rivais mudam a cada vez.
  const lido = (nome: string, lista: readonly unknown[]) => Math.max(0, lista.findIndex((_, i) => String(i) === ler(`${ID}.${nome}`)));
  let bicho = lido('bicho', BICHOS), percurso = lido('percurso', PERCURSOS), vezes = 0;
  const sorteio = () => crypto.getRandomValues(new Uint32Array(1))[0]! % 1e6, plano = (): Plano => DIA ? planoDoDia(DIA) : { percurso, ceu: vezes % CEUS.length, bicho, semente: sorteio() };
  let atual = plano(), partida!: Partida;
  const montar = (p: Plano) => { partida?.desmontar(); atual = p; partida = new Partida(cena.cena, cena.percurso(p.percurso, CEUS[p.ceu]!.id), p); cena.grudar(partida.eu); parou = 0; };
  const outra = () => montar(plano());
  /** A abertura mostra a corrida ja no embalo, com o bicho escolhido em destaque. */
  const vitrine = () => { outra(); partida.soltarTodos(); for (let n = 0; n < 60 * 5; n++) partida.passo(1 / 60, null); };
  vitrine();
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const jogando = () => fase === 'jogo' && !pausado && !partida.acabou, cmd = criarComandos(jogando);
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  addEventListener('resize', () => { cena.medir(); if (pausado) desenhar(); });
  // Sem a placa de video nao ha o que mostrar. Quando ela volta, a pagina recomeca, com o que ja foi feito guardado.
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); pausar(true); }); tela.addEventListener('webglcontextrestored', () => { guardarNoMeio(); location.reload(); });

  // --- escolha do bicho e do percurso na abertura, so na partida livre
  const escolha = document.createElement('div'); escolha.id = 'escolha';
  function seletor(nome: string, rotulo: string, total: number, ver: () => [string, string], ir: (passo: number) => void) {
    const d = document.createElement('div'); d.id = nome; d.setAttribute('role', 'group'); d.setAttribute('aria-label', rotulo);
    const b = (diz: string, traco: string) => `<button type="button" aria-label="${diz}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${traco}"/></svg></button>`;
    d.innerHTML = `${b(`${rotulo} anterior`, 'M15 4l-8 8 8 8')}<p role="status"><strong></strong><span></span></p>${b(`Próximo ${rotulo.toLowerCase()}`, 'M9 4l8 8-8 8')}`;
    const mostrar = () => { const [a, c] = ver(); d.querySelector('strong')!.textContent = a; d.querySelector('span')!.textContent = c; };
    d.querySelectorAll('button').forEach((q, i) => q.addEventListener('click', () => { ir(i ? 1 : -1); mostrar(); if (fase === 'abertura') { vitrine(); olhar(0); } desenhar(); })); mostrar(); escolha.append(d); return total;
  }
  const PONTO = ['', 'baixa', 'baixa', 'média', 'alta', 'alta'];
  seletor('bicho', 'Bicho', BICHOS.length, () => { const { name, stats } = BICHOS[bicho]!; return [name, `Velocidade ${PONTO[stats.speed]}, curva ${PONTO[stats.handling]}`]; }, n => { bicho = (bicho + n + BICHOS.length) % BICHOS.length; gravar(`${ID}.bicho`, String(bicho)); });
  seletor('percurso', 'Percurso', PERCURSOS.length, () => { const { nome, jeito } = PERCURSOS[percurso]!; return [nome, jeito[0]!.toUpperCase() + jeito.slice(1)]; }, n => { percurso = (percurso + n + PERCURSOS.length) % PERCURSOS.length; gravar(`${ID}.percurso`, String(percurso)); });
  if (!DIA) $('jogar').before(escolha);

  // --- recados
  let recadoAte = 0, falaEm = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  let vistos = '', ensinou = 0; const mapa = $<HTMLCanvasElement>('mapa'), tinta = mapa.getContext('2d')!;
  const por = (id: string, texto: string) => { const e = $(id); if (e.textContent !== texto) e.textContent = texto; };
  function painel() {
    { const m = missoes.ver(partida.pontos, feitos); if (m) { venceu ||= m.startsWith('Desafio'); recado(m, 2.4); $('falado').textContent = m; } }
    por('lugar', `${partida.colocacao}º`); por('pontos', String(partida.pontos)); por('volta', String(partida.volta)); por('kmh', String(Math.round(Math.abs(partida.eu.speed) * 2.6)));
    const o = partida.objeto, chave = `${o.id}${o.quantos}${o.girando}`; if (chave !== vistos) { vistos = chave; for (const id of ['objeto', 'usar-desenho']) $(id).innerHTML = o.id ? DESENHOS[o.id]! + (o.quantos > 1 && !o.girando ? `<i>${o.quantos}</i>` : '') : ''; $('objeto').classList.toggle('girando', o.girando); $('usar').classList.toggle('tem', !!o.id && !o.girando); }
    desenharMapa(); ensinar();
  }
  /** O percurso em miniatura, com a pessoa em amarelo e os rivais em branco. */
  function desenharMapa() {
    const { points, bounds } = cena.pista.minimap, n = mapa.width, m = 14, k = (n - 2 * m) / Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ), cx = (bounds.minX + bounds.maxX) / 2, cz = (bounds.minZ + bounds.maxZ) / 2;
    const x = (v: number) => n / 2 - (v - cx) * k, y = (v: number) => n / 2 - (v - cz) * k; tinta.clearRect(0, 0, n, n); tinta.lineJoin = 'round'; tinta.beginPath(); points.forEach((p: any, i: number) => { if (i) tinta.lineTo(x(p.x), y(p.z)); else tinta.moveTo(x(p.x), y(p.z)); }); tinta.closePath();
    tinta.strokeStyle = '#0d0a1499'; tinta.lineWidth = 15; tinta.stroke(); tinta.strokeStyle = '#ffffffb8'; tinta.lineWidth = 7; tinta.stroke();
    for (const q of [...partida.karts].reverse()) { const eu = q === partida.eu; tinta.beginPath(); tinta.arc(x(q.position.x), y(q.position.z), eu ? 11 : 7, 0, 7); tinta.fillStyle = eu ? '#ffc933' : '#fff'; tinta.fill(); tinta.lineWidth = 3; tinta.strokeStyle = '#0d0a14'; tinta.stroke(); }
  }
  const dizer = (f: string, seg = 1.1) => { recado(f, seg); if (t > falaEm) { falaEm = t + 3; $('falado').textContent = f; } };
  /** Nos primeiros segundos, o que fazer, um recado por vez. */
  function ensinar() {
    if (partida.acabou || !partida.andando) return; const [derrapa, usa] = cmd.temControle ? ['RB', 'X'] : cmd.toque ? ['Derrapar', 'o objeto'] : ['Espaço', 'E'];
    if (ensinou === 0 && partida.tempo > 5) { ensinou = 1; if (!partida.turbos) dizer(`Na curva, segure ${derrapa} e solte: turbo!`, 2.8); } else if (ensinou === 1 && partida.caixas && partida.objeto.id && !partida.objeto.girando) { ensinou = 2; if (!partida.usados) dizer(`Toque em ${usa} para usar!`.replace(/Toque em (E|X) /, 'Aperte $1 '), 2.2); }
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function iniciar() {
    if (naTela()) return;
    // Na partida livre, cada corrida tem outra hora do dia e outros rivais.
    if (!DIA && fase !== 'abertura') vezes++; outra(); vale = DIA === diaDeHoje(); venceu = false; ensinou = roxos = 0;
    fase = 'jogo'; pausado = false; falaEm = t + 3; cmd.soltar(); mostrarTelas(); som.unlock(); som.playMusic('race'); ouvir(0);
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    partida.largar(); recado(ALVO ? `${FACA} ${valor(ALVO)}!` : 'Prepare-se!', .5); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  function avisar(a: Aviso) {
    const p = partida;
    switch (a) {
      case 'conta': recado(String(p.conta), .9); break;
      case 'largou': recado('Já!', .8); break;
      case 'largada': recado('Largada perfeita!', 1.1); break;
      case 'turbo': if (p.eu.driftLevel === 3 || p.roxos) { if (p.roxos !== roxos) { roxos = p.roxos; recado('Superturbo!', .9); } } break;
      case 'objeto': recado(p.ultimo, .9); break;
      case 'acertou': dizer(`Acertou: ${p.ultimo}!`); break;
      case 'levou': recado('Opa!', .8); break;
      case 'passou': if (p.colocacao === 1) dizer('Você está na frente!', 1.4); break;
      case 'volta': recado(p.volta === VOLTAS ? 'Última volta!' : `Volta ${p.volta}`, 1.8); $('falado').textContent = 'Última volta'; break;
      case 'contramao': dizer('Vire! É para o outro lado.', 2); break;
      case 'chegou': recado(p.lugar === 1 ? 'Você venceu!' : `Chegou em ${p.lugar}º!`, 3); $('falado').textContent = `Você chegou em ${p.lugar}º lugar.`; break;
      case 'tempo': recado('O tempo acabou!', 2.4); break;
      default: break;
    }
    if (ALVO && !venceu && partida.pontos >= ALVO && !partida.acabou) { venceu = true; recado('Desafio vencido! Continue!', 2.2); $('falado').textContent = 'Desafio vencido!'; }
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [], venceu = false, roxos = 0;
  /** O que as conquistas, as estrelas e as missoes medem. */
  const feitos = () => ({ rivais: partida.vencidos, vitoria: Number(partida.vencidos === RIVAIS), turbos: partida.turbos, superturbos: partida.roxos, acertos: partida.acertos, largada: Number(partida.largada), ileso: Number(partida.vencidos === RIVAIS && !partida.batidas), semajuda: Number(partida.vencidos === RIVAIS && !partida.usados && !partida.batidas), folga: partida.vencidos === RIVAIS ? Math.floor(partida.folga) : 0 });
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
      : encerrou ? 'Você encerrou antes da hora. Quando quiser, tente de novo!' : partida.chegou ? `Você chegou em ${partida.lugar}º de ${RIVAIS + 1}, com ${partida.turbos} ${partida.turbos === 1 ? 'turbo' : 'turbos'} de derrapagem.` : 'O tempo acabou antes da chegada. Tente de novo!';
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
    $('dica').textContent = DIA ? `Hoje: ${BICHOS[atual.bicho]!.name}, ${PERCURSOS[atual.percurso]!.nome}, ${CEUS[atual.ceu]!.nome}.` : cmd.temControle ? 'Analógico esquerdo: vira. A (✕): acelera. RB (R1): derrapa. X (□): usa o objeto.' : cmd.toque ? 'O carro acelera sozinho. Arraste à esquerda para virar.' : 'Setas: dirigem. Espaço: derrapa. E: usa o objeto.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { $('musica').setAttribute('aria-pressed', String(musica)); $('balanco').setAttribute('aria-pressed', String(balanco)); }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; cmd.soltar(); guardarTempo(); ouvir(0); if (!x) som.unlock(); mostrarTelas(); }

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
  $('musica').addEventListener('click', () => { musica = !musica; gravar(`${ID}.musica`, musica ? 'sim' : 'nao'); som.setMusicOn(musica); opcoes(); });
  $('balanco').addEventListener('click', () => { balanco = !balanco; gravar(`${ID}.balanco`, balanco ? 'sim' : 'nao'); opcoes(); desenhar(); });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); pausar(!pausado); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.unlock(); }, { passive: true });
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
    if (fase === 'abertura') { if (balanco) partida.passo(dt, null); return; }
    if (partida.acabou) { if (fase === 'jogo' || balanco) partida.passo(dt, null); if (fase === 'jogo' && (parou += dt) > 3.2) terminar(); return; }
    if (fase !== 'jogo') return;
    comando = robo ? null : cmd.ler(); const avisos = partida.passo(dt, comando); for (const a of avisos) avisar(a);
  }
  let comando: Comando | null = null;
  const olhar = (dt: number) => { cena.andar(dt, t, partida.karts); cena.olhar(dt, partida.eu, fase === 'abertura' ? 'vitrine' : partida.acabou ? 'finish' : partida.andando ? 'race' : 'countdown', !!comando?.atras); };
  /** Motor, pneus e musica. Nada na abertura nem na pausa. */
  function ouvir(dt: number) {
    som.setVolume(mudo || pausado || tutorial.aberto || fase === 'abertura' ? 0 : volumeGeral() * .8); som.setGameplayActive(fase === 'jogo' && !partida.acabou); som.setPaused(fase !== 'jogo' || pausado); if (dt) som.update(dt, { player: partida.eu, karts: partida.karts, camera: cena.camera });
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
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.setVolume(0); som.stopMusic(); }); };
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
    estado: () => { const k = partida.eu; return { fase, pausado, balanco, musica, ...atual, x: k.position.x, z: k.position.z, rumo: k.heading, velocidade: k.speed, derrapando: k.drifting, objeto: k.item, lugar: partida.colocacao, volta: partida.volta, caminho: partida.caminho, andando: partida.andando, acabou: partida.acabou, chegou: partida.chegou, segundos: partida.tempo, pontos: partida.pontos, estilo: partida.estilo, passou: partida.passou, batidas: partida.batidas, caixas: partida.caixas, usados: partida.usados, ...feitos() }; },
    partida: () => partida, cena, PERCURSOS, BICHOS,
    /** Para as fotos e os testes: outra corrida, ja depois de `seg` segundos com o piloto. */
    ir(p: Plano, seg = 0) { montar(p); fase = 'jogo'; mostrarTelas(); partida.soltarTodos(); for (let n = 0; n < seg * 60; n++) partida.passo(1 / 60, null); cena.grudar(partida.eu); olhar(1 / 60); painel(); },
    /** Muda o recorte da imagem (dx, dy e zoom, em partes da tela) e desenha. `filmar`: ver cena.js. */
    foto(dx = 0, dy = 0, zoom = 1, filmar?: number[]) { if (filmar) cena.filmar(partida.eu, ...filmar); cena.enquadrar({ dx, dy, zoom }); cena.desenhar(); },
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
