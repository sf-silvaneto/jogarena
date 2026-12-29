// Voo na Costa, versao modificada do Flyby · Solara Coast, de RafalOfficial (MIT). Este arquivo liga a partida as pecas comuns da Jogarena:
// telas, tutorial, pausa, som, ranking, desafio do dia, limite de tempo, controle e aviso de erro. As regras estao em partida.ts, o voo em motor/ e a imagem em visual/.
import { Vector3 } from 'three';
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { AROS, AVIOES, CEUS, Partida, planoDoDia, planoLivre, type Aviso, type Ceu } from './partida.ts';
import { aircraft, gates } from './motor/flight.js';
import { Som } from './som.js';
import { baixarAviao, loadAssets } from './visual/assets.js';
import { Renderer } from './visual/renderer.js';
import { colorir, cartaDoDia, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar, type Jogo } from '../../comum/album.ts';
import { esconderAvisoDoTempo, mostrarAvisoDoTempo, OUTRO_DIA } from '../../comum/aviso-de-tempo.ts';
import { REGRAS } from '../../cadastro.ts';
import { menosMovimento } from '../../comum/conforto.ts';
import { criarVibracao } from '../../comum/vibrar.ts';
import { contarJogada } from '../../comum/contar.ts';
import { vigiarQueda } from '../../comum/controle-caiu.ts';
import { pararComAviso, protegerQuadro } from '../../comum/erro-no-meio.ts';
import { encerrarComCerteza, esconderSeta, linhaDaMeta, mostrarEstado, setasNasTelas } from '../../comum/menu-de-pausa.ts';
import { criarMissoes } from '../../comum/missoes.ts';
import { criarRanking } from '../../comum/ranking.ts';
import { comecaMudo, ligarSom, passoNoVolume, volumeGeral } from '../../comum/som-geral.ts';
import { avisoDoTempo, contarTempo, fraseDoTempo, gravar, guardarTempo, jogouHoje, ler, maisTempo, podePedirMais, tempoAcabou } from '../../comum/tempo.ts';
import { criarTutorial } from '../../comum/tutorial.ts';

/** O mesmo da pasta, do endereco e do que fica guardado. */
const ID = 'voo-na-costa' satisfies Jogo;
const TESTE = import.meta.env.MODE === 'teste';
const PONTO = new Vector3();
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
const relogio = (s: number) => { const t = Math.floor(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

const carga = $('carga'), fracao = (f: number) => { carga.style.setProperty('--ready', String(f)); const p = carga.querySelector('.c-parte'); if (p) p.textContent = Math.round(f * 100) + '%'; };

async function comecar() {
  const calmo = menosMovimento(), som = new Som(comecaMudo(), volumeGeral());
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, robo = false, t = 0;
  // No desafio, o trecho, o aviao e o ceu sao os do dia. Na partida livre, a pessoa escolhe o aviao e o ceu muda a cada voo.
  const guardado = ler(`${ID}.aviao`); let aviao = DIA ? planoDoDia(DIA).aviao : AVIOES.find(a => a.id === guardado)?.id ?? 'kestrel', voos = 0;
  const ceus: Ceu[] = ['clear', 'gold', 'haze', 'dusk'], plano = () => DIA ? planoDoDia(DIA) : planoLivre(aviao, ceus[voos % 4]!);
  const ajuste = (nome: string, padrao: boolean) => { const g = ler(`${ID}.${nome}`); return g ? g === 'sim' : padrao; };
  const opcao: Record<'balanco' | 'longe' | 'inverter', boolean> = { balanco: ajuste('balanco', !calmo), longe: ajuste('longe', false), inverter: ajuste('inverter', false) };
  const ver = { quality: TESTE && HASH.has('leve') ? 'low' : 'auto', adaptive: true, longe: opcao.longe, firme: !opcao.balanco, aros: true };
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const jogando = () => fase === 'jogo' && !pausado, cmd = criarComandos(jogando), vibrar = criarVibracao(() => cmd.toque);
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');

  // --- cenario e aviao
  const medidas = () => ({ w: Math.max(1, document.documentElement.clientWidth), h: Math.max(1, document.documentElement.clientHeight) });
  const pecas = await loadAssets(aviao, (f: number) => fracao(.05 + .75 * f));
  await new Promise(r => setTimeout(r, 20)); // a barra aparece cheia antes do trabalho pesado
  const cena: any = new Renderer($<HTMLCanvasElement>('cena'), pecas, ver, medidas); fracao(.88);
  const novaPartida = () => { const p = new Partida(plano(), pecas.map.ground, cena.scenery.collision, cena.forest); cena.sky.change(p.plano.ceu); cena.refresh = true; cena.rig.reset(); return p; };
  const tipo = (id: string) => aircraft.find((a: { id: string }) => a.id === id)!;
  let partida: Partida; await cena.plane(tipo(aviao), pecas.corpo); partida = novaPartida(); await cena.prepare(partida.voo); fracao(1);
  let baixando: Promise<void> | null = null;
  /** Troca de aviao na abertura. O modelo so vem na primeira vez. */
  function trocar(passo: number) {
    if (DIA || baixando) return;
    const i = AVIOES.findIndex(a => a.id === aviao), a = AVIOES[(i + passo + AVIOES.length) % AVIOES.length]!;
    const pronto = () => { aviao = a.id; gravar(`${ID}.aviao`, aviao); partida = novaPartida(); fase = 'abertura'; mostrarAviao(); };
    if (cena.air.has(a.id)) { void cena.plane(tipo(a.id)); pronto(); return; }
    mostrarAviao(`Baixando ${a.nome}…`);
    baixando = baixarAviao(a.id).then((corpo: unknown) => cena.plane(tipo(a.id), corpo)).then(pronto, () => mostrarAviao('Não deu para baixar. Tente de novo.')).finally(() => { baixando = null; });
  }
  const escolha = document.createElement('div'); escolha.id = 'aviao'; escolha.setAttribute('role', 'group'); escolha.setAttribute('aria-label', 'Avião');
  escolha.innerHTML = '<button type="button" aria-label="Avião anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8"/></svg></button><p role="status"><strong></strong><span></span></p><button type="button" aria-label="Próximo avião"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8"/></svg></button>';
  if (!DIA) $('jogar').before(escolha);
  escolha.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => trocar(i ? 1 : -1)));
  function mostrarAviao(espera = '') { const a = AVIOES.find(q => q.id === aviao)!; escolha.querySelector('strong')!.textContent = espera ? '' : a.nome; escolha.querySelector('span')!.textContent = espera || a.sobre; }
  mostrarAviao();

  // --- tamanho e nitidez: o proprio motor tira detalhe em aparelho lento e devolve quando sobra folga (visual/fidelity.js)
  addEventListener('resize', () => { cena.resize(); if (pausado) desenhar(); });
  let quadros = 0, janela = 0;
  function cuidarDoQuadro(ms: number) { quadros++; janela += ms; if (janela >= 1000) { cena.adapt(Math.min(60, quadros * 1000 / janela), 60); quadros = janela = 0; } }

  // --- recados
  let recadoAte = 0, falaEm = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  function painel() {
    { const m = missoes.ver(partida.pontos, feitos); if (m) { venceu ||= m.startsWith('Desafio'); recado(m, 2.4); $('falado').textContent = m; } }
    const v = partida.voo; $('pontos').textContent = String(partida.agora); $('aro').textContent = `Aro ${partida.aro} de ${AROS}`; $('tempo').textContent = relogio(partida.tempo);
    $('veloz').textContent = String(Math.round(v.speed * 3.6)); $('altura').textContent = String(Math.max(0, Math.round(v.clearance)));
    if (v.danger && t > altoEm) { altoEm = t + 3; recado('Suba!', 1); }
    // O que so esta desenhado tambem e dito, com pausa entre as frases, para quem usa leitor de tela.
    if (t > falaEm) { falaEm = t + 10; $('falado').textContent = `${valor(partida.agora)}, aro ${partida.aro} de ${AROS}. ${ondeEsta()}`; }
  }
  /** Para que lado fica o proximo aro. */
  function ondeEsta() {
    const v = partida.voo, g = gates[v.index + 1]; if (!g) return ''; const giro = Math.atan2(Math.sin(Math.atan2(g.x - v.x, v.z - g.z) - v.yaw), Math.cos(Math.atan2(g.x - v.x, v.z - g.z) - v.yaw)), sobe = g.y - v.y;
    return `Próximo ${Math.abs(giro) < .12 ? 'em frente' : giro > 0 ? 'à direita' : 'à esquerda'}${sobe > 25 ? ', mais alto' : sobe < -25 ? ', mais baixo' : ''}.`;
  }
  let altoEm = 0;
  /** A seta na beira da tela, quando o proximo aro nao aparece. */
  function apontar() {
    const s = $('seta'), g = gates[partida.voo.index + 1]; if (fase !== 'jogo' || partida.voo.recovery > 0 || !g) { s.hidden = true; return; }
    const { w, h } = medidas(), p = PONTO.set(g.x, g.y, g.z).applyMatrix4(cena.camera.matrixWorldInverse), atras = p.z > 0, k = 1 / (Math.tan(cena.camera.fov * Math.PI / 360) * Math.max(1, Math.abs(p.z)));
    let x = p.x * k / cena.camera.aspect, y = p.y * k; if (!atras && Math.abs(x) < .94 && Math.abs(y) < .94) { s.hidden = true; return; }
    if (atras && Math.abs(x) < .3) x = x < 0 ? -1 : 1;
    const m = 1 / Math.max(Math.abs(x), Math.abs(y), .001); x *= m; y *= m; const px = w / 2 + x * (w / 2 - 44), py = h * .46 - y * (h * .46 - 110);
    s.hidden = false; s.style.transform = `translate(${px.toFixed(0)}px,${py.toFixed(0)}px) rotate(${Math.atan2(-y * h, x * w).toFixed(2)}rad)`;
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function iniciar() {
    if (naTela()) return;
    if (baixando) { void baixando.then(iniciar); return; }
    partida = novaPartida(); voos++; vale = DIA === diaDeHoje(); venceu = false; altoEm = 0;
    fase = 'jogo'; pausado = false; falaEm = t + 10; cmd.soltar(); mostrarTelas(); som.abrir(); som.pausar(false);
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    recado(ALVO ? `${FACA} ${valor(ALVO)}!` : 'Passe pelos aros!', 2.6); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  function avisar(a: Aviso) {
    switch (a.tipo) {
      case 'aro': som.aro(a.centro, partida.seguidos); vibrar(a.centro ? .5 : .25, a.centro ? 28 : 16); if (a.centro) recado('No centro! +50', 1.1); break;
      case 'perdeu': som.perdeu(); recado('Perdeu esse. Siga o próximo!', 1.6); break;
      case 'bateu': som.bateu(a.em === 'water'); vibrar(1, 90); recado(a.em === 'boundary' ? 'Fim do mapa. De volta ao último aro!' : 'De volta ao último aro!', 2); break;
      case 'voltou': cena.rig.reset(); cena.refresh = true; cmd.soltar(); break;
      case 'lugar': recado(a.nome, 2); break;
      case 'etapa': som.etapa(); if (!partida.acabou) recado(`Etapa ${a.numero}: ${valor(a.pontos)}`, 3); break;
    }
    if (ALVO && !venceu && partida.pontos >= ALVO) { venceu = true; recado(partida.acabou ? 'Desafio vencido!' : 'Desafio vencido! Continue!', 2.6); som.venceu(); }
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [], venceu = false, festa = 0;
  /** O que as conquistas, as estrelas e as missoes medem. */
  const feitos = () => ({ centros: partida.melhorEtapa.centros, limpa: partida.melhorEtapa.limpa ? 1 : 0, percurso: !DIA && partida.acabou ? 1 : 0, seguidos: partida.maiorSeguidos, baixo: Math.floor(partida.baixo), jato: partida.jato });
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
      : novo ? 'Foi a sua melhor etapa.' : encerrou ? 'Você encerrou antes do fim. Quando quiser, tente de novo!' : DIA ? `Você passou por ${partida.passou} de ${AROS} aros em ${relogio(partida.tempo)}, ${partida.centros} no centro.` : 'Percurso completo! Vale a sua melhor etapa.';
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde;
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Jogar de novo';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null);
    ranking.oferecer(n); mostrarTelas(); som.pausar(true);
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
    escolha.hidden = fim;
    const d = DIA ? partida.plano : null; $('dica').textContent = d ? `Hoje: ${AVIOES.find(q => q.id === d.aviao)!.nome}, ${CEUS[d.ceu]}.` : cmd.temControle ? 'Analógico esquerdo: direção. A (✕) ou RT (R2): acelera.' : cmd.toque ? 'O lado esquerdo da tela pilota. Os botões mudam a velocidade.' : 'WASD ou setas: direção. Espaço: acelera. Shift: desacelera.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(String(partida.pontos), REGRAS[ID].unidade[partida.pontos === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { for (const k of ['balanco', 'longe', 'inverter'] as const) $(k).setAttribute('aria-pressed', String(opcao[k])); ver.longe = opcao.longe; ver.firme = !opcao.balanco; }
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
  for (const k of ['balanco', 'longe', 'inverter'] as const) $(k).addEventListener('click', () => { opcao[k] = !opcao[k]; gravar(`${ID}.${k}`, opcao[k] ? 'sim' : 'nao'); opcoes(); desenhar(); });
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
  const QUIETO = { bank: 0, pitch: 0, yaw: 0, thrust: 0 };
  function mover(dt: number) {
    if (fase !== 'jogo') return;
    // Quem completa a etapa ve o ultimo aro acender antes do resultado.
    if (partida.acabou) { if ((festa += dt) > 1.2) terminar(); return; }
    festa = 0; partida.voo.auto = robo; for (const a of partida.passo(dt, robo ? QUIETO : cmd.ler(opcao.inverter))) avisar(a);
  }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); som.update(partida.voo, fase === 'jogo'); if (fase === 'jogo') painel();
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  let passoVisto = 0;
  function desenhar() {
    cena.draw(partida.voo, passoVisto, pausado || tutorial.aberto ? 'paused' : fase === 'jogo' ? 'flying' : 'ready'); passoVisto = 0;
    const r = partida.voo.recovery; $('escuro').style.opacity = String(r > 0 ? Math.min(1, (1.3 - r) * 2.4) : 0); apontar();
  }
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    passoVisto = dt; avancar(dt, real / 1000); if (pausado) return;
    desenhar(); if (real) cuidarDoQuadro(real);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.pausar(true); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe a carta ${cartaDoDia(DIA).nome}.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (ALVO) $('rotulo').textContent = `de ${ALVO}`;
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  opcoes(); avancar(1 / 60); desenhar(); carga.hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar,
    /** Joga sozinho, pelo mesmo caminho de quem joga, sem desenhar. */
    robo(seg: number) { robo = true; for (let n = 0; n < seg * 30 && fase === 'jogo'; n++) mover(1 / 30); robo = false; if (fase === 'jogo') painel(); },
    /** Um quadro com o piloto automatico, com imagem. */
    quadro(dt: number) { robo = true; t += dt; mover(dt); robo = false; if (fase === 'jogo') painel(); passoVisto = dt; if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; } },
    /** Comeca um voo em um aro, com um aviao que ja foi baixado. */
    ir(inicio: number, ceu: Ceu = 'clear') { partida = new Partida({ inicio, etapas: 1, aviao, ceu }, pecas.map.ground, cena.scenery.collision, cena.forest); cena.sky.change(ceu); cena.rig.reset(); cena.refresh = true; },
    estado: () => { const v = partida.voo; return { fase, pausado, plano: partida.plano, x: v.x, y: v.y, z: v.z, yaw: v.yaw, bank: v.bank, pitch: v.pitch, velocidade: v.speed, recuperando: v.recovery > 0, aro: partida.aro, etapa: partida.etapa, passou: partida.passou, perdidos: partida.perdidos, batidas: partida.batidas, centros: partida.centros, pontos: partida.pontos, feitas: [...partida.feitas], tempo: partida.tempo, toque: cmd.toque, aviao, opcao: { ...opcao }, escala: cena.fidelity.scale, nivel: cena.fidelity.tier }; },
    trocar, partida: () => partida, cena, chao: pecas.map.ground, classes: { Partida },
    /** Para as fotos: gira a camera em volta do aviao, muda o recorte (dx, dy e zoom, em partes da tela) e ja desenha. */
    foto(gira: number, sobe: number, dx = 0, dy = 0, zoom = 1) {
      cena.rig.reset(); cena.rig.lookX = gira; cena.rig.lookY = sobe; const { w, h } = medidas();
      cena.enquadrar = () => cena.camera.setViewOffset(w, h, w * (dx + (1 - 1 / zoom) / 2), h * (dy + (1 - 1 / zoom) / 2), w / zoom, h / zoom); cena.refresh = true; passoVisto = 0; desenhar();
    },
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo(e instanceof TypeError || /baixar/.test(e?.message) ? 'Não deu para baixar o jogo. Confira a internet e abra de novo.' : 'Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
