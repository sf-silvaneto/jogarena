// Pula-Pula nas Nuvens. Este arquivo liga a partida as pecas comuns da Jogarena: telas, tutorial, pausa, som, ranking, desafio do dia,
// limite de tempo, controle e aviso de erro. Ao trocar o jogo de exemplo pelo seu, mexa primeiro em partida.ts e desenho.ts;
// aqui mudam os recados, a opcao da pausa e o que vai em registrar(). O porque de cada parte esta em docs/guias/padrao-dos-jogos.md.
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { criarDesenhista } from './cena/gl.ts';
import { BICHOS, criarVista } from './cena/vista.ts';
import { LIMITE, Partida, type Aviso } from './partida.ts';
import { PISTAS } from './regras/pistas.ts';
import { criarSom } from './som.ts';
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
const ID = 'pula-pula-nas-nuvens';
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
/** O nome curto, para o botao. */
const CURTAS = ['Sorvete', 'Manga', 'Neon'];
/** A pista e o quanto os obstaculos ja andaram, do dia: iguais para todos. */
const pistaDoDia = (dia: number) => ({ n: dia % PISTAS.length, fase: (dia % 97) / 10 });
const relogio = (s: number) => { const t = Math.ceil(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

function comecar() {
  const calmo = menosMovimento(), tela = $<HTMLCanvasElement>('cena'), desenho = criarDesenhista(tela), vista = criarVista(desenho);
  let musica = ler(`${ID}.musica`) !== 'nao';
  const som = criarSom(comecaMudo(), volumeGeral(), musica);
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, robo = false, t = 0;
  // A pista e o monstrinho escolhidos. No desafio, a pista e a do dia; no convite sem dia, a do amigo.
  const guardado = (nome: string, teto: number, falta = 0) => { const v = Number(ler(`${ID}.${nome}`) ?? falta); return Number.isInteger(v) && v >= 0 && v < teto ? v : falta; };
  let pistaEscolhida = DIA ? pistaDoDia(DIA).n : HASH.has('pista') ? numero('pista', PISTAS.length - 1) : guardado('pista', PISTAS.length), bichoEscolhido = guardado('bicho', BICHOS.length);
  let partida = new Partida(pistaEscolhida, 0, bichoEscolhido);
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0), largura = 1, altura = 1;
  const jogando = () => fase === 'jogo' && !pausado, vibrar = criarVibracao(() => cmd.toque);
  const cmd = criarComandos(jogando, () => partida.pular(), () => { for (const a of (() => { const l: Aviso[] = []; partida.voltar(l); return l; })()) avisar(a); });
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  // --- tamanho e nitidez: comeca nitido, desce um degrau se pesar, sobe quando sobra folga e lembra o que o aparelho aguentou.
  // Em 3D, ponha nos degraus tambem as amostras das bordas e o detalhe do cenario: o detalhe sai antes da nitidez. Ver docs/guias/nitidez-no-celular.md.
  const leve = matchMedia('(hover:none) and (pointer:coarse)').matches;
  const DEGRAUS = [{ pontos: 1.3e6, teto: 2 }, { pontos: 9.5e5, teto: 1.6 }, { pontos: 6.5e5, teto: 1.25 }, { pontos: 4.2e5, teto: 1 }, { pontos: 2.4e5, teto: .8 }];
  const nitidez = criarNitidez({ ultimo: DEGRAUS.length - 1, aplicar: () => medir(), ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) });
  function medir() {
    const l = Math.max(1, document.documentElement.clientWidth), a = Math.max(1, document.documentElement.clientHeight), d = DEGRAUS[nitidez.nivel]!, pontos = d.pontos * (leve ? 1 : 3);
    largura = l; altura = a; desenho.medir(l, a, Math.min(devicePixelRatio || 1, d.teto, Math.sqrt(pontos / (l * a))));
  }
  addEventListener('resize', () => { medir(); if (pausado) desenhar(); }); medir();

  // --- recados
  let recadoAte = 0, falaEm = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  const ordinal = (n: number) => `${n}º`;
  function painel() {
    { const m = missoes.ver(partida.pontos, feitos); if (m) { recado(m, 2.4); $('falado').textContent = m; } }
    const e = partida.eu, lugar = partida.lugar, resta = Math.max(0, LIMITE - Math.max(0, partida.tempo));
    $('pontos').textContent = String(partida.pontos); $('lugar').textContent = `${ordinal(lugar)} de ${partida.corredores.length}`;
    $('resta').textContent = relogio(resta); $('resta').classList.toggle('pouco', resta <= 10); $('caminho').style.width = `${partida.andou * 100}%`;
    $('contagem').textContent = partida.tempo < 0 ? String(Math.ceil(-partida.tempo)) : partida.tempo < .66 ? 'Já!' : '';
    const agora = !!e.chao && partida.tempo - e.pousou < .235 && e.pulo > 0 && !e.chegou;
    $('dica-pulo').textContent = e.chegou ? 'Esperando a turma chegar…' : agora ? 'PULE DE NOVO!' : '';
    // O que so esta desenhado tambem e dito, com pausa entre as frases, para quem usa leitor de tela.
    if (t > falaEm) { falaEm = t + 10; $('falado').textContent = `${valor(partida.pontos)}, ${ordinal(lugar)} lugar, faltam ${Math.ceil(resta)} segundos`; }
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function iniciar() {
    if (naTela()) return;
    const d = DIA ? pistaDoDia(DIA) : { n: pistaEscolhida, fase: 0 };
    partida = new Partida(d.n, d.fase, bichoEscolhido); vista.mirar(partida); vale = DIA === diaDeHoje(); quedasVistas = 0;
    fase = 'jogo'; pausado = false; falaEm = t + 10; cmd.soltar(); mostrarTelas(); som.abrir(); som.pausar(false);
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    recado(ALVO ? `${FACA} ${valor(ALVO)}!` : PISTAS[partida.pista.n]!, 2.6); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  let quedasVistas = 0;
  function avisar(a: Aviso) {
    if (a.tipo === 'contagem') som.tom(a.n ? 480 : 960, .22, 'triangle', .1);
    else if (a.tipo === 'pulo') { som.tom(295 * a.n, .16, 'triangle', .105, 495 * a.n); if (a.n === 3) vibrar(.4, 30); if (a.n > 1) recado(a.n === 2 ? 'Pulo duplo!' : 'Pirueta tripla!', .7); }
    else if (a.tipo === 'pouso') som.tom(175, .076, 'sine', .045, 80);
    else if (a.tipo === 'turbo') { som.tom(480, .24, 'sine', .065, 950); vibrar(.3, 20); }
    else if (a.tipo === 'bandeira') { som.toques([72, 76, 79]); recado(`Bandeira ${a.n} de 3`); vibrar(.4, 25); }
    else if (a.tipo === 'batida') { som.tom(165, .32, 'sawtooth', .045, 49); vibrar(.8, 70); recado('TOIM!', .55); }
    else if (a.tipo === 'queda') { quedasVistas++; som.tom(240, .23, 'triangle', .08, 520); vibrar(.6, 45); recado('De volta à corrida!'); }
    else { som.toques([72, 76, 79, 84, 88, 91]); vibrar(.7, 60); recado(a.lugar === 1 ? 'Você venceu!' : `Chegou em ${a.lugar}º!`, 2); }
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** O que as conquistas, as estrelas e as missoes medem: todo "mede" usado neste jogo precisa estar aqui. */
  const feitos = () => {
    const e = partida.eu, chegou = e.chegou ? 1 : 0;
    return { bandeiras: e.bandeira, chegou, venceu: chegou && partida.lugar === 1 ? 1 : 0, podio: chegou && partida.lugar <= 3 ? 1 : 0, triplos: partida.triplos, turbos: partida.turbos, semqueda: chegou && !quedasVistas ? 1 : 0, rapido: chegou && e.chegou <= 35 ? 1 : 0 };
  };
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
    const e = partida.eu, lugar = partida.lugar;
    $('titulo').textContent = n ? valor(n) : encerrou ? 'Partida encerrada' : 'Quase!'; $('titulo').className = 'fim';
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${META}.` : `Faltou pouco: são mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
      : e.chegou ? `Você chegou em ${lugar}º lugar, em ${e.chegou.toFixed(2).replace('.', ',')} s.`
      : encerrou ? 'Você encerrou antes do fim. Quando quiser, tente de novo!' : `O tempo acabou a ${Math.round(partida.andou * 100)}% do caminho.`;
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde;
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Jogar de novo';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null) + (DIA ? '' : encodeURIComponent(`&pista=${partida.pista.n}`));
    ranking.oferecer(n); mostrarTelas(); if (!e.chegou) som.toques([67, 72]);
  }
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se nao pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() {
    const menu = fase !== 'jogo', fim = menu && naTela();
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('toque').hidden = menu || pausado || !cmd.toque; esconderSeta(!menu && !pausado);
    $('dica').textContent = cmd.temControle ? 'Ande com o analógico e pule com A.' : cmd.toque ? 'Ande com o dedo na esquerda e pule na direita.' : 'Ande com as setas e pule com Espaço.';
    $('escolha').hidden = !menu || !!DIA; escolher();
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { $('musica').setAttribute('aria-pressed', String(musica)); }
  function escolher() {
    $('trocar-bicho').textContent = `${BICHOS[bichoEscolhido]} ›`; $('trocar-bicho').setAttribute('aria-label', `Monstrinho: ${BICHOS[bichoEscolhido]}. Trocar`);
    $('trocar-pista').textContent = `Pista: ${CURTAS[pistaEscolhida]} ›`; $('trocar-pista').setAttribute('aria-label', `Pista: ${PISTAS[pistaEscolhida]}. Trocar`);
  }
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
  $('musica').addEventListener('click', () => { musica = !musica; gravar(`${ID}.musica`, musica ? 'sim' : 'nao'); som.ligarMusica(musica); opcoes(); });
  $('trocar-bicho').addEventListener('click', () => { bichoEscolhido = (bichoEscolhido + 1) % BICHOS.length; gravar(`${ID}.bicho`, String(bichoEscolhido)); som.abrir(); som.tom(400 + bichoEscolhido * 70, .17, 'triangle'); escolher(); });
  $('trocar-pista').addEventListener('click', () => { pistaEscolhida = (pistaEscolhida + 1) % PISTAS.length; gravar(`${ID}.pista`, String(pistaEscolhida)); escolher(); });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); pausar(!pausado); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.abrir(); }, { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && jogando()) { pausar(true); desenhar(); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (jogando()) pausar(true); else som.pausar(true); } else if (pausado) desenhar(); else som.pausar(false); });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; if (jogando()) $('toque').hidden = !cmd.toque; }, true);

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
  function mover(dt: number) {
    if (fase !== 'jogo') return;
    for (const a of partida.passo(dt, robo ? partida.piloto(partida.eu) : cmd.andar())) avisar(a); if (partida.fim) terminar();
  }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); if (fase === 'jogo') painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  let passado = 0;
  function desenhar() {
    const dt = Math.min(.1, Math.max(0, t - passado)); passado = t;
    if (fase === 'abertura') vista.vitrine(t, bichoEscolhido, largura, altura); else vista.corrida(t, dt, partida, largura, altura, calmo);
  }
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado) return;
    som.tocar(fase === 'jogo'); desenhar(); nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.pausar(true); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (ALVO) $('rotulo').textContent = `de ${ALVO}`;
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  avancar(1 / 60); desenhar(); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar,
    /** Joga sozinho, pelo mesmo caminho de quem joga, sem desenhar. */
    robo(seg: number) { robo = true; for (let n = 0; n < seg * 30 && fase === 'jogo'; n++) mover(1 / 30); robo = false; if (fase === 'jogo') painel(); },
    partida: () => partida, pular: () => partida.pular(), andar: () => cmd.andar(),
    /** Para as fotos: a pista da proxima corrida. */
    escolher(n: number) { pistaEscolhida = n; },
    /** Para as fotos: poe a camera em quem joga, sem passeio. */
    mirar() { vista.mirar(partida); },
    /** Para as fotos: os tres do podio, no meio da tela. */
    podio(cor: number, seg: number, centro = true) { vista.vitrine(seg, cor, largura, altura, centro, 2.15, centro ? 0 : 1.25); },
    estado: () => ({ fase, pausado, pontos: partida.pontos, tempo: partida.tempo, andou: partida.andou, x: partida.eu.x, s: partida.eu.s, y: partida.eu.y, pista: partida.pista.n, bicho: bichoEscolhido, lugar: partida.lugar, chegou: partida.eu.chegou, toque: cmd.toque, musica, nivel: nitidez.nivel }),
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  try { comecar(); } catch (e) { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); }
}, 30));
