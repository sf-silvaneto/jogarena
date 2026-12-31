// Skate no Expediente. Este arquivo liga a partida as pecas comuns da Jogarena: telas, tutorial, pausa, som, ranking, desafio do dia,
// limite de tempo, controle e aviso de erro. As regras da partida estao em partida.ts; a cena, a fisica e os sons, em motor/.
// Baseado em Big Butt Skateboarding, Copyright (c) 2026 Vladyslav Khrystych, licenca MIT.
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { DURACAO, METAS, Partida, POR_META, SALAS } from './partida.ts';
import { DIAS } from './regras/dias.js';
import { criarCena, type Cena, type Comando } from './motor/cena.js';
import { Sound } from './motor/audio.js';
import { Input } from './motor/input.js';
import { colorir, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar } from '../../comum/album.ts';
import { esconderAvisoDoTempo, mostrarAvisoDoTempo, OUTRO_DIA } from '../../comum/aviso-de-tempo.ts';
import { REGRAS } from '../../cadastro.ts';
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
const ID = 'skate-no-expediente';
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

const MOTIVOS: Record<string, string> = {
  'ate the stairs': 'Comeu a escada', 'came up short': 'Faltou um pouco', 'cracked the rail': 'Bateu na barra', 'fell out of this world': 'Sumiu do mapa', 'gravity collects': 'A gravidade cobra', 'landed on a shoulder': 'Caiu de ombro',
  'met the wall': 'Conheceu a parede', 'primo on the rail': 'Caiu de lado na barra', primo: 'Caiu com o skate de lado', 'grip down': 'Caiu com o skate virado', 'missed the catch': 'Não pegou o skate', 'hung up': 'Enganchou',
};
const RECADOS_DE_QUEDA = ['Conforme meu último e-mail: ai.', 'Vamos retomar esse pouso depois.', 'Isso podia ter sido um e-mail.', 'Anotado. Com dor.', 'O RH quer conversar.', 'Vai para as lições aprendidas.', 'O plano dental não cobre.'];
const milhar = (n: number) => n.toLocaleString('pt-BR');

async function comecar() {
  const tela = $<HTMLCanvasElement>('cena'), som = new Sound(comecaMudo(), volumeGeral()), toqueNoAparelho = matchMedia('(pointer: coarse)').matches || (TESTE && HASH.has('toque'));
  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, t = 0, ocupado = false, bateu = 0;
  let roteiro: ((t: number, sk: Cena['sk']) => Comando) | undefined;
  // No desafio, o comodo e o do dia. Na partida livre, a pessoa escolhe.
  let sala = DIA ? DIA % SALAS.length : Math.max(0, SALAS.indexOf(ler(`${ID}.sala`) ?? '')), partida = new Partida(sala), recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  let lista = ler(`${ID}.agenda`) ? ler(`${ID}.agenda`) === 'sim' : !toqueNoAparelho, listaAte = 0, caidas = 0;
  const jogando = () => fase === 'jogo' && !pausado, cmd = criarComandos(), vibrar = criarVibracao(() => cmd.toque), input = new Input(tela, toqueNoAparelho);
  const tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');
  input.enabled = false;

  const cena = await criarCena(tela, { toque: toqueNoAparelho, semImagem: TESTE && HASH.has('sem-cena'), som, ouvir: {
    agenda: () => partida.agenda, sala: () => SALAS[sala]!,
    manobra(m, linha) { if (!jogando()) return; partida.manobra(m.name, linha.items.length); const l = $('linha'); if (l.className) { l.className = ''; l.replaceChildren(); $('soma').textContent = ''; } const d = document.createElement('div'); d.textContent = m.name; l.append(d); while (l.children.length > 5) l.firstElementChild!.remove(); vibrar(.25, 14); },
    linha({ score, items }) { if (!jogando()) return; $('linha').className = 'guardada'; $('soma').textContent = `${items.length > 1 ? 'Linha completa, ' : ''}+${milhar(score)}`; limparEm = t + 2.2; },
    perdeu(pontos, motivo) { if (!jogando()) return; partida.quedas++; if (pontos) { $('linha').className = 'perdida'; $('soma').textContent = `${milhar(pontos)} pontos perdidos`; } limparEm = t + 1.8; recado(`${MOTIVOS[motivo] ?? 'Tombo'}. ${RECADOS_DE_QUEDA[caidas++ % RECADOS_DE_QUEDA.length]}`, 2.2); },
    caiu() { bateu = t; vibrar(.8, 60); }, voltou() { $('linha').replaceChildren(); $('linha').className = ''; $('soma').textContent = ''; },
    marcou() { recado('Ponto marcado: T leva de volta.', 1.6); },
    passou() { for (const i of partida.agenda.conferir()) { const cheia = partida.metas === METAS; som.done(cheia); vibrar(.5, 40); recado(cheia ? `${partida.agenda.dia.fim[0]}!` : `Feito: ${partida.agenda.dia.metas[i]!.t.split(':')[0]}. +${milhar(POR_META)}`, cheia ? 4 : 2.2); listaAte = t + 3; agenda(i); } },
  } });

  // --- tamanho e nitidez: a imagem comeca nitida, desce um degrau se pesar e sobe quando sobra folga.
  const DEGRAUS = toqueNoAparelho ? [1.25, 1, .85, .7] : [1.5, 1.25, 1, .8];
  const nitidez = criarNitidez({ ultimo: DEGRAUS.length - 1, aplicar: () => medir(), ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) });
  function medir() { cena.stage.r.setPixelRatio(Math.min(devicePixelRatio || 1, DEGRAUS[nitidez.nivel]!)); cena.medir(Math.max(1, document.documentElement.clientWidth), Math.max(1, document.documentElement.clientHeight)); }
  addEventListener('resize', () => { medir(); if (pausado) desenhar(); }); medir();

  // --- recados, placar e agenda
  let recadoAte = 0, falaEm = 0, limparEm = 0, mostrado = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  const pontos = () => partida.pontos(cena.line.total);
  /** Os compromissos do dia; o que acabou de sair aparece sozinho por um instante, mesmo com a lista fechada. */
  function agenda(novo = -1) {
    const d = partida.agenda.dia, l = $('lista'), so = !lista;
    l.classList.toggle('so', so);
    l.innerHTML = `<h2>${d.dia}<span>${partida.metas} de ${d.metas.length}</span></h2>` + d.metas.map((m, i) => `<div class="${partida.agenda.feitos.has(i) ? 'feito' : ''}${i === novo ? ' novo' : ''}"><time>${m.at}</time><span>${m.t}</span></div>`).join('');
  }
  function painel() {
    { const m = missoes.ver(pontos(), feitos); if (m) { recado(m, 2.4); $('falado').textContent = m; } }
    const n = pontos(), l = cena.line;
    if (mostrado !== n) { mostrado += Math.ceil((n - mostrado) * .25); if (Math.abs(n - mostrado) < 8) mostrado = n; $('pontos').textContent = milhar(mostrado); }
    $('resta').textContent = relogio(partida.resta); $('resta').classList.toggle('pouco', partida.resta < 15);
    if (l.items.length) $('soma').textContent = `${milhar(Math.round(l.pts))}${l.items.length > 1 ? '  × ' + l.mult.toFixed(2).replace('.', ',') : ''}`;
    if (limparEm && t > limparEm && !l.items.length) { limparEm = 0; $('linha').replaceChildren(); $('linha').className = ''; $('soma').textContent = ''; }
    $('lista').hidden = !lista && t > listaAte;
    { const p = input.pad, e = $('manche'); e.hidden = !p; if (p) { e.style.left = `${p.ox}px`; e.style.top = `${p.oy}px`; (e.firstElementChild as HTMLElement).style.transform = `translate(${p.x * 38}px,${p.y * 38}px)`; } }
    $('gesto').hidden = !(cmd.toque && t < dicaAte);
    if (ALVO && !avisado && n >= ALVO) { avisado = true; recado('Desafio vencido! Continue!', 2.4); som.done(false); }
    if (t > falaEm) { falaEm = t + 15; $('falado').textContent = `${valor(n)}, faltam ${Math.ceil(partida.resta)} segundos`; }
  }
  let avisado = false, dicaAte = 0;

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  function iniciar() {
    if (ocupado || naTela()) return;
    partida = new Partida(sala); vale = DIA === diaDeHoje(); avisado = false; mostrado = 0; caidas = 0; limparEm = 0; $('pontos').textContent = '0';
    cena.menu(); cena.zerar(); cena.jogar(); fase = 'jogo'; pausado = false; falaEm = t + 15; input.flush(); dicaAte = t + 9; listaAte = toqueNoAparelho ? 0 : t + 6; agenda(); mostrarTelas(); som.start(); som.pausar(false);
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    recado(ALVO ? `${FACA} ${valor(ALVO)}!` : 'Falte às reuniões: faça manobras', 2.8); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** O que as conquistas, as estrelas e as missoes medem: todo "mede" usado neste jogo precisa estar aqui. */
  const feitos = () => ({ metas: partida.metas, flips: partida.flips, giros: partida.giros, sequencia: partida.sequencia, semqueda: fase !== 'jogo' && partida.acabou && !partida.quedas && pontos() >= 3000 ? 1 : 0 });
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos() {
    const n = pontos(), novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    // Os feitos que as conquistas medem (o "mede" de jogos/comum/album.ts) vao no ultimo argumento.
    const premio = registrar(ID, n, vale ? DIA : null, feitos()); missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && pontos()) guardarPontos(); };
  /** encerrou: a pessoa parou antes do fim, e isso nao pode aparecer como derrota. */
  function terminar(encerrou = false) {
    partida.encerrar(cena.line.total, cena.sk.state === 'bail' || !cena.line.items.length ? 0 : Math.round(cena.line.pts * cena.line.mult));
    fase = 'fim'; input.enabled = false; guardarTempo(); const { n, novo, premio } = guardarPontos(); ganhas = [];
    // Atras do resultado, ele volta ao comeco do comodo, como na abertura.
    cena.menu(); cena.zerar();
    $('titulo').textContent = n ? valor(n) : encerrou ? 'Partida encerrada' : 'Quase!'; $('titulo').className = 'fim';
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${META}.` : `Faltou pouco: são mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
      : encerrou ? 'Você saiu mais cedo. Quando quiser, volte!' : `Expediente encerrado: ${partida.metas} de ${METAS} compromissos${partida.sequencia > 1 ? ` e uma linha de ${partida.sequencia} manobras` : ''}.`;
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde;
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Jogar de novo';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null);
    ranking.oferecer(n); mostrarTelas(); som.done(false);
  }
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se nao pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() {
    const menu = fase !== 'jogo', fim = menu && naTela();
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; esconderSeta(!menu && !pausado); input.enabled = !menu && !pausado && !tutorial.aberto;
    $('dica').textContent = cmd.temControle ? 'Analógico esquerdo anda; o direito, para baixo e para cima, pula.' : cmd.toque ? 'Dedo esquerdo anda; o direito puxa para baixo e solta para cima.' : 'W rema, A e D viram, Espaço pula, setas fazem flips.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(milhar(pontos()), REGRAS[ID].unidade[pontos() === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { $('agenda-fixa').setAttribute('aria-pressed', String(lista)); }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; cena.pausar(x); input.drag = false; input.pad = null; input.flush(); guardarTempo(); som.pausar(x); mostrarTelas(); if (!x) (document.activeElement as HTMLElement | null)?.blur(); }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; som.pausar(false); terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return som.mudo; }, ajustar(mudo) { som.ajustar(mudo, volumeGeral()); if (jogando()) som.start(); } });
  $('agenda-fixa').addEventListener('click', () => { lista = !lista; gravar(`${ID}.agenda`, lista ? 'sim' : 'nao'); opcoes(); agenda(); });
  for (const b of document.querySelectorAll<HTMLElement>('#botoes button')) b.addEventListener('click', () => { if (b.dataset.k === 'Tab') { lista = !lista; listaAte = 0; agenda(); } else input.press(b.dataset.k!); b.blur(); });
  // --- o comodo, na abertura
  const escolha = () => { const d = DIAS[SALAS[sala]!]!; $('trocar-sala').textContent = `${d.sala} · ${d.dia}`; };
  async function trocar(n: number) {
    if (ocupado || n === sala || fase === 'jogo') return; ocupado = true; const b = $<HTMLButtonElement>('jogar'), texto = b.textContent; b.disabled = true; b.textContent = 'Carregando…';
    try { sala = n; partida = new Partida(sala); cena.menu(); await cena.carregar(SALAS[n]!); gravar(`${ID}.sala`, SALAS[n]!); escolha(); } finally { ocupado = false; b.disabled = false; b.textContent = texto; }
  }
  $('trocar-sala').addEventListener('click', () => { void trocar((sala + 1) % SALAS.length); }); $('trocar-sala').hidden = !!DIA; escolha();
  addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || fase !== 'jogo') return; if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); pausar(!pausado); } else if (e.code === 'Tab' && !pausado) { e.preventDefault(); lista = !lista; listaAte = 0; agenda(); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.start(); }, { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && jogando()) { pausar(true); desenhar(); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (jogando()) pausar(true); else som.pausar(true); } else if (pausado) desenhar(); else som.pausar(false); });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; }, true);

  // --- controle nas telas: meio segundo de espera para ninguem pular o resultado sem querer
  let telaAberta: HTMLElement | null = null, desde = 0; const queda = vigiarQueda();
  function menus(dt: number) {
    const q = queda(pausado); input.enabled = jogando() && !tutorial.aberto; if (q.caiu && jogando()) pausar(true); $('sem-controle').hidden = !(q.avisa && pausado);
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
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt, imagem = true) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); partida.tempo += dt; }
    if (!ocupado) cena.frame(dt, { input: fase === 'jogo' && !roteiro ? input : undefined, roteiro, desenhar: imagem });
    // O tombo termina antes de o expediente fechar.
    if (fase === 'jogo') { painel(); if (partida.acabou && (cena.sk.state !== 'bail' || t - bateu > 2)) terminar(); }
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  function desenhar() { cena.frame(0, {}); }
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.067, real / 1000); ultimo = agora;
    if (dt <= 0) return; avancar(dt, real / 1000); if (pausado) return;
    nitidez.quadro(fase === 'jogo' ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.pausar(true); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe uma carta surpresa.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (ALVO) $('rotulo').textContent = `de ${milhar(ALVO)}`;
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  avancar(1 / 60); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar, cena, partida: () => partida,
    /** Joga sozinho, pelo mesmo caminho de quem joga, sem desenhar: rema e pula de tempos em tempos. */
    robo(seg: number) { const antes = roteiro; roteiro ??= (agora) => { const f = agora % 2.6; return { push: f < 1.4, crouch: f > 1.6 && f < 1.95, flipX: f >= 1.95 && f < 2.05 ? 1 : 0 }; }; for (let n = 0; n < seg * 30 && fase === 'jogo'; n++) avancar(1 / 30, 1 / 30, false); roteiro = antes; if (fase === 'jogo') desenhar(); },
    sala: (n: number) => { if (fase === 'jogo' && n !== sala) fase = 'fim'; return trocar(n); },
    estado: () => ({ fase, pausado, pontos: pontos(), resta: partida.resta, dura: DURACAO, sala: SALAS[sala], metas: partida.metas, quedas: partida.quedas, flips: partida.flips, sequencia: partida.sequencia, total: cena.line.total, x: cena.sk.pos.x, z: cena.sk.pos.z, estado: cena.sk.state, toque: cmd.toque, ocupado, nivel: nitidez.nivel }),
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
