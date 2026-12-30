// Basquete no Terraço. Este arquivo liga a partida (partida.ts), a mao (mao.ts) e o desenho (quadra/cena.js) as pecas comuns da Jogarena: telas, tutorial,
// pausa, som, ranking, desafio do dia, limite de tempo, controle e aviso de erro. O porque de cada parte esta em docs/guias/padrao-dos-jogos.md.
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { criarCamera } from './camera.ts';
import { criarMao } from './mao.ts';
import { ESTILOS, Partida, type Aviso, type Erro, type Estilo } from './partida.ts';
import { criarCena } from './quadra/cena.js';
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
const ID = 'basquete-no-terraco' as string as Exclude<Jogo, 'defenda-o-fogo'>;
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
const ERROS: Record<Erro, string> = { aro: 'Bateu no aro', tabela: 'Só na tabela', esquerda: 'Foi para a esquerda', direita: 'Foi para a direita', curto: 'Foi curto', longo: 'Passou da cesta' };
const CESTAS = { limpa: 'Limpa!', tabela: 'De tabela!', aro: 'Entrou no aro!' };
/** O que fazer em cada jeito de arremessar: no toque ou no mouse, no teclado e no controle. */
const AULA: Record<Estilo, Record<'toque' | 'teclado' | 'controle', [string, string]>> = {
  deslizar: { toque: ['Segure a bola e deslize para a cesta', 'Solte em movimento: mais rápido vai mais longe'], teclado: ['Segure Espaço para pular', 'Solte quando os círculos se juntarem'], controle: ['Segure A para pular', 'Solte quando os círculos se juntarem'] },
  estilingue: { toque: ['Puxe para baixo e solte', 'Puxe para a esquerda para mirar à direita'], teclado: ['As setas puxam a bola', 'Espaço solta'], controle: ['O analógico puxa a bola', 'A solta'] },
  pulo: { toque: ['Segure para pular', 'Solte quando os círculos se juntarem'], teclado: ['Segure Espaço para pular', 'Solte quando os círculos se juntarem'], controle: ['Segure A para pular', 'Solte quando os círculos se juntarem'] },
};

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

function comecar() {
  const calmo = menosMovimento(), tela = $<HTMLCanvasElement>('cena'), som = criarSom(comecaMudo(), volumeGeral()), camera = criarCamera(), manual = TESTE && HASH.has('manual');
  let cena = criarCena(tela); if (!cena) throw new Error('sem WebGL');
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, t = 0;
  /** Ha o que pintar de novo. Com a bola parada na mao, a imagem fica como esta e a bateria agradece. */
  let sujo = true;
  // A partida que passeia ao fundo da abertura. A da pessoa nasce em iniciar().
  let partida = new Partida(1), estilo: Estilo = ESTILOS.find(e => e === ler(`${ID}.estilo`)) ?? 'deslizar', descanso = 0, redeEm = -10;
  let segue = ler(`${ID}.camera`) ? ler(`${ID}.camera`) === 'sim' : !calmo, recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0), larg = 1, alt = 1;
  const jogando = () => fase === 'jogo' && !pausado;
  const mao = criarMao({
    partida: () => partida, tela: () => ({ l: larg, a: alt }), agora: () => manual ? t * 1000 : performance.now(),
    pegou() { som.abrir(); som.toca('pega', .3); sujo = true; painel(); },
    soltou(b) { if (!partida.arremessar(b)) return; redeEm = -10; som.toca('lanca', .13, partida.lugar.x * .07); vibrar(.25, 14); painel(); },
  });
  const cmd = criarComandos(jogando, mao, () => partida.estilo, mudarEstilo), vibrar = criarVibracao(() => cmd.toque);
  /** So antes do primeiro arremesso: no meio, a partida mudaria de regra. */
  function mudarEstilo(e: Estilo) { if (!jogando() || partida.arremessos || mao.segura) return; estilo = e; partida.estilo = e; gravar(`${ID}.estilo`, e); painel(); }
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  // --- tamanho e nitidez: comeca nitido, desce um degrau se pesar, sobe quando sobra folga e lembra o que o aparelho aguentou.
  const DEGRAUS = [{ pontos: 5e6, teto: 2.5 }, { pontos: 3e6, teto: 2 }, { pontos: 1.6e6, teto: 1.5 }, { pontos: 9e5, teto: 1.25 }, { pontos: 5e5, teto: 1 }];
  const nitidez = criarNitidez({ ultimo: DEGRAUS.length - 1, aplicar: () => medir(), ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) });
  function medir() {
    larg = Math.max(1, document.documentElement.clientWidth); alt = Math.max(1, document.documentElement.clientHeight); const d = DEGRAUS[nitidez.nivel]!;
    cena?.medir(larg, alt, Math.min(devicePixelRatio || 1, d.teto, Math.sqrt(d.pontos / (larg * alt)))); $('tracos').setAttribute('viewBox', `0 0 ${larg} ${alt}`); sujo = true;
  }
  addEventListener('resize', () => { if (mao.segura) mao.cancelar(); medir(); if (pausado) desenhar(); }); medir();
  // O aparelho pode tirar a placa de video do jogo: pausa e refaz a quadra quando ela voltar.
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); cena = null; if (jogando()) pausar(true); });
  tela.addEventListener('webglcontextrestored', () => { cena = criarCena(tela); medir(); desenhar(); });

  // --- recados
  let recadoAte = 0, falaEm = 0, aula = '';
  function recado(texto: string, seg = 1.8, menor = '', tom = '') {
    const r = $('recado'); r.textContent = texto; if (menor) { const m = document.createElement('small'); m.textContent = menor; r.append(m); }
    r.className = 'vivo ' + tom; recadoAte = t + seg;
  }
  function painel() {
    if (!recadoAte) { const m = missoes.ver(partida.pontos, feitos); if (m) { recado(m, 2.2); $('falado').textContent = m; } }
    const resta = Math.ceil(partida.resta), antes = !partida.arremessos, { vento, parte } = partida;
    $('pontos').textContent = String(partida.pontos); $('resta').textContent = String(resta); $('resta').classList.toggle('pouco', resta <= 5);
    $('estilos').hidden = !antes || mao.segura; for (const b of botoesDoEstilo) b.setAttribute('aria-pressed', String(b.dataset.estilo === partida.estilo));
    $('vento').hidden = antes || !!recadoAte || partida.fase === 'voo'; $('vento').textContent = !vento ? 'Sem vento' : `Vento ${vento < 0 ? '←' : '→'} ${Math.abs(vento)} cm${parte === 2 ? ' · cesta vale +1' : ''}`;
    const jeito = cmd.temControle && !cmd.toque ? 'controle' : cmd.toque || !teclou ? 'toque' : 'teclado', [um, dois] = AULA[partida.estilo][jeito];
    const nova = partida.fase !== 'pronto' ? '' : mao.pulo ? { subindo: 'Subindo…', solte: 'Solte!', caindo: 'Caindo…' }[mao.pulo] : mao.puxando ? 'Solte para arremessar' : mao.segura ? um
      : antes ? `${um}|${dois}` : vento && partida.estilo !== 'pulo' ? 'Mire contra o vento' : partida.seguidas >= 2 ? 'Sequência: a próxima vale +1' : partida.arremessos < 4 ? um : '';
    if (nova !== aula) { aula = nova; $('aula').replaceChildren(...nova.split('|').filter(Boolean).map((x, i) => { const e = document.createElement(i ? 'small' : 'b'); e.textContent = x; return e; })); }
    // O que so esta desenhado tambem e dito, com pausa entre as frases, para quem usa leitor de tela.
    if (t > falaEm) { falaEm = t + 10; $('falado').textContent = `${valor(partida.pontos)}, faltam ${resta} segundos`; }
  }
  /** Quem usou o teclado por ultimo le a dica do teclado; quem usa o mouse, a do gesto. */
  let teclou = false; addEventListener('keydown', e => { if (e.code === 'Space' || e.code.startsWith('Arrow')) teclou = true; }); addEventListener('pointerdown', () => { teclou = false; }, true);
  const botoesDoEstilo = [...$('estilos').querySelectorAll<HTMLElement>('button')];
  for (const b of botoesDoEstilo) b.addEventListener('click', () => { mudarEstilo(b.dataset.estilo as Estilo); b.blur(); });

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function iniciar() {
    if (naTela()) return;
    partida = new Partida(DIA || crypto.getRandomValues(new Uint32Array(1))[0]!, estilo); vale = DIA === diaDeHoje();
    fase = 'jogo'; pausado = false; falaEm = t + 10; redeEm = -10; recadoAte = 0; aula = ''; $('recado').className = ''; $('aula').replaceChildren(); cmd.soltar(); mostrarTelas(); som.abrir(); som.pausar(false); sujo = true;
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    if (ALVO) recado(`${FACA} ${valor(ALVO)}!`, 3); painel(); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  function avisar(a: Aviso) {
    if (a.tipo === 'cesta') {
      redeEm = partida.bola!.time; if (fase !== 'jogo') return; const { seguidas, pontos } = partida;
      som.toca('rede', a.de === 'limpa' ? .86 : .62, a.x); vibrar(a.de === 'limpa' ? .6 : .4, 30); recado(`${CESTAS[a.de]} +${a.ganhou}`, 1.5, seguidas >= 2 ? `${seguidas} seguidas` : '', 'cesta');
      if (ALVO && pontos >= ALVO && pontos - a.ganhou < ALVO) { recado('Desafio vencido! Continue!', 2.4, '', 'cesta'); som.nota(1047, .4, .15); }
      return;
    }
    if (fase !== 'jogo') return;
    if (a.tipo === 'errou') recado(ERROS[a.como], 1.2);
    else if (a.tipo === 'aro') { const f = Math.min(1, a.forca / 4); som.toca('quadra', .29 * f, a.x * .38, 1.08); som.toca('aro', .59 * Math.max(.09, f), a.x * .38); vibrar(.35 * f, 14); }
    else if (a.tipo === 'tabela') som.toca('tabela', .8 * Math.min(1, Math.max(.09, a.forca / 4)), a.x * .38);
    else if (a.tipo === 'chao') som.toca('quadra', .52 * Math.min(1, Math.max(.09, a.forca / 8)), a.x * .38);
    else if (a.tipo === 'apito') { som.buzina(); vibrar(.8, 120); } else if (a.tipo === 'segundo') som.toca('pega', .11, 0, 1.4);
    else if (a.tipo === 'vento') $('falado').textContent = 'Começou a ventar';
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** O que as conquistas, as estrelas e as missoes medem: todo "mede" usado neste jogo precisa estar aqui. */
  const feitos = () => ({ cestas: partida.cestas, sequencia: partida.melhorSequencia, limpas: partida.limpas, tabela: partida.tabelas, vento: partida.noVento, fim: partida.noFim, pulos: partida.pulos });
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos() {
    const n = partida.pontos, novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    // Os feitos que as conquistas medem (o "mede" de jogos/comum/album.ts) vao no ultimo argumento.
    const premio = registrar(ID, n, vale ? DIA : null, feitos()); missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && partida.pontos) guardarPontos(); };
  /** encerrou: a pessoa parou antes do fim, e isso nao pode aparecer como derrota. */
  function terminar(encerrou = false) {
    fase = 'fim'; cmd.soltar(); guardarTempo(); const { n, novo, premio } = guardarPontos(); ganhas = [];
    $('titulo').textContent = n ? valor(n) : encerrou ? 'Partida encerrada' : 'Quase!'; $('titulo').className = 'fim';
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${META}.` : `Faltou pouco: são mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
      : encerrou ? 'Você encerrou antes do fim. Quando quiser, tente de novo!' : `${partida.cestas === 1 ? '1 cesta' : `${partida.cestas} cestas`} em ${partida.arremessos} arremessos. ${partida.melhorSequencia > 1 ? `Sua maior sequência foi de ${partida.melhorSequencia}.` : 'Três seguidas começam a valer mais.'}`;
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
    const menu = fase !== 'jogo', fim = menu && naTela();
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('tracos').toggleAttribute('hidden', menu || pausado); sujo = true;
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { $('camera').setAttribute('aria-pressed', String(segue)); }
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
  $('camera').addEventListener('click', () => { segue = !segue; gravar(`${ID}.camera`, segue ? 'sim' : 'nao'); opcoes(); desenhar(); });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); pausar(!pausado); } });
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
  function mover(dt: number) {
    if (fase === 'fim') return; const parada = partida.fase === 'pronto';
    if (fase === 'jogo') cmd.quadro(dt);
    else if (!calmo) { // o fundo da abertura: arremessos que quase sempre entram, sem som
      if (partida.acabou) partida = new Partida(1); if (partida.fase !== 'pronto') descanso = 0; else if ((descanso += dt) > .9) { partida.arremessar(partida.piloto(.25, Math.random)); redeEm = -10; }
    }
    for (const a of partida.passo(dt)) avisar(a); mao.descansar(); if (!parada || partida.fase !== 'pronto' || mao.segura) sujo = true;
    if (fase === 'jogo' && partida.acabou) terminar();
  }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; } if (fase === 'jogo') painel();
  }
  /** So as fotos do site trocam a camera e o lugar da bola (ver `posar`, nos atalhos de teste). */
  let pose: Partial<ReturnType<typeof camera>> | null = null, tracos = '';
  function desenhar() {
    sujo = false; if (!cena) return; const q = camera(partida, fase === 'jogo' ? mao.bola : partida.mao(), redeEm, segue); if (TESTE && pose) Object.assign(q, pose); cena.desenhar(q.olho, q.alvo, q.bola, q.giro, q.puxa, q.balanco);
    if (mao.tracos !== tracos) { tracos = mao.tracos; $('tracos').innerHTML = tracos; }
  }
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); if (pausado) return;
    if (sujo) desenhar(); nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.pausar(true); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (ALVO) $('rotulo').textContent = `de ${ALVO}`;
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  mao.descansar(); som.baixar(); avancar(1 / 60); desenhar(); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar,
    /** Joga sozinho, com o arremesso certo de cada jeito. erro: de 0, que nao erra, a 1, que e quem comeca. */
    robo(seg: number, erro = 0) { let s = 7; const sorte = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; for (let n = 0; n < seg * 60 && fase === 'jogo'; n++) { if (partida.fase === 'pronto' && !partida.acabou) { partida.arremessar(partida.piloto(erro, sorte)); redeEm = -10; } mover(1 / 60); } if (fase === 'jogo') painel(); },
    /** Para as fotos: esta partida, com este lugar e este arremesso, neste instante do voo. */
    cena(semente: number, n: number, seg: number, vento = 0) {
      partida = new Partida(semente, partida.estilo); for (let i = 0; i < n; i++) { partida.arremessar(partida.piloto()); while (partida.fase !== 'pronto') for (const a of partida.passo(1 / 240)) avisar(a); } partida.lugar.wind = vento; redeEm = -10; mao.descansar();
      if (seg >= 0) { partida.arremessar(partida.piloto()); for (let i = 0; i < seg * 240; i++) for (const a of partida.passo(1 / 240 + 1e-9)) avisar(a); } desenhar();
    },
    posar(x: typeof pose) { pose = x; desenhar(); },
    origem: () => mao.origem(), partida: () => partida,
    estado: () => ({ fase, pausado, pontos: partida.pontos, resta: partida.resta, arremessos: partida.arremessos, cestas: partida.cestas, seguidas: partida.seguidas, naBola: partida.fase, estilo: partida.estilo, segura: mao.segura, pulo: mao.pulo, vento: partida.vento, feitos: feitos(), toque: cmd.toque, camera: segue, nivel: nitidez.nivel }),
  } });
  if (!manual) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  try { comecar(); } catch (e) { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); }
}, 30));
