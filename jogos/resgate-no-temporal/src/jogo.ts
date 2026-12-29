// Resgate no Temporal: ache os pescadores pelo sinalizador e leve todos ao farol antes do tempo acabar.
import { Scene, Vector3, WebGLRenderer } from 'three';
import './jogo.css';
import { criarComandos } from './comandos.ts';
import { criarMundo } from './mundo.ts';
import { BORDA, DURACAO, ILHA, LUGARES, Resgate, type Aviso } from './resgate.ts';
import { criarRumo } from './rumo.ts';
import { criarTexturas } from './texturas.ts';
import { StormAudio } from './nucleo/atmosphere/audio.ts';
import { Lightning } from './nucleo/atmosphere/lightning.ts';
import { rain } from './nucleo/atmosphere/rain.ts';
import { makeSky } from './nucleo/atmosphere/sky.ts';
import { Spray } from './nucleo/atmosphere/spray.ts';
import { makeBoat } from './nucleo/boat/boat.ts';
import { Ocean } from './nucleo/ocean/grid.ts';
import { Lens } from './nucleo/render/post.ts';
import { placeLights, worldUniforms } from './nucleo/render/world.ts';
import { Chase } from './nucleo/simulation/camera.ts';
import { clamp } from './nucleo/simulation/math.ts';
import { Vessel, type Helm } from './nucleo/simulation/vessel.ts';
import { criarMissoes } from '../../comum/missoes.ts';
import { criarRanking } from '../../comum/ranking.ts';
import { encerrarComCerteza, esconderSeta, linhaDaMeta, mostrarEstado, setasNasTelas } from '../../comum/menu-de-pausa.ts';
import { criarTutorial } from '../../comum/tutorial.ts';
import { colorir, cartaNoConvite, comecou, conviteDaPartida, desafioDe, diaDeHoje, fraseDoResultado, lerValor, registrar } from '../../comum/album.ts';
import { contarJogada } from '../../comum/contar.ts';
import { vigiarQueda } from '../../comum/controle-caiu.ts';
import { esconderAvisoDoTempo, mostrarAvisoDoTempo, OUTRO_DIA } from '../../comum/aviso-de-tempo.ts';
import { menosMovimento } from '../../comum/conforto.ts';
import { pararComAviso, protegerQuadro } from '../../comum/erro-no-meio.ts';
import { criarSubida, LISO } from '../../comum/nitidez.ts';
import { comecaMudo, ligarSom, passoNoVolume, volumeGeral } from '../../comum/som-geral.ts';
import { avisoDoTempo, contarTempo, fraseDoTempo, gravar, guardarTempo, jogouHoje, ler, maisTempo, podePedirMais, tempoAcabou } from '../../comum/tempo.ts';

const TESTE = import.meta.env.MODE === 'teste';
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
const HASH = new URLSearchParams(location.hash.slice(1));
const META = Math.min(999, Math.max(0, Math.floor(Number(HASH.get('meta'))) || 0));
/** Dia do desafio que veio no endereco, ou zero. O link de ontem ainda traz os mesmos botes, mas nao vale carta. */
const DIA = Math.min(99999, Math.max(0, Math.floor(Number(HASH.get('dia'))) || 0));
/** Quantos e preciso resgatar: passar o amigo ou chegar a meta do dia. */
const ALVO = META ? META + 1 : DIA ? desafioDe('resgate-no-temporal', DIA).meta : 0;
const pescadores = (n: number) => lerValor('resgate-no-temporal', n);
const relogio = (s: number) => { const t = Math.ceil(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

function semJogo(motivo: string) {
  const c = $('carga'), h = document.createElement('h2'), a = document.createElement('a'); c.hidden = false; c.setAttribute('role', 'alert');
  h.textContent = motivo; a.href = '/'; a.textContent = 'Sair'; c.querySelector('div')!.replaceChildren(h, a);
}

function comecar() {
  const celular = matchMedia('(pointer:coarse)').matches, calmo = menosMovimento();
  const tela = $<HTMLCanvasElement>('gl');
  const pintor = new WebGLRenderer({ canvas: tela, alpha: false, antialias: false, powerPreference: 'high-performance' });
  const hdr = pintor.extensions.has('EXT_color_buffer_float') || pintor.extensions.has('EXT_color_buffer_half_float');
  const mundo = worldUniforms(criarTexturas(pintor, celular)), oceano = new Ocean(pintor, mundo, hdr, celular), mar = oceano.sea;
  const barco = makeBoat(mundo), respingos = new Spray(mundo, celular), lente = new Lens(pintor, mundo, hdr, celular ? 2 : 4), som = new StormAudio(), lugar = criarMundo(mundo);
  const raio = new Lightning(mundo, ler('resgate-no-temporal.raios') ? ler('resgate-no-temporal.raios') === 'sim' : !calmo, 7), chuva = rain(mundo, celular), cena = new Scene();
  cena.add(makeSky(mundo), oceano.mesh, lugar.grupo, barco.group, respingos.group, raio.mesh, chuva);

  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, t = 0, relogioGeral = 0, robo = false;
  let navio = new Vessel(), olho = new Chase(), partida: Resgate | null = null;
  let suave = ler('resgate-no-temporal.suave') ? ler('resgate-no-temporal.suave') === 'sim' : calmo, recorde = Math.max(0, Math.floor(Number(ler('resgate-no-temporal.recorde'))) || 0);
  const jogando = () => fase === 'jogo' && !pausado, cmd = criarComandos(jogando);
  const tutorial = criarTutorial('resgate-no-temporal', () => cmd.temControle ? 'controle' : cmd.toque ? 'toque' : 'teclado');
  som.set(comecaMudo(), volumeGeral());

  // --- tamanho e qualidade: em aparelho lento, a imagem perde pontos ate o jogo andar liso
  const cheio = celular ? 1.3e6 : 2.3e6, limite = Math.min(devicePixelRatio || 1, 2);
  // O celular lembra a nitidez que aguentou. Os 3 primeiros segundos de cada partida nao contam: a carga engasga.
  const guardada = celular ? Number(ler('resgate-no-temporal.nitidez')) : 0; let naFase: Fase | '' = '';
  let escala = guardada >= .2 && guardada < 1 ? guardada : 1, media = 16, folga = 3000, larg = 1, alt = 1; mar.thrift = celular ? 1 : 0;
  function medir() {
    const l = larg = Math.max(1, document.documentElement.clientWidth), a = alt = Math.max(1, document.documentElement.clientHeight), k = Math.min(limite, Math.sqrt(cheio * escala / (l * a)));
    lente.resize(Math.round(l * k), Math.round(a * k)); olho.resize(l / a);
  }
  addEventListener('resize', () => { medir(); if (pausado) desenhar(0); }); medir();
  const subida = criarSubida(), guardar = () => { if (celular) gravar('resgate-no-temporal.nitidez', String(escala)); }; let conta = 0; if (escala < .5) chuva.visible = false;
  /** ms: o quadro inteiro. trabalho: a parte que o processador levou. */
  function cuidarDoQuadro(ms: number, trabalho: number) {
    if (naFase !== fase) { naFase = fase; folga = 3000; media = 16; }
    media += (Math.min(ms, 120) - media) * .04; conta += (Math.min(trabalho, 120) - conta) * .04; folga -= ms; if (folga > 0) return;
    if (media > 23) {
      // Com o processador no limite, tirar nitidez quase nao ajuda: poupa as contas do mar primeiro e nao borra tanto.
      const processador = conta > media * .6, piso = processador ? .5 : .2, poupar = processador && mar.thrift < 2; mar.thrift = 2;
      if (!poupar && escala > piso) { escala = Math.max(piso, escala * (media > 40 ? .5 : .72)); if (escala < .5) chuva.visible = false; medir(); guardar(); subida.caiu(); }
      folga = 1600; media = 18;
    } else if (media < LISO && escala < 1 && subida.liso(ms)) { escala = Math.min(1, escala * 1.2); chuva.visible = escala >= .5; medir(); guardar(); folga = 1600; }
  }

  // --- recados e placas que apontam o caminho
  let recadoAte = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = relogioGeral + seg; }
  const placas = Array.from({ length: 7 }, (_, i) => {
    const p = document.createElement('div'); p.className = i ? 'placa' : 'placa farol'; p.hidden = true;
    p.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2l8 18-8-5-8 5z"/></svg><b></b><span></span><em></em>'; $('placas').append(p);
    return { p, seta: p.firstElementChild as SVGElement, nome: p.children[1], longe: p.children[2], aviso: p.children[3] };
  });
  const v = new Vector3(), postas: { x: number; y: number }[] = [], usadas = new Set<number>();
  function placa(i: number, x: number, y: number, z: number, nome: string, urgente: boolean) {
    const o = placas[i], l = larg, a = alt, cam = olho.camera; v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); const atras = v.z > -1; v.applyMatrix4(cam.projectionMatrix);
    let px = v.x, py = v.y; if (atras) { px = -px; py = -Math.abs(py) - .3; }
    const mx = 1 - (i ? 136 : 164) / l, topo = 1 - 2 * (alt > larg ? 290 : 212) / a, baixo = -1 + 2 * (cmd.toque ? 256 : 60) / a;
    const fora = atras || Math.abs(px) > mx || py > topo || py < baixo; let giro = 180;
    if (fora) { giro = Math.atan2(px * l, py * a) * 180 / Math.PI; const k = Math.min(1, mx / Math.max(.001, Math.abs(px))); px = clamp(px, -mx, mx); py = clamp(atras ? baixo : py * k, baixo, topo); }
    // Uma placa nunca cobre a outra: a que chega depois se afasta para o meio da tela.
    const xi = (px + 1) / 2 * l, yi = (1 - py) / 2 * a, y1 = (1 - topo) / 2 * a - 1, y2 = (1 - baixo) / 2 * a + 1, dentro = xi > l / 2 ? -1 : 1; let x0 = xi, y0 = yi, coube = false;
    achou: for (let c = 0; c < 2; c++) for (let n = 0; n < 60; n++) {
      x0 = xi + dentro * 150 * c; y0 = yi + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 9;
      const meia = urgente ? 104 : 78;
      if (x0 > meia && x0 < l - meia && y0 >= y1 && y0 <= y2 && !postas.some(q => Math.abs(q.x - x0) < 150 && Math.abs(q.y - y0) < 34)) { coube = true; break achou; }
    }
    if (!coube) return;
    postas.push({ x: x0, y: y0 }); usadas.add(i);
    if (o.p.hidden) o.p.hidden = false; o.p.style.transform = `translate(${x0.toFixed(1)}px,${y0.toFixed(1)}px) translate(-50%,-50%)`;
    o.seta.style.transform = `rotate(${giro.toFixed(0)}deg)`; const m = `${Math.round(Math.hypot(x - navio.position.x, z - navio.position.z) / 10) * 10} m`; if (o.nome.textContent !== nome) o.nome.textContent = nome; if (o.longe.textContent !== m) o.longe.textContent = m; o.p.classList.toggle('urgente', urgente); const dica = urgente ? (i ? 'Corre!' : 'Cheio!') : ''; if (o.aviso.textContent !== dica) o.aviso.textContent = dica;
  }
  function painel() {
    const r = partida; if (!r) return;
    if (fase === 'jogo') { const m = missoes.ver(r.salvos, feitos); if (m) recado(m, 2.6); }
    $('salvos').textContent = String(r.salvos); $('resta').textContent = relogio(r.resta); $('resta').classList.toggle('pouco', r.resta < 20);
    [...$('lugares').children].forEach((e, i) => e.classList.toggle('cheio', i < r.aBordo)); $('lugares').setAttribute('aria-label', `A bordo: ${r.aBordo} de ${LUGARES}`);
    postas.length = 0; usadas.clear();
    if (r.aBordo) placa(0, 0, 38, 0, 'Farol', r.aBordo === LUGARES);
    if (r.aBordo < LUGARES) r.botes.map((b, i) => ({ b, i, d: Math.hypot(b.x - navio.position.x, b.z - navio.position.z) })).sort((m, n) => m.d - n.d).slice(0, 3).forEach(({ b, i }) => placa(i + 1, b.x, 7, b.z, String(b.gente), b.resta < 15));
    placas.forEach((o, i) => { if (!usadas.has(i) && !o.p.hidden) o.p.hidden = true; });
  }

  // --- partida
  /** Poe o barco na agua e deixa o mar correr um pouco, para nada comecar com um tranco. */
  function porNaAgua(x: number, z: number, rumo: number) {
    navio = new Vessel(); navio.position.set(x, 0, z); navio.heading = rumo; navio.speed = 9; olho = new Chase(); olho.resize(innerWidth / innerHeight); olho.virar(rumo);
    oceano.wash.clear(); respingos.resetSurface(); mar.force = suave ? .42 : .8;
    for (let i = 0; i < 10; i++) { mar.update(t, .05); navio.step(.05, mar, { thrust: .5, turn: 0 }); olho.update(navio, mar, .05); t += .05; }
  }
  const missoes = criarMissoes('resgate-no-temporal', DIA), feitos = () => ({ cheias: partida!.cheias, noFim: partida!.noFim, viagens: partida!.viagens, triz: partida!.triz, longe: partida!.longe });
  const ranking = criarRanking('resgate-no-temporal', $('ganhou'));
  function iniciar() {
    if (naTela()) return;
    partida = new Resgate(DIA || crypto.getRandomValues(new Uint32Array(1))[0]); vale = DIA === diaDeHoje(); porNaAgua(38, 84, 2.4); barco.crew(0); rumo.comecar(); fase = 'jogo'; pausado = false; cmd.soltar(); mostrarTelas(); som.unlock(); som.pause(false); comecou('resgate-no-temporal'); missoes.comecar(); contarJogada('resgate-no-temporal'); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    recado(ALVO ? `Resgate ${pescadores(ALVO)}!` : 'Siga as setas até os sinalizadores', 3.2); (document.activeElement as HTMLElement | null)?.blur();
  }
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(iniciar, META, DIA); else iniciar(); }
  function avisar(a: Aviso) {
    if (a.tipo === 'subiu') { recado(partida!.aBordo === LUGARES ? 'Barco cheio! Leve ao farol' : a.n > 1 ? `${a.n} a bordo!` : 'Mais um a bordo!'); som.tone(620, .16); som.tone(830, .22, .12); }
    else if (a.tipo === 'cheio') recado('Barco cheio! Leve ao farol');
    else if (a.tipo === 'entregou') { const s = partida!.salvos; recado(ALVO && s >= ALVO && s - a.n < ALVO ? 'Desafio vencido! Continue!' : a.extra ? `${pescadores(a.n)} no farol! +${a.extra} segundos` : `${pescadores(a.n)} no farol!`, 2.4); [523, 659, 784, 1047].slice(0, a.n + 1).forEach((n, i) => som.tone(n, .3, i * .11)); }
    // So avisa se a pessoa ia para la: o bote mais perto ou o que estava na frente. Nao passa por cima de outro recado.
    else if (partida!.aBordo < LUGARES && relogioGeral >= recadoAte) {
      const dx = a.x - navio.position.x, dz = a.z - navio.position.z, d = Math.hypot(dx, dz), q = Math.atan2(dx, -dz) - navio.heading;
      if (Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) < .4 || partida!.botes.every(b => Math.hypot(b.x - navio.position.x, b.z - navio.position.z) > d)) recado('Outro barco já buscou esse pessoal', 2.4);
    }
    if (a.tipo !== 'cheio') barco.crew(partida!.aBordo);
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [];
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarSalvos() {
    const n = partida!.salvos, novo = n > recorde; if (novo) { recorde = n; gravar('resgate-no-temporal.recorde', String(n)); }
    const premio = registrar('resgate-no-temporal', n, vale ? DIA : null, feitos()); missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && partida?.salvos) guardarSalvos(); };
  /** encerrou: a pessoa parou antes do fim, e o texto nao pode dizer que outro barco buscou alguem. */
  function terminar(encerrou = false) {
    fase = 'fim'; guardarTempo(); const r = partida!, { n, novo, premio } = guardarSalvos(); ganhas = [];
    $('titulo').textContent = n ? pescadores(n) : encerrou ? 'Partida encerrada' : 'Quase!'; $('titulo').className = 'fim';
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou os ${pescadores(META)}.` : `Faltou resgatar mais ${META - n + 1} para vencer o desafio. Tente de novo!`)
      : novo ? 'Todo mundo seco e em terra firme.' : r.aBordo ? `Mais ${r.aBordo} já ${r.aBordo === 1 ? 'estava' : 'estavam'} a bordo. Volte ao farol um pouco antes!` : 'Outro barco buscou quem faltava. Todo mundo está bem.';
    if (encerrou && !META && !novo) $('texto').textContent = `Você encerrou antes do fim.${r.aBordo ? ` Mais ${r.aBordo} já ${r.aBordo === 1 ? 'estava' : 'estavam'} a bordo.` : ' Quando quiser, tente de novo!'}`;
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${pescadores(recorde)}`; $('recorde').hidden = !recorde;
    const frase = fraseDoResultado('resgate-no-temporal', premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Jogar de novo';
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida('resgate-no-temporal', n, DIA || null);
    ranking.oferecer(n); mostrarTelas(); som.tone(784, .5); som.tone(1047, .7, .18);
  }
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    return fim;
  }
  function mostrarTelas() {
    const menu = fase !== 'jogo', fim = menu && naTela();
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('toque').hidden = menu || pausado || !cmd.toque; $('hud').classList.toggle('alto', innerHeight > innerWidth); esconderSeta(!menu && !pausado);
    $('dica').textContent = cmd.temControle ? 'Analógico esquerdo vira o barco, RT (R2) acelera.' : cmd.toque ? 'O barco anda sozinho. Você só vira.' : 'Setas ou WASD levam o barco.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, quem já chegou ao farol continua contando.'; opcoes();
      const salvos = partida?.salvos ?? 0; mostrarEstado(String(salvos), salvos === 1 ? 'pescador no farol' : 'pescadores no farol', linhaDaMeta(ALVO ? pescadores(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? pescadores(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { for (const [id, on] of [['raios', raio.enabled], ['suave', suave]] as const) $(id).setAttribute('aria-pressed', String(on)); }
  function pausar(x: boolean) { if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; cmd.soltar(); guardarTempo(); som.pause(x); mostrarTelas(); }

  $('jogar').addEventListener('click', jogar);
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; som.pause(false); terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return som.silent; }, ajustar(mudo) { som.set(mudo, volumeGeral()); if (jogando()) som.unlock(); } });
  $('raios').addEventListener('click', () => { raio.enabled = !raio.enabled; gravar('resgate-no-temporal.raios', raio.enabled ? 'sim' : 'nao'); opcoes(); });
  $('suave').addEventListener('click', () => { suave = !suave; gravar('resgate-no-temporal.suave', suave ? 'sim' : 'nao'); opcoes(); });
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); pausar(!pausado); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (jogando()) som.unlock(); }, { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.toque && jogando()) { pausar(true); desenhar(0); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (jogando()) pausar(true); else som.pause(true); } else if (pausado) desenhar(0); else som.pause(false); });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = (motivo: 'erro' | 'video') => { pintor.setAnimationLoop(null); pararComAviso(motivo, () => { guardarNoMeio(); fase = 'fim'; som.pause(true); }); };
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); pararJogo('video'); });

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
    if (b.passo) l[(Math.max(0, i) + b.passo + l.length) % l.length].focus(); else if (b.confirma) (l[i] ?? l[0]).click();
  }
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; if (jogando()) $('toque').hidden = !cmd.toque; }, true);

  /** Piloto automatico: passeia ao fundo da abertura e joga nos testes. */
  function piloto(): Helm {
    const p = navio.position, r = partida; let x = 0, z = 0;
    if (!r) { const a = Math.atan2(p.x, -p.z) + .5; x = Math.sin(a) * 105; z = -Math.cos(a) * 105; }
    else if (r.aBordo < LUGARES && !(r.aBordo && r.resta < 25) && r.botes.length) { const b = [...r.botes].sort((m, n) => Math.hypot(m.x - p.x, m.z - p.z) - Math.hypot(n.x - p.x, n.z - p.z))[0]; x = b.x; z = b.z; }
    let quer = Math.atan2(x - p.x, p.z - z); const d = Math.hypot(p.x, p.z), fora = Math.atan2(p.x, -p.z);
    if (d < 80 && (x || z)) { const e = Math.atan2(Math.sin(quer - fora), Math.cos(quer - fora)); if (Math.abs(e) > 1.45) quer = fora + Math.sign(e) * 1.45; }
    const e = Math.atan2(Math.sin(quer - navio.heading), Math.cos(quer - navio.heading)), perto = Math.hypot(x - p.x, z - p.z) < 70;
    return { turn: clamp(e * 2.2, -1, 1), thrust: r ? (perto && Math.abs(e) > .5 ? .35 : 1) : .5 };
  }
  /** As pedras do farol e o costao seguram o barco sem machucar ninguem. */
  function pedras() {
    const p = navio.position, d = Math.hypot(p.x, p.z), longe = d > BORDA, fim = longe ? BORDA : ILHA + 5; if (!longe && d >= fim) return;
    const k = fim / Math.max(.01, d); p.x *= k; p.z *= k; if (navio.speed > 5) { navio.speed *= .45; navio.impact = 1; if (fase === 'jogo') recado(longe ? 'Costão à vista! Dê meia-volta' : 'Cuidado com as pedras!'); }
  }
  function mover(dt: number) {
    t += dt; mundo.uTime.value = t; mar.update(t, dt); navio.step(dt, mar, robo || fase !== 'jogo' ? piloto() : cmd.leme()); pedras();
    if (fase === 'jogo' && partida) { for (const a of partida.passo(dt, navio.position.x, navio.position.z)) avisar(a); if (partida.acabou) terminar(); else rumo.passo(dt, partida, navio.position.x, navio.position.z, navio.heading); }
  }
  const rumo = criarRumo(texto => { $('rumo').textContent = texto; });
  let trovao = 0;
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    relogioGeral += dt; menus(dt); if (pausado || tutorial.aberto) return;
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    mover(dt); olho.update(navio, mar, dt); trovao = raio.update(t, olho.camera.position, navio.position);
    respingos.update(navio, mar, olho.camera.position, t, dt); som.update(t, navio, mar.surge, trovao, olho.camera, raio.mesh.position);
    if (recadoAte && relogioGeral > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  function desenhar(dt: number) {
    barco.update(navio, t, pintor); placeLights(mundo, navio); oceano.upload(pintor, navio, t); mundo.uStorm.value = mar.surge; lugar.atualizar(partida, mar, t);
    olho.camera.updateMatrixWorld(); if (fase === 'jogo') painel(); lente.render(cena, olho.camera, dt);
  }

  let ultimo = 0;
  // Na abertura e no resultado, metade dos quadros basta. Na pausa, a ultima imagem fica na tela.
  const quadro = (agora: number) => { const menu = fase !== 'jogo'; if (menu && agora - ultimo < 30) return; const inicio = performance.now(), real = agora - (ultimo || agora), ms = Math.min(250, real), dt = Math.min(.067, ms / 1000); ultimo = agora; avancar(dt, real / 1000); if (pausado) return; desenhar(dt); if (ms && !(menu && ms < 40)) cuidarDoQuadro(ms, performance.now() - inicio); };
  if (META) $('texto').textContent = `Você foi desafiado! Resgate mais de ${pescadores(META)} antes do tempo acabar.${cartaNoConvite('resgate-no-temporal', DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: resgate ${pescadores(ALVO)} e ganhe uma carta surpresa.` : `Desafio de outro dia: resgate ${pescadores(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (ALVO) $('rotulo').textContent = `de ${ALVO}`;
  if (recorde) { $('recorde').textContent = `Seu recorde: ${pescadores(recorde)}`; $('recorde').hidden = false; }
  porNaAgua(20, 105, 1.4); avancar(1 / 60); desenhar(0); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  if (TESTE) Object.assign(window, { __mar: {
    avancar, desenhar,
    /** Joga sozinho, pelo mesmo caminho de quem joga, sem desenhar. */
    robo(seg: number) { robo = true; for (let n = 0; n < seg * 30 && fase === 'jogo'; n++) mover(1 / 30); olho.update(navio, mar, 1 / 30); },
    solo() { robo = false; },
    estado: () => ({ fase, pausado, x: navio.position.x, z: navio.position.z, rumo: navio.heading, v: navio.speed, salvos: partida?.salvos ?? 0, aBordo: partida?.aBordo ?? 0, resta: partida?.resta ?? DURACAO, viagem: partida?.viagem ?? 0, botes: partida?.botes.length ?? 0, toque: cmd.toque, media, escala, conta, poupa: mar.thrift, suave, raios: raio.enabled }),
    foto(giro: number, dist: number, alt: number, x = navio.position.x, z = navio.position.z, mira = 3, naOnda = false) { desenhar(1 / 60); const c = olho.camera, h = naOnda ? mar.height(x, z) : 0; c.position.set(x + Math.sin(giro) * dist, alt + h, z + Math.cos(giro) * dist); c.lookAt(x, mira + h, z); c.updateMatrixWorld(); lente.render(cena, c, 1 / 60); },
    botes: () => partida?.botes.map(b => ({ ...b })) ?? [],
  } });
  if (!(TESTE && HASH.has('manual'))) pintor.setAnimationLoop(protegerQuadro(quadro, () => pararJogo('erro')));
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para o aviso de carga aparecer.
requestAnimationFrame(() => setTimeout(() => {
  try { comecar(); } catch (e) { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo em 3D.'); }
}, 30));
