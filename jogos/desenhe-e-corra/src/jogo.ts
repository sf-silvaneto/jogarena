// Desenhe e Corra. Este arquivo liga a folha e a corrida (motor/) as pecas comuns da Jogarena: telas, tutorial, pausa, som, ranking,
// desafio do dia, limite de tempo, controle e aviso de erro. O porque de cada parte esta em docs/guias/padrao-dos-jogos.md.
//   abertura -> papel (so na partida livre) -> corrida -> fim -> (corrida | papel)
import './motor/styles/tokens.css';
import './motor/styles/base.css';
import './motor/app/app.css';
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { pontosAgora, pontosDaCorrida, voltaDeReferencia } from './pontos.ts';
import type { AudioEngine } from './motor/audio';
import type { Track } from './motor/contracts';
import type { Game } from './motor/app/game';
import type { Race } from './motor/race';
import { probe } from './motor/app/support';
import { createSheet, type RaceRequest, type RaceSettings } from './motor/ui/sheet';
import { readSettings } from './motor/ui/sheet/settings';
import { colorir, cartaDoDia, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar } from '../../comum/album.ts';
import { esconderAvisoDoTempo, mostrarAvisoDoTempo, OUTRO_DIA } from '../../comum/aviso-de-tempo.ts';
import { REGRAS } from '../../cadastro.ts';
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
const ID = 'desenhe-e-corra';
const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1)), numero = (nome: string, teto: number) => Math.min(teto, Math.max(0, Math.floor(Number(HASH.get(nome))) || 0));
/** A marca do amigo e o dia do desafio que vieram no endereco, ou zero. PISTA: o desenho do amigo, quando a partida foi livre. */
const META = numero('meta', REGRAS[ID].teto), DIA = numero('dia', 99999), PISTA = DIA ? '' : (HASH.get('pista') ?? '').slice(0, 1200);
/** Quanto e preciso fazer: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe(ID, DIA).meta : 0;
const valor = (n: number) => lerValor(ID, n), [FACA] = REGRAS[ID].verbo;
/** No desafio, todos correm igual: a mesma pista, os mesmos rivais e os mesmos ajustes. */
const DO_DIA: RaceSettings = { laps: 2, rivals: 7, pace: 'club', brakes: 'on', tod: (['golden', 'noon', 'overcast'] as const)[DIA % 3]! };
/** Os ajustes do amigo que mandou a pista, em um texto curto: voltas.rivais.ritmo. */
const ajustesNoLink = (s: RaceSettings) => `${s.laps}.${s.rivals}.${s.pace}`;
function ajustesDoLink(): RaceSettings { const [l, r, p] = (HASH.get('jeito') ?? '').split('.'); return readSettings({ laps: Number(l), rivals: Number(r), pace: p }); }

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

function comecar() {
  if (!probe().ok) { semJogo('Este aparelho não mostra jogos em 3D. Tente em outro navegador ou aparelho.'); return; }
  type Fase = 'abertura' | 'papel' | 'corrida' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, t = 0;
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const root = $('app'), cmd = criarComandos(), tutorial = criarTutorial(ID, () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');
  const correndo = () => fase === 'corrida' && !pausado, naPista = () => jogo?.phase === 'grid' || jogo?.phase === 'race';

  // --- recados
  let recadoAte = 0, falaEm = 0;
  /** seg zero: fica ate o proximo. Texto vazio apaga. */
  function recado(texto: string, seg = 2.4) { const r = $('recado'); if (texto) r.textContent = texto; r.classList.toggle('vivo', !!texto); recadoAte = texto && seg ? t + seg : 0; }

  // --- som: chega depois da folha. O navegador so o deixa tocar depois do primeiro toque
  let audio: AudioEngine | null = null, mudo = comecaMudo();
  const acertarSom = () => { audio?.setMuted(mudo); audio?.setVolume(volumeGeral()); };
  const carregarSom = () => import('./motor/audio').then(m => { if (!audio) { audio = m.createAudio(); acertarSom(); } }).catch(e => console.warn('[som]', e));

  // --- o lapis tem a vez: o trabalho pesado espera ele levantar
  let apertado = false, soltou = 0, mao = 0;
  addEventListener('pointerdown', () => { apertado = true; mao = t; }, true); addEventListener('keydown', () => { mao = t; }, true);
  for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { apertado = false; soltou = performance.now(); }, true);
  const sossego = (ms: number) => new Promise<void>(ok => { const ver = () => { if (!apertado && performance.now() - soltou > ms) ok(); else setTimeout(ver, 60); }; ver(); });

  // --- a corrida: carregada por tras da folha, para o botao responder na hora
  let jogo: Game | null = null, vindo: Promise<Game> | null = null;
  function carregarJogo(): Promise<Game> {
    return vindo ??= (async () => {
      const m = await import('./motor/app/game'); await sossego(120);
      return jogo = m.createGame({
        root, sheet, audio: () => audio, ...(TESTE && HASH.has('bonito') ? { quality: 'high' as const } : {}), // fotos e trailer
        semente: () => DIA || (PISTA ? META || 1 : crypto.getRandomValues(new Uint16Array(1))[0]!),
        meta: () => ALVO ? ALVO.toLocaleString('pt-BR') : '', pontos: r => pontosAgora(r, referencia(r.track)),
        aoPausar: () => pausar(true), aoFim: terminar, aviso: x => recado(x, 0),
        falhou: (motivo, e) => { if (e) console.error(e); pararJogo(motivo); },
      });
    })().catch(e => { vindo = null; throw e; });
  }
  let ref: { t: Track; s: number } | null = null;
  const referencia = (x: Track) => (ref?.t === x ? ref : ref = { t: x, s: voltaDeReferencia(x) }).s;
  let pedido = 0, planejada: { track: Track; ready: Promise<boolean> } | null = null;
  /** Monta a pista por tras do papel quando a pessoa para de mexer nela. */
  function planejar(espera = 450) {
    const id = ++pedido, p = planejada; if (!p) { jogo?.forget(); return; }
    void (async () => {
      await sossego(espera); if (id !== pedido) return;
      const g = await carregarJogo(); await sossego(espera); if (id === pedido && !esperando && sheet.track === p.track) await g.prepare(p.track, sheet.settings.tod, p.ready);
      if (id === pedido && navigator.userActivation?.hasBeenActive && fase !== 'abertura') void audio?.resume();
    })().catch(e => console.warn('[pista]', e));
  }
  const sheet = createSheet(root, {
    guarda: !DIA && !PISTA,
    onRace: r => void correr(r), onTrack: (track, ready) => { planejada = track ? { track, ready } : null; planejar(); }, onSettings: () => planejar(),
    onFirstInk: () => { void carregarSom(); }, onPencil: (v, on) => audio?.pencil(v, on), onCue: c => audio?.ui(c), onSair: () => { if (fase === 'papel') abrir(); },
  });
  sheet.prender(true);

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  let esperando = false, limpa = true, propria = false, passados = 0, lugarAntes = 0;
  /** O que se repete a cada largada, inclusive ao recomecar. */
  function largada() {
    vale = DIA > 0 && DIA === diaDeHoje(); fase = 'corrida'; pausado = false; limpa = true; passados = lugarAntes = 0; falaEm = t + 14;
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA); if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    mostrarTelas(); (document.activeElement as HTMLElement | null)?.blur();
  }
  async function correr(r: RaceRequest) {
    if (esperando || naTela()) return; esperando = true; void audio?.resume();
    const demora = setTimeout(() => recado('Buscando os carros.', 0), 700);
    try {
      const g = await carregarJogo(); clearTimeout(demora); recado(''); if (r.track !== sheet.track) return;
      propria = sheet.propria; const indo = g.race(r); largada(); await indo;
    } catch (e) { clearTimeout(demora); console.warn('[corrida]', e); recado('A corrida não carregou. Confira a internet e tente de novo.', 6); if (DIA) abrir(); }
    finally { esperando = false; }
  }
  /** No desafio, a pista ja esta no papel, e a corrida comeca direto. Na partida livre, primeiro se desenha. */
  let pistaPronta: Promise<unknown> = Promise.resolve();
  function iniciar() {
    if (naTela()) return;
    if (fase === 'fim') { ranking.comecar(DIA); jogo!.again(); largada(); return; }
    if (!DIA) { irAoPapel(); return; }
    recado('Montando a pista.', 0); fase = 'papel'; mostrarTelas(); sheet.prender(true);
    void pistaPronta.then(() => { const p = planejada; if (!p || p.track !== sheet.track) throw new Error('sem pista'); return correr({ track: p.track, settings: DO_DIA, challenge: null, ready: p.ready }); })
      .catch(e => { console.error(e); recado('A pista não carregou. Confira a internet e tente de novo.', 6); abrir(); });
  }
  function irAoPapel() { fase = 'papel'; esgotou = false; mostrarTelas(); recado(''); void carregarSom(); sheet.el.querySelector<HTMLElement>('.sh-hit')!.focus({ preventScroll: true }); }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos(r: Race) {
    const eu = r.state[0]!, p = pontosDaCorrida(r, referencia(r.track)), n = p.total, novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    // Os feitos que as conquistas medem (o "mede" de jogos/comum/album.ts) vao no ultimo argumento. So valem na bandeirada.
    const fim = eu.finished, ganhou = fim && p.rivais === 7, ritmo = sheet.settings.pace;
    const feitos = { chegou: Number(fim), rivais: fim ? p.rivais : 0, propria: Number(fim && propria), ponte: Number(fim && r.track.bridges.length > 0), limpa: Number(fim && limpa && !eu.penalty), venceu: Number(ganhou), craque: Number(ganhou && ritmo === 'ace'),
      passados, maisRapida: Number(fim && eu.bestLap > 0 && r.state.every((c, i) => !i || !c.bestLap || c.bestLap >= eu.bestLap)) };
    const premio = registrar(ID, n, vale ? DIA : null, feitos); missoes.ver(n, () => feitos, true);
    ganhas = premio.novas = [...ganhas, ...premio.novas]; return { ...p, n, novo, premio, fim, lugar: eu.pos, volta: eu.bestLap || eu.voltaSuja, suja: !eu.bestLap && eu.voltaSuja > 0 };
  }
  const guardarNoMeio = () => { const r = jogo?.corrida; if (fase === 'corrida' && r && pontosDaCorrida(r, referencia(r.track)).total) guardarPontos(r); };
  const tempo = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`;
  function terminar(r: Race) {
    fase = 'fim'; pausado = false; guardarTempo(); esconderAvisoDoTempo(); recado(''); const { n, novo, premio, fim, lugar, volta, suja, rivais, ritmo } = guardarPontos(r); ganhas = [];
    $('titulo').textContent = n ? valor(n) : fim ? 'Você chegou!' : 'Corrida encerrada'; $('titulo').className = 'fim';
    const conta = fim ? `Você chegou em ${lugar}º${rivais ? `: ${valor(rivais * 1000)} por ${rivais === 1 ? 'um rival' : `${rivais} rivais`} para trás` : ''}${volta ? `${rivais ? ' e' : ':'} ${ritmo.toLocaleString('pt-BR')} pela melhor volta, de ${tempo(volta)}` : ''}.${suja ? ' Volta que sai da pista vale metade.' : ''}` : volta ? 'Você encerrou antes do fim. Valem os pontos da melhor volta.' : 'Você encerrou antes do fim. Quando quiser, tente de novo!';
    $('texto').textContent = `${META ? n > META ? `Desafio vencido! Você passou a marca de ${META.toLocaleString('pt-BR')}. ` : `Faltou pouco: são mais ${(META - n + 1).toLocaleString('pt-BR')} para vencer o desafio. ` : ''}${conta}`;
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde;
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Correr de novo';
    outra.hidden = tempoAcabou(); $('desafiar').hidden = !n;
    // Na partida livre, a pista vai junto no convite: o amigo corre no mesmo desenho, com os mesmos ajustes.
    $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null) + (DIA ? '' : encodeURIComponent(`&jeito=${ajustesNoLink(sheet.settings)}&pista=${r.track.code}`));
    ranking.oferecer(n); mostrarTelas();
  }
  const outra = document.createElement('button'); outra.id = 'outra-pista'; outra.type = 'button'; outra.hidden = true; outra.textContent = DIA || PISTA ? 'Desenhar a minha pista' : 'Desenhar outra pista'; $('jogar').after(outra);
  outra.addEventListener('click', () => {
    if (DIA || PISTA) { history.replaceState(null, '', `${location.pathname}#direto=1`); location.reload(); return; }
    if (fase === 'fim' && !naTela()) void jogo!.leave('empty').then(irAoPapel);
  });
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se nao pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou(); if (fim) outra.hidden = true;
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() {
    const menu = fase === 'abertura' || fase === 'fim', fim = menu && naTela();
    $('tela').hidden = !menu; $('pausa').hidden = !pausado; sheet.prender(fase !== 'papel'); verBotao();
    $('dica').textContent = cmd.temControle ? 'RT (R2) acelera e LT (L2) freia. O analógico esquerdo vira.' : cmd.toque ? 'Na corrida, arraste à esquerda para virar.' : 'Na corrida, setas ou W A S D dirigem.';
    if (pausado) {
      const r = jogo!.corrida!, n = pontosAgora(r, referencia(r.track));
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você sair antes da bandeirada, só valem os pontos da melhor volta.';
      mostrarEstado(n.toLocaleString('pt-BR'), REGRAS[ID].unidade[n === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  /** O botao de pausa so existe com o carro na pista; a setinha do mouse some junto. */
  function verBotao() { const x = correndo() && naPista(); if ($('hud').hidden === x) $('hud').hidden = !x; esconderSeta(x); }
  function pausar(x: boolean) {
    if (fase !== 'corrida' || !jogo || (!x && esgotou) || x === pausado) return;
    if (x) { jogo.pausar(); if (jogo.phase !== 'paused') return; } else jogo.continuar();
    pausado = x; guardarTempo(); mostrarTelas();
  }
  /** A tela de abertura, com o convite, o desafio ou o texto do jogo. O desenho continua no papel, atras. */
  const TEXTO = $('texto').textContent!, NOME = $('titulo').textContent!;
  function abrir() {
    fase = 'abertura'; $('titulo').textContent = NOME; $('titulo').className = ''; $('ganhou').hidden = $('desafiar').hidden = outra.hidden = true; $('jogar').textContent = 'Jogar';
    $('texto').textContent = META ? `Você foi desafiado! ${FACA} mais de ${valor(META)}${PISTA ? ' na pista que seu amigo desenhou' : ''}.${cartaNoConvite(ID, DIA)}`
      : DIA ? DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe a carta ${cartaDoDia(DIA).nome}.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.` : TEXTO;
    colorir($('texto')); $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde; mostrarTelas();
  }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); jogo!.again(); largada(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; jogo!.encerrar(); });
  setasNasTelas();
  ligarSom({ get mudo() { return mudo; }, ajustar(m) { mudo = m; acertarSom(); } });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'corrida' && (pausado || naPista())) { e.preventDefault(); pausar(!pausado); } });
  // Girar o celular muda os botoes de lugar no meio da corrida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque) pausar(true); });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) pausar(true); });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; }, true);

  // --- controle nas telas: meio segundo de espera para ninguem pular o resultado sem querer
  let telaAberta: HTMLElement | null = null, desde = 0; const queda = vigiarQueda();
  function menus(dt: number) {
    const q = queda(pausado); if (q.caiu) pausar(true); $('sem-controle').hidden = !(q.avisa && pausado);
    const b = cmd.botoes(dt), el = tutorial.aberto ? $('tutorial') : !$('pausa').hidden ? $('pausa') : !$('tela').hidden ? $('tela') : fase === 'papel' && !sheet.el.inert ? sheet.el : null;
    if (el !== telaAberta) { telaAberta = el; desde = 0; } desde += dt;
    if (!el) return; // na corrida, o Start e do motor
    if (el !== sheet.el && passoNoVolume(b.lado)) return;
    if (!b.passo && !b.confirma && !b.fecha && !b.pausa) return;
    document.body.dataset.controle = ''; if (desde < .5) return;
    if (el.id === 'tutorial' && b.fecha) { tutorial.fechar(); return; }
    if (el.id === 'pausa' && (b.pausa || b.fecha)) { pausar(false); return; }
    if (el === sheet.el && b.fecha) { if (el.hasAttribute('data-rail')) sheet.closeCircuits(); else abrir(); return; }
    const l = [...el.querySelectorAll<HTMLElement>('button, a[href], input[type=radio], .volume')].filter(e => e.offsetParent && !e.closest('[inert]') && !(e as HTMLButtonElement).disabled && (e as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLElement);
    if (b.passo) l[(Math.max(0, i) + b.passo + l.length) % l.length]?.focus(); else if (b.confirma) (l[i] ?? l[0])?.click();
  }

  // --- cada quadro
  let faseAntes = '';
  /** real: o tempo de verdade desde o ultimo quadro. E ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (jogo && jogo.phase !== faseAntes) { faseAntes = jogo.phase; verBotao(); }
    if (pausado || tutorial.aberto) return; t += dt;
    // No papel, o tempo so conta com a pessoa mexendo: ninguem perde o dia por deixar a folha aberta.
    if (fase === 'corrida' || (fase === 'papel' && t - mao < 30)) {
      contarTempo(real);
      if (tempoAcabou()) { esconderAvisoDoTempo(); if (fase === 'papel' && !esperando) abrir(); else if (naPista()) { esgotou = true; pausar(true); return; } } else mostrarAvisoDoTempo(avisoDoTempo());
    }
    if (fase === 'corrida') { const r = jogo?.corrida, eu = r?.state[0]; if (eu && jogo!.phase === 'race') {
      if (eu.offTrack) limpa = false;
      { if (lugarAntes > eu.pos) passados += lugarAntes - eu.pos; lugarAntes = eu.pos; }
      // O que so esta desenhado tambem e dito, com pausa entre as frases, para quem usa leitor de tela.
      if (t > falaEm) { falaEm = t + 14; $('falado').textContent = `Você está em ${eu.pos}º. ${valor(pontosAgora(r!, referencia(r!.track)))}`; }
    } }
    if (recadoAte && t > recadoAte) recado('');
  }
  let ultimo = 0, andando = 0;
  const quadro = (agora: number) => { const real = (agora - (ultimo || agora)) / 1000, dt = Math.min(.1, real); ultimo = agora; avancar(dt, real); if (!tutorial.aberto || pausado) jogo?.quadro(dt); };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  function pararJogo(motivo: 'erro' | 'video' = 'erro') { cancelAnimationFrame(andando); andando = -1; pararComAviso(motivo, () => { guardarNoMeio(); fase = 'fim'; audio?.setRunning(false); }); }
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  // --- a pista que ja vem pronta: a do dia ou a do amigo
  if (DIA) { sheet.definir(DO_DIA); pistaPronta = buscar(async () => (await import('./pistas.json')).default as string[]).then(async l => { const { trackClient } = await import('./motor/track'), m = await trackClient.decode(l[DIA % l.length]!); sheet.load(m.track, { ready: m.ready }); }); }
  else if (PISTA) { sheet.definir(ajustesDoLink()); pistaPronta = buscar(async () => (await import('./motor/track')).trackClient.decode(PISTA)).then(m => sheet.showChallenge({ track: m.track, lapMs: 0, ready: m.ready }), e => { console.warn('[pista]', e); recado('O link veio com a pista incompleta. Desenhe a sua.', 6); }); }
  pistaPronta.catch(() => {});
  /** Rede de celular falha: tenta de novo uma vez antes de desistir. */
  async function buscar<T>(f: () => Promise<T>): Promise<T> { try { return await f(); } catch { await new Promise(r => setTimeout(r, 1200)); return f(); } }

  abrir(); $('carga').hidden = true;
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Depois da primeira imagem, o som e a corrida vem por tras.
  setTimeout(() => { void carregarSom(); void sossego(120).then(carregarJogo).catch(() => {}); }, 400);
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    /** Liga o laco de quadros de quem abriu com #manual. */
    rodar() { andando = requestAnimationFrame(girar); },
    folha: sheet, carregarJogo, avancar, get jogo() { return jogo; }, get som() { return audio; },
    /** Corre sozinho, no ritmo da fisica e sem desenhar, ate `seg` segundos ou a bandeirada. */
    robo(seg: number) { const r = jogo?.corrida; if (!r) return; r.autopilot = true; for (let n = 0; n < seg * 30 && !r.state[0]!.finished && (jogo!.phase === 'grid' || jogo!.phase === 'race'); n++) jogo!.quadroSemImagem(1 / 30); },
    /** Foto: a camera a `dist` metros do carro, girada `giro` a partir da traseira. `lado` afasta o carro do meio da imagem. */
    foto(giro: number, dist: number, alt: number, lado = 0, olho = .8, abre = 42) { jogo?.mirar((c, v) => { const a = v.yaw + Math.PI + giro, x = Math.sin(a), z = Math.cos(a); c.position.set(v.pos.x + x * dist, v.pos.y + alt, v.pos.z + z * dist); c.lookAt(v.pos.x + z * lado, v.pos.y + olho, v.pos.z - x * lado); c.fov = abre; c.updateProjectionMatrix(); }); },
    estado: () => { const r = jogo?.corrida, eu = r?.state[0]; return { fase, pausado, motor: jogo?.phase ?? '', folha: sheet.state, pista: sheet.track?.code ?? '', ajustes: sheet.settings, toque: cmd.toque, limpa, propria, lugar: eu?.pos ?? 0, volta: eu?.bestLap ?? 0, terminou: !!eu?.finished, pontos: r ? pontosAgora(r, referencia(r.track)) : 0, vel: r?.views[0]?.speed ?? 0, qualidade: jogo?.qualidade ?? '' }; },
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar); else Object.assign(window, { __quadro: quadro });
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  try { comecar(); } catch (e) { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); }
}, 30));
