// Vida na Ilha. Liga o motor da ilha (ilha/ilha.js) as pecas comuns da Jogarena: telas, tutorial, pausa, som, ranking, desafio, limite de tempo e controle.
// Sao dois modos. A gincana dura 3 minutos em uma ilha igual para todos: vale recorde, desafio e ranking. A ilha da pessoa segue o relogio de verdade, fica guardada e nao tem fim.
import './ilha/ilha.css';
import './jogo.css';
import { criarComandos } from './comandos.ts';
import * as ilha from './ilha/ilha.js';
import { DURACAO, Partida, TEMAS, quandoE, sortear, type Achado, type Tipo } from './partida.ts';
import { colorir, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar, type Jogo } from '../../comum/album.ts';
import { esconderAvisoDoTempo, mostrarAvisoDoTempo, OUTRO_DIA } from '../../comum/aviso-de-tempo.ts';
import { REGRAS } from '../../cadastro.ts';
import { contarJogada } from '../../comum/contar.ts';
import { vigiarQueda } from '../../comum/controle-caiu.ts';
import { pararComAviso, protegerQuadro } from '../../comum/erro-no-meio.ts';
import { esconderSeta, encerrarComCerteza, linhaDaMeta, mostrarEstado, setasNasTelas } from '../../comum/menu-de-pausa.ts';
import { criarNitidez } from '../../comum/nitidez.ts';
import { criarMissoes } from '../../comum/missoes.ts';
import { criarRanking } from '../../comum/ranking.ts';
import { comecaMudo, ligarSom, passoNoVolume, volumeGeral } from '../../comum/som-geral.ts';
import { avisoDoTempo, contarTempo, fraseDoTempo, gravar, guardarTempo, jogouHoje, ler, maisTempo, podePedirMais, tempoAcabou } from '../../comum/tempo.ts';
import { criarTutorial } from '../../comum/tutorial.ts';

/** O mesmo da pasta, do endereco e do que fica guardado. O tipo so conhece os jogos prontos; por isso a volta por string. */
const ID = 'vida-na-ilha' as string as Exclude<Jogo, 'defenda-o-fogo'>;
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
const relogio = (s: number) => { const t = Math.ceil(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

function comecar() {
  // Enquanto o jogo esta aberto, o site nao troca o salvo por baixo (site/src/mundos-na-conta.ts).
  void navigator.locks?.request('jogarena.vida-na-ilha', { mode: 'shared' }, () => new Promise(() => {}));
  let mudo = comecaMudo();
  // O motor usa o Math.random dele por ACASO; na gincana, o sorteio tem semente. O volume da Jogarena passa por cima da musica e dos efeitos da ilha.
  const som = { get mudo() { return mudo; }, ajustar(m: boolean) { mudo = m; som.acertar(); }, acertar() { ilha.volume(mudo ? 0 : volumeGeral(), fase !== 'jogo' || pausado || document.hidden); } };
  if (ler(`${ID}.musica`) === 'nao') ilha.musica(false);
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, t = 0;
  /** Gincana: 3 minutos valendo ponto. Senao, e a ilha da pessoa. */
  let partida = new Partida(0), gincana = !!(DIA || META), criando = false, proximoSalvo = 0;
  let modo = ler(`${ID}.modo`) === 'gincana' || TESTE && HASH.has('gincana') ? 1 : 0, recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const jogando = () => fase === 'jogo' && !pausado, cmd = criarComandos();
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  // --- tamanho e nitidez: comeca nitido, desce um degrau se pesar, sobe quando sobra folga e lembra o que o aparelho aguentou.
  const leve = matchMedia('(hover:none) and (pointer:coarse)').matches;
  const DEGRAUS = [{ pontos: 1.3e6, teto: 2 }, { pontos: 9.5e5, teto: 1.6 }, { pontos: 6.5e5, teto: 1.25 }, { pontos: 4.2e5, teto: 1 }, { pontos: 2.4e5, teto: .8 }];
  const nitidez = criarNitidez({ ultimo: DEGRAUS.length - 1, aplicar: () => medir(), ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) });
  function medir() {
    const l = Math.max(1, innerWidth), a = Math.max(1, innerHeight), d = DEGRAUS[nitidez.nivel]!, pontos = d.pontos * (leve ? 1 : 3);
    ilha.medir(Math.min(devicePixelRatio || 1, d.teto, Math.sqrt(pontos / (l * a))));
  }
  addEventListener('resize', medir);

  // --- recados
  let recadoAte = 0, falaEm = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  const por = (id: string, texto: string) => { const e = $(id); if (e.textContent !== texto) e.textContent = texto; };
  function painel() {
    { const m = missoes.ver(gincana ? partida.pontos : 0, feitos); if (m) { recado(m, 2.4); $('falado').textContent = m; } }
    if (!gincana) return;
    por('pontos', partida.pontos.toLocaleString('pt-BR')); por('resta', relogio(partida.resta)); $('resta').classList.toggle('pouco', partida.resta < 15);
    // O que so esta desenhado tambem e dito, com pausa entre as frases, para quem usa leitor de tela.
    if (t > falaEm) { falaEm = t + 20; $('falado').textContent = `${valor(partida.pontos)}, faltam ${Math.ceil(partida.resta)} segundos`; }
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  const nova = () => DIA || crypto.getRandomValues(new Uint32Array(1))[0]!;
  const temaDe = (semente: number) => DIA ? (DIA + REGRAS[ID].passo) % 4 : semente % 4;
  function abrirGincana(semente: number) {
    const minha = ilha.guardada(); ilha.ACASO.f = sortear(semente);
    partida = new Partida(temaDe(semente)); ilha.gincana({ semente: semente * 2654435761 >>> 0, quando: quandoE(semente), look: minha?.look, nome: minha?.nome, ilha: minha?.ilha });
  }
  function iniciar() {
    if (naTela()) return;
    gincana = !!(DIA || META || modo);
    if (!gincana && !ilha.guardada()) { criar(); return; }
    if (gincana) abrirGincana(nova()); else { ilha.ACASO.f = Math.random; ilha.continuar(); }
    entrar();
  }
  function entrar() {
    vale = gincana && DIA === diaDeHoje(); venceu = false; fase = 'jogo'; pausado = criando = false; falaEm = t + 20; proximoSalvo = t + 30; mostrarTelas(); medir(); som.acertar();
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(vale ? DIA : 0);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    if (gincana) { recado(ALVO ? `${FACA} ${valor(ALVO)}!` : TEMAS[partida.tema]!.nome, 2.6); ilha.toast(TEMAS[partida.tema]!.jeito, 'big'); }
  }
  /** Na primeira vez na ilha: nome, ilha e aparencia. */
  function criar() {
    criando = true; ilha.ficha(); mostrarTelas(); $('ficha').querySelector('.partes')!.scrollTop = 0; $('fName').focus({ preventScroll: true });
  }
  $('ficha').addEventListener('submit', e => {
    e.preventDefault(); const nome = $<HTMLInputElement>('fName').value.trim(), lugar = $<HTMLInputElement>('fIsle').value.trim();
    gincana = false; ilha.ACASO.f = Math.random; ilha.novaIlha({ name: nome || 'Ilhéu', island: lugar || 'Lagoinha', look: ilha.aparencia() }); entrar();
  });
  const desistir = () => { criando = false; vitrine(); mostrarTelas(); };
  $('criar-sair').addEventListener('click', desistir);
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  let venceu = false;
  ilha.ouvir({
    pegar(tipo: Tipo, a?: Achado, gigante?: boolean, novo?: boolean) {
      if (!gincana || fase !== 'jogo') return;
      const n = partida.pegar(tipo, a, gigante, novo); ilha.ganhou(n); ilha.floatIcon(`+${n}`);
      if (ALVO && !venceu && partida.pontos >= ALVO) { venceu = true; recado('Desafio vencido! Continue!', 2.4); ilha.sfx('points'); }
    },
    recomecar() { fase = 'abertura'; vitrine(); mostrarTelas(); },
  });
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** O que as conquistas, as estrelas e as missoes medem: todo "mede" usado neste jogo precisa estar aqui. */
  const feitos = (): Record<string, number> => {
    if (gincana) return { peixes: partida.peixes, insetos: partida.insetos, fosseis: partida.fosseis, praia: partida.praia, gigantes: partida.gigantes, variados: partida.especies };
    const c = ilha.conta(); return { doados: c.doados ?? 0, especies: c.especies ?? 0, casa: c.casa ?? 0, estrelas: c.estrelas ?? 0, amigos: c.amigos ?? 0, feitas: c.crafts ?? 0, moveis: c.furnPlaced ?? 0, conversas: c.talks ?? 0, dias: c.dias ?? 0 };
  };
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos() {
    if (!gincana) ilha.guardar();
    const n = gincana ? partida.pontos : 0, novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    // Os feitos que as conquistas medem (o "mede" de jogos/comum/album.ts) vao no ultimo argumento.
    const premio = registrar(ID, n, vale ? DIA : null, feitos()); missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && (!gincana || partida.pontos)) guardarPontos(); };
  /** encerrou: a pessoa parou antes do fim, e isso nao pode aparecer como derrota. */
  function terminar(encerrou = false) {
    guardarTempo(); const { n, novo, premio } = guardarPontos(), eu = ilha.eu(); ganhas = []; fase = 'fim'; ilha.soltar();
    const p = partida, achou = [[p.peixes, 'peixe', 'peixes'], [p.insetos, 'inseto', 'insetos'], [p.fosseis, 'fóssil', 'fósseis'], [p.praia, 'achado na praia', 'achados na praia']].filter(x => x[0]).map(x => `${x[0]} ${x[0] === 1 ? x[1] : x[2]}`);
    $('titulo').textContent = !gincana ? 'Ilha guardada' : n ? valor(n) : encerrou ? 'Gincana encerrada' : 'Quase!'; $('titulo').className = 'fim';
    $('texto').textContent = !gincana ? `${eu?.ilha ?? 'Sua ilha'} está salva neste aparelho. Volte quando quiser: nada se perde.`
      : META ? (n > META ? `Desafio vencido! Você passou a marca de ${valor(META)}.` : `Faltou pouco: ${FACA.toLowerCase()} mais ${valor(META - n + 1)} para vencer. Tente de novo!`)
      : achou.length ? `Você achou ${achou.length > 1 ? `${achou.slice(0, -1).join(', ')} e ${achou.at(-1)}` : achou[0]}.` : encerrou ? 'Você encerrou antes do fim. Quando quiser, tente de novo!' : 'O tempo acabou. Comece pelas conchas da praia: é só pegar.';
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !gincana || !recorde;
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('de-novo').textContent = gincana ? 'Jogar de novo' : 'Voltar para a ilha';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null);
    ranking.oferecer(n); if (gincana) ilha.sfx('fanfare'); mostrarTelas(); setTimeout(() => { if (fase === 'fim') som.acertar(); }, 900);
  }
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se nao pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = $('de-novo').hidden = fim; $('fim-tempo').hidden = !fim; $('fim-tempo').textContent = 'O limite de hoje acabou. Até amanhã!'; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() { seta();
    const menu = fase !== 'jogo', fim = menu && naTela();
    $('tela').hidden = fase !== 'abertura' || criando; $('fim').hidden = fase !== 'fim' || criando; $('criar').hidden = !criando; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('toque').hidden = menu || pausado || !cmd.toque; ilha.porToque(cmd.toque);
    $('dica').textContent = cmd.temControle ? 'O analógico esquerdo anda, e A (✕) usa a ferramenta.' : cmd.toque ? 'O direcional anda, e o botão A usa a ferramenta.' : 'Setas andam, e Espaço usa a ferramenta.';
    if (criando) return;
    if (pausado) {
      $('musica').setAttribute('aria-pressed', String(ilha.musica()));
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou || !gincana; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + (gincana ? ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.' : ' Sua ilha fica salva sozinha.');
      if (gincana) mostrarEstado(partida.pontos.toLocaleString('pt-BR'), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      else { const e = ilha.eu(); mostrarEstado((e?.moedas ?? 0).toLocaleString('pt-BR'), 'moedas', `Ilha ${e?.ilha ?? ''}`); }
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fase === 'fim' ? fim ? 'fim-sair' : 'de-novo' : fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
    else $('cena').focus({ preventScroll: true });
  }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; ilha.soltar(); guardarTempo(); if (x && !gincana) ilha.guardar(); som.acertar(); mostrarTelas(); }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar); $('de-novo').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; terminar(true); });
  setasNasTelas();
  $('musica').addEventListener('click', () => { $('musica').setAttribute('aria-pressed', String(ilha.musica(!ilha.musica()))); });
  ligarSom({ get mudo() { return som.mudo; }, ajustar: som.ajustar });
  // Esc fecha primeiro o que estiver aberto na ilha. So depois abre a pausa.
  addEventListener('keydown', e => {
    if (criando && e.code === 'Escape') { e.preventDefault(); desistir(); return; }
    if (!jogando() || tutorial.aberto || e.ctrlKey && e.code !== 'ControlLeft' && e.code !== 'ControlRight' && !/^(Arrow|Key[WASD])/.test(e.code) || e.metaKey || e.altKey) { if (pausado && !tutorial.aberto && !e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) { e.preventDefault(); pausar(false); } return; }
    if (e.target instanceof HTMLInputElement && e.target.type !== 'range' && e.code !== 'Escape' && e.code !== 'Tab') return;
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (!e.repeat && !(e.code === 'Escape' && ilha.voltar())) pausar(true); return; }
    ilha.tecla(e);
  });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && jogando()) pausar(true); });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden && jogando()) pausar(true); else som.acertar(); });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; if (jogando() && $('toque').hidden === cmd.toque) { $('toque').hidden = !cmd.toque; ilha.porToque(cmd.toque); } }, true);
  addEventListener('keydown', () => { if (jogando() && !$('toque').hidden) { $('toque').hidden = true; ilha.porToque(false); } }, true);

  // --- controle nas telas: meio segundo de espera para ninguem pular o resultado sem querer
  let telaAberta: HTMLElement | null = null, desde = 0; const queda = vigiarQueda();
  function menus(dt: number) {
    const q = queda(pausado); if (q.caiu && jogando()) pausar(true); $('sem-controle').hidden = !(q.avisa && pausado);
    const b = cmd.botoes(dt), el = tutorial.aberto ? $('tutorial') : criando ? $('criar') : !$('pausa').hidden ? $('pausa') : !$('fim').hidden ? $('fim') : !$('tela').hidden ? $('tela') : ilha.menuAberto();
    if (el !== telaAberta) { telaAberta = el; desde = 0; } desde += dt;
    if (jogando() && (b.pausa || !el)) { if (b.pausa) pausar(true); else controlar(b); return; }
    if (jogando()) { ilha.joy(null); if (el!.id === 'dlg' && b.confirma && !el!.querySelector('#dCh button')) { ilha.falar(); return; } if (b.fecha) { ilha.voltar(); return; } }
    if (!el) return;
    if (passoNoVolume(b.lado)) return;
    if (!b.passo && !b.confirma && !b.fecha && !b.pausa) return;
    document.body.dataset.controle = ''; if (desde < .5) return;
    if (el.id === 'tutorial' && b.fecha) { tutorial.fechar(); return; }
    if (el.id === 'pausa' && (b.pausa || b.fecha)) { pausar(false); return; }
    if (el.id === 'criar' && b.fecha) { desistir(); return; }
    const l = [...el.querySelectorAll<HTMLElement>('button, a[href], .volume, input')].filter(e => e.offsetParent && !(e as HTMLButtonElement).disabled && (e as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLElement);
    if (b.passo) l[(Math.max(0, i) + b.passo + l.length) % l.length]!.focus(); else if (b.confirma) (l[i] ?? l[0]!).click();
  }

  let comPad = false;
  /** O controle durante o jogo: analogico anda, A age, B corre, X e os gatilhos de cima trocam a ferramenta, Y abre o bolso e Select, o celular. */
  function controlar(b: ReturnType<typeof cmd.botoes>) {
    const m = Math.min(1, Math.hypot(b.ax, b.ay));
    if (m > .2) { ilha.joy({ x: b.ax / Math.hypot(b.ax, b.ay), y: b.ay / Math.hypot(b.ax, b.ay), m }); ilha.correr(b.corre); comPad = true; } else if (comPad) { ilha.joy(null); ilha.correr(false); comPad = false; }
    if (b.confirma) ilha.agir(); if (b.x || b.rb) ilha.trocar(1); if (b.lb) ilha.trocar(-1);
    if (gincana) return;
    if (b.y) ilha.openInv(); if (b.menu) ilha.openPhone();
  }

  // --- cada quadro
  function mover(dt: number) {
    if (fase === 'fim') return;
    // Passos curtos: em aparelho lento, um quadro longo nao pode atravessar parede nem perder a mordida do peixe.
    for (let resto = dt; resto > 1e-6; resto -= .034) ilha.passo(Math.min(.034, resto));
    if (fase !== 'jogo') return;
    if (gincana) { partida.passo(dt); if (partida.acabou) terminar(); }
    else if (t > proximoSalvo) { proximoSalvo = t + 30; const { premio } = guardarPontos(); ganhas = []; if (premio.novas.length) recado(`Carta nova: ${premio.novas[0]}`, 3); }
  }
  function seta() { esconderSeta(fase === 'jogo' && gincana && !pausado && !tutorial.aberto && !ilha.menuAberto()); }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); seta(); if (pausado || tutorial.aberto || criando) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); if (fase === 'jogo') painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  function desenhar() { ilha.desenhar(); }
  /** Atras da abertura, a ilha do dia, com os vizinhos andando. */
  function vitrine() { abrirGincana(DIA || 7); ilha.soltar(); }
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado) return;
    desenhar(); nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.acertar(); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('inicio-texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('inicio-texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} em 3 minutos e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('inicio-texto')); $('ver-replay').remove();
  if (ALVO) $('rotulo').textContent = `de ${ALVO.toLocaleString('pt-BR')}`;
  if (!ALVO) {
    const g = ilha.guardada(), MODOS = [{ nome: g ? `Ilha ${g.ilha}` : 'Sua ilha', jeito: g ? 'Continue de onde parou' : 'Pesque, plante e faça amigos, sem pressa' }, { nome: 'Gincana', jeito: '3 minutos valendo pontos' }];
    const d = document.createElement('div'); d.id = 'escolha'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Modo de jogo');
    MODOS.forEach((m, i) => { const b = document.createElement('button'), s = document.createElement('strong'), q = document.createElement('span'); b.type = 'button'; s.textContent = m.nome; q.textContent = m.jeito; b.append(s, q); b.setAttribute('aria-pressed', String(modo === i));
      b.addEventListener('click', () => { modo = i; gravar(`${ID}.modo`, i ? 'gincana' : 'ilha'); [...d.children].forEach((x, k) => x.setAttribute('aria-pressed', String(k === i))); }); d.append(b); });
    $('jogar').before(d);
  }
  vitrine(); medir(); avancar(1 / 60); desenhar(); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) void import('./robo.ts').then(({ criarRobo }) => Object.assign(window, { __jogo: {
    avancar, desenhar,
    ilha, criarRobo,
    /** Joga sozinho, pelas mesmas acoes de quem joga, sem desenhar. */
    async robo(seg: number, jeito = 1) { const r = criarRobo(ilha.interno, jeito, TEMAS[partida.tema]!.dobro); for (let n = 0; n < seg * 30 && fase === 'jogo'; n++) { r.passo(1 / 30); mover(1 / 30); } if (fase === 'jogo') { ilha.soltar(); painel(); } },
    estado: () => ({ fase, pausado, gincana, criando, pontos: partida.pontos, resta: partida.resta, dura: DURACAO, tema: partida.tema, feitos: fase === 'abertura' ? {} : feitos(), x: ilha.interno.G.px, y: ilha.interno.G.py, toque: cmd.toque, nivel: nitidez.nivel }),
  } }));
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  try { comecar(); } catch (e) { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); }
}, 30));
