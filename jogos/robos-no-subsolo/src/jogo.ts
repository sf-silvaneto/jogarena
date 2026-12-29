// Robos no Subsolo, versao modificada do Hollowcore, de Kevin Ngo (MIT). Este arquivo liga a partida as pecas comuns da Jogarena:
// telas, tutorial, pausa, som, ranking, desafio do dia, limite de tempo, controle e aviso de erro. O jogo em si esta em descida/.
import './jogo.css';
import { criarBotoes } from './comandos.ts';
import { AudioEngine } from './descida/audio/audio';
import { Radio } from './descida/audio/radio';
import { GUN_ORDER, GUNS, IMPLANTS, type AmmoKind, type GunId } from './descida/data/defs';
import { FLOORS, themeFor } from './descida/data/themes';
import { ARC_CD, FLARE_CD, Game, type GameEvent, type GameInput } from './descida/game/game';
import { TD_GUN_Y, TD_WALL_H, TopDown } from './descida/game/topdown';
import { DEFAULTS, Input } from './descida/input/input';
import { loadDecals, loadFaces, loadFloorDecals, loadPropTextures, loadWorldAtlas, loadZoneTextures, makeNoiseTexture, setMaxAnisotropy, surfaceTones, ZONE_LAYERS } from './descida/render/assets';
import { Cast } from './descida/render/cast';
import { Renderer } from './descida/render/renderer';
import { Hud } from './descida/ui/hud';
import { generateFloor } from './descida/gen/dungeon';
import { Level } from './descida/world/level';
import { PROP_TEX } from './descida/world/props';
import { CELL } from './descida/world/types';
import { errar, jogarSozinho } from './sozinho.ts';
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
const ID = 'robos-no-subsolo' satisfies Jogo;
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

/** Os robos, a Rin e o que se apanha do chao. */
const MODELOS = ['rin', 'warden', 'skitter', 'kite', 'doll', 'spindle', 'ox', 'matriarch', 'sentry', 'bulwark', 'mortar', 'gnat', 'lancer', 'tick', 'ram', 'auger', 'brood', ...['health', 'healthBig', 'armor', 'armorBig', 'ammoBullets', 'ammoShells', 'ammoCells', 'wKestrel', 'wBreaker', 'wLance'].map(k => 'pk_' + k)];
/** O desenho de cada implante, do original. */
const ICONES: Record<string, string> = {
  reflex: '<path d="M4 6l6 6-6 6"/><path d="M11 6l6 6-6 6"/><path d="M20 5v14"/>',
  frame: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M12 8.5v7"/><path d="M8.5 12h7"/>',
  weave: '<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><path d="M12 3v18"/><path d="M4.2 7.5l15.6 9"/><path d="M19.8 7.5l-15.6 9"/>',
  target: '<circle cx="12" cy="12" r="6.5"/><path d="M12 2v5"/><path d="M12 17v5"/><path d="M2 12h5"/><path d="M17 12h5"/><path d="M12 11.2v1.6"/>',
  cycler: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 3.5v4h-4"/><path d="M12 8v4l3 2"/>',
  mags: '<path d="M8 3h7l2 18h-8z"/><path d="M9 7.5h7"/><path d="M9.3 11.5h7"/><path d="M9.6 15.5h7"/>',
  nanite: '<path d="M2 13h5l2.2-5 3.6 10 2.2-5H22"/>',
  leech: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/><path d="M12 11v6"/><path d="M9 14h6"/>',
  servo: '<path d="M3 8h8"/><path d="M1.5 12h9.5"/><path d="M3 16h8"/><path d="M14 6l6 6-6 6"/>',
  scav: '<path d="M4 8l8-4 8 4v8.5l-8 4-8-4z"/><path d="M4 8l8 4 8-4"/><path d="M12 12v8.5"/>',
};
/** Degraus de nitidez: [quanto da tela desenha, reflexo, sombra de contato e contorno]. */
const NIVEIS_PC = [[1, .5, true], [.85, .45, true], [.7, .4, true], [.6, .35, false], [.5, .3, false]] as const;
const NIVEIS_CELULAR = [[1, .35, false], [.86, .35, false], [.74, .3, false], [.62, .3, false], [.5, .25, false]] as const;
/** O que a Rin leva para o andar seguinte: e o que volta quando a pessoa tenta o andar de novo. */
interface Bagagem { hp: number; maxHp: number; armor: number; guns: GunId[]; gun: GunId; mag: Record<GunId, number>; ammo: Record<AmmoKind, number>; implants: Record<string, number>; od: number; score: number; stats: Game['stats']; fatos: Game['fatos'] }

async function comecar() {
  const calmo = menosMovimento(), leve = matchMedia('(hover:none) and (pointer:coarse)').matches;
  let tremor = ler(`${ID}.tremor`) ? ler(`${ID}.tremor`) === 'sim' : !calmo, mira = ler(`${ID}.mira`) !== 'nao', miraMouse = ler(`${ID}.mira-mouse`) === 'sim', comMusica = ler(`${ID}.musica`) !== 'nao', mudo = comecaMudo();
  const NIVEIS = leve ? NIVEIS_CELULAR : NIVEIS_PC, tela = $<HTMLCanvasElement>('cena');
  const qualidade = { half: leve, scale: NIVEIS[0][0] as number, maxDpr: 2, reflections: true, reflScale: NIVEIS[0][1] as number, msaa: leve ? 2 : 4, fino: !leve };
  const imagem = new Renderer(tela, qualidade); imagem.resize(); setMaxAnisotropy(imagem.gl.capabilities.getMaxAnisotropy()); imagem.setNoise(makeNoiseTexture());

  // --- carga: so a zona do primeiro andar. As outras vem durante a partida.
  const zonas = new Map<string, ReturnType<typeof loadZoneTextures>>(), zona = (dir: string, um = () => {}) => { let z = zonas.get(dir); if (!z) { z = loadZoneTextures(dir, qualidade.half, um); zonas.set(dir, z); z.catch(() => zonas.delete(dir)); } return z; };
  const semente = () => DIA ? Math.imul(DIA, 2654435761) >>> 2 : crypto.getRandomValues(new Uint32Array(1))[0]! >>> 2;
  let proxima = semente(), feito = 0; const total = ZONE_LAYERS + MODELOS.length + 6, um = () => { feito++; const k = Math.min(1, feito / total); $('carga').style.setProperty('--ready', String(Math.max(.05, k))); const p = $('carga').querySelector('.c-parte'); if (p) p.textContent = `${Math.round(k * 100)}%`; };
  const conta = <T>(p: Promise<T>) => p.then(x => { um(); return x; }), elenco = new Cast(imagem.U);
  const [atlas, placas, rostos] = await Promise.all([
    conta(loadWorldAtlas(qualidade.half, () => {})), conta(loadDecals(qualidade.half)), conta(loadFaces().catch(() => null)),
    conta(loadPropTextures(PROP_TEX.length, qualidade.half).then(t => imagem.setPropTextures(t))), conta(loadFloorDecals(qualidade.half).then(t => { if (t) imagem.setFloorDecalAtlas(t); })),
    zona(themeFor(1, proxima).dir, um), elenco.load(MODELOS, um),
  ]);
  const cima = new TopDown({}); cima.cam = imagem.camera; cima.canvas = tela; imagem.setSpritePages(atlas.pages); imagem.setCast(elenco);
  const som = new AudioEngine(), cmd = new Input(tela, { ...DEFAULTS, assist: mira, assistMouse: miraMouse }, $('toque')), painelVerde = new Hud(rostos, $('hud')), botoes = criarBotoes(); $('hud').prepend(painelVerde.root); painelVerde.show(true);
  const radio = new Radio(som, (quem, texto, seg) => { painelVerde.radio(quem, texto, seg); $('falado').textContent = `${quem}: ${texto}`; }, () => painelVerde.radioOff());
  painelVerde.onReload = () => cmd.queue('KeyR'); painelVerde.onGun = i => cmd.queue('Digit' + (i + 1));

  type Fase = 'abertura' | 'jogo' | 'fim';
  let fase: Fase = 'abertura', pausado = false, esgotou = false, vale = false, robo = false, t = 0;
  let partida!: Game, bagagem: Bagagem | null = null, elevador = -1, caiuHa = -1, clareia = false, descendo = false, escolhendo = false, vez = 0;
  const criar = (s: number) => {
    const g = new Game(atlas, s); g.td = cima; g.sound = (n, x, z, v) => som.play(n, x, z, v ?? 1); g.near = (n, v) => som.near(n, v ?? 1); return g;
  };
  const guardarBagagem = (): Bagagem => { const g = partida, p = g.player; return { hp: p.hp, maxHp: p.maxHp, armor: p.armor, guns: [...p.guns], gun: p.gun, mag: { ...p.mag }, ammo: { ...p.ammo }, implants: { ...p.implants }, od: g.od, score: g.score, stats: { ...g.stats }, fatos: { ...g.fatos } }; };
  const abrirBagagem = (b: Bagagem) => { const g = partida, p = g.player; Object.assign(p, { hp: b.hp, maxHp: b.maxHp, armor: b.armor, guns: new Set(b.guns), gun: b.gun, mag: { ...b.mag }, ammo: { ...b.ammo }, implants: { ...b.implants } }); g.od = b.od; g.score = b.score; Object.assign(g.stats, b.stats); Object.assign(g.fatos, b.fatos); };
  /** Monta um andar e deixa a zona do seguinte baixando. */
  async function andar(n: number) {
    const g = partida, esta = ++vez, tema = themeFor(n, g.seed); descendo = true;
    const espera = setTimeout(() => { if (esta === vez) $('descendo').hidden = false; }, 250);
    try {
      const imagens = await zona(tema.dir); if (esta !== vez) return false;
      g.setupFloor(n); imagem.setFloor(g.plan, g.theme, g.lm, imagens, placas, { wallH: TD_WALL_H }); g.fx.tones = surfaceTones(imagens); g.fx.shards = imagem.shards; g.propHost = { geo: imagem.propGeo, hide: i => imagem.hideProp(i) }; cima.snap();
      const depois = n < FLOORS ? themeFor(n + 1, g.seed).dir : ''; if (depois && fase === 'jogo') zona(depois).catch(() => {});
      for (const [dir, z] of zonas) if (dir !== tema.dir && dir !== depois) { zonas.delete(dir); z.then(x => x.dispose()).catch(() => {}); }
      bagagem = guardarBagagem(); elevador = caiuHa = -1; g.fade = fase === 'jogo' ? 0 : 1; clareia = fase === 'jogo';
      return true;
    } finally { clearTimeout(espera); if (esta === vez) { descendo = false; $('descendo').hidden = true; } }
  }
  partida = criar(proxima); await andar(1);
  // Na abertura, a Rin espera no meio da primeira sala, de frente para quem olha.
  { const p = partida.player, s = partida.plan.rooms.find(r => r.kind === 'start'); if (s && partida.level.free(s.cx, s.cz, .5)) { p.x = s.cx; p.z = s.cz; } p.yaw = Math.PI; cima.snap(); }
  let recorde = Math.max(0, Math.floor(Number(ler(`${ID}.recorde`))) || 0);
  const jogando = () => fase === 'jogo' && !pausado && !descendo && !escolhendo && !esgotou;
  const tutorial = criarTutorial(ID, () => cmd.device === 'pad' ? 'controle' : cmd.device === 'touch' ? 'toque' : 'teclado');

  // No celular em pe, os comandos ficam em uma faixa embaixo, e a imagem ocupa o resto.
  function ajeitar() { const toque = cmd.device === 'touch', emPe = toque && innerHeight > innerWidth && fase === 'jogo'; document.body.classList.toggle('touch', toque); document.body.classList.toggle('upright', emPe); cmd.setUpright(emPe); painelVerde.setUpright(emPe); imagem.resize(); }
  let aparelho = ''; const mudouAparelho = () => { if (cmd.device === aparelho) return; aparelho = cmd.device; ajeitar(); if (fase === 'jogo') $('toque').hidden = pausado || aparelho !== 'touch'; };
  cmd.onAny = mudouAparelho; ajeitar(); addEventListener('resize', () => { ajeitar(); desenhar(); });
  // Sem a placa de video nao ha o que mostrar. Quando ela volta, a pagina recomeca, com o que ja foi feito guardado.
  tela.addEventListener('webglcontextlost', e => { e.preventDefault(); pausar(true); }); tela.addEventListener('webglcontextrestored', () => { guardarNoMeio(); location.reload(); });

  // --- recados
  let recadoAte = 0;
  function recado(texto: string, seg = 1.8) { const r = $('recado'); r.textContent = texto; r.className = 'vivo'; recadoAte = t + seg; }
  function painel(dt: number) {
    const m = missoes.ver(partida.score, feitos); if (m) { venceu ||= m.startsWith('Desafio'); recado(m, 2.8); $('falado').textContent = m; }
    if (ALVO && !venceu && partida.score >= ALVO) { venceu = true; recado('Desafio vencido! Continue!', 2.4); $('falado').textContent = 'Desafio vencido!'; }
    const g = partida, p = g.player, b = cmd.spellBtns; painelVerde.device = cmd.device; painelVerde.update(g, dt, !!g.target && g.mode === 'play');
    b.Arc.classList.toggle('wait', g.arcCd > 0); b.Flare.classList.toggle('wait', g.flareCd > 0); b.Over.classList.toggle('full', g.od >= 1); cmd.dashBtn.classList.toggle('wait', p.dashCd > 0);
    b.Arc.style.setProperty('--k', String(1 - Math.max(0, g.arcCd) / ARC_CD)); b.Flare.style.setProperty('--k', String(1 - Math.max(0, g.flareCd) / FLARE_CD)); b.Over.style.setProperty('--k', String(g.od));
    const alvo = (cmd.device === 'mouse' && cmd.cursorAt()) || cima.screenOf(cima.aimX, TD_GUN_Y, cima.aimZ); painelVerde.reticle(alvo && alvo.y < tela.clientHeight ? alvo : null, g.mode === 'play' && p.alive);
  }

  // --- partida
  const missoes = criarMissoes(ID, DIA);
  const ranking = criarRanking(ID, $('ganhou'));
  /** `deNovo`: na partida livre, recomeca o andar em que a pessoa caiu, com o que ela tinha ao chegar nele. */
  function iniciar(deNovo = false) {
    if (naTela()) return;
    const n = deNovo && bagagem ? partida.depth : 1, mala = deNovo ? bagagem : null;
    partida = criar(deNovo ? partida.seed : fase === 'abertura' ? proxima : (proxima = semente())); if (mala) abrirBagagem(mala);
    vale = DIA === diaDeHoje(); venceu = false; fase = 'jogo'; pausado = escolhendo = false; $('implante').hidden = true;
    if (deNovo) radio.clear(); else radio.newRun(); cmd.reset(); ajeitar(); mostrarTelas(); som.unlock(); ouvir();
    andar(n).then(ok => { if (ok) { musica(partida.theme.music, 2.5); mostrarTelas(); } }).catch(semAndar);
    comecou(ID); missoes.comecar(); contarJogada(ID); ranking.comecar(DIA);
    if (DIA && !vale) mostrarAvisoDoTempo(OUTRO_DIA);
    if (ALVO && !deNovo) recado(`${FACA} ${valor(ALVO)}!`, 3); (document.activeElement as HTMLElement | null)?.blur();
  }
  /** A internet caiu entre um andar e outro: guarda os pontos e explica. */
  const semAndar = (e: unknown) => { console.error(e); if (fase === 'jogo') { guardarNoMeio(); fase = 'fim'; } $('descendo').hidden = true; semJogo('Sem internet para baixar o próximo andar. Seus pontos ficaram guardados.'); };
  function jogar() { if (!naTela() && !tutorial.visto) tutorial.primeira(() => iniciar(), META, DIA); else iniciar(); }
  const tremer = (k: number) => {
    if (cmd.device === 'touch') { if (tremor) navigator.vibrate?.(Math.round(18 + 30 * k)); return; }
    if (cmd.device === 'pad' && tremor) for (const p of navigator.getGamepads?.() ?? []) void (p as any)?.vibrationActuator?.playEffect?.('dual-rumble', { startDelay: 0, duration: Math.round(90 + 120 * k), weakMagnitude: .35 + .4 * k, strongMagnitude: .2 + .6 * k })?.catch?.(() => {});
  };
  /** Desligada na pausa, so a musica cala: tiros, passos e radio continuam. */
  const tocarMusica = () => som.setVolumes(comMusica ? .8 : 0, som.volSfx); tocarMusica();
  let tocando = ''; const musica = (nome: string, seg: number) => { tocando = nome; som.setMusic(nome, seg); };
  function avisar(e: GameEvent) {
    switch (e.type) {
      case 'banner': $('falado').textContent = e.sub ? `${e.title}. ${e.sub}` : e.title; painelVerde.event(e); break;
      case 'hit': case 'pickup': case 'chain': painelVerde.event(e); break;
      case 'hurt': painelVerde.event(e); if (e.dmg >= 9) som.stun(Math.min(1, Math.max(.25, (e.dmg - 6) / 14))); tremer(Math.min(1, Math.max(.25, e.dmg / 14))); break;
      case 'boss': musica(e.on ? 'boss' : partida.theme.music, e.on ? 1 : 3); break;
      case 'lift': elevador = 0; musica('lift', 2.5); break;
      case 'dead': caiuHa = 0; musica('', 2.5); radio.clear(); break;
      case 'radio': radio.say(e.line, e.delay, e.ttl); break;
      case 'won': terminar(); break;
    }
  }
  /** Entre um andar e outro, a pessoa escolhe um de tres implantes. No desafio, os tres sao os mesmos para todos. */
  function oferecerImplante() {
    const g = partida, n = g.depth + 1; escolhendo = true; $('implante-texto').textContent = `Próxima parada: andar ${n} de ${FLOORS}`;
    $('cartas').replaceChildren(...g.implantChoices(3).map((x, i) => {
      const b = document.createElement('button'), tem = g.player.implants[x.id] ?? 0; b.type = 'button'; b.dataset.implante = x.id;
      b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[x.id]}</svg><strong></strong><span></span>${tem ? `<small>Você já tem ${tem}. Este soma.</small>` : ''}`; b.querySelector('strong')!.textContent = `${i + 1}. ${x.name}`; b.querySelector('span')!.textContent = x.text;
      b.addEventListener('click', () => instalar(x.id)); return b;
    }));
    mostrarTelas(); ($('cartas').firstChild as HTMLElement).focus({ preventScroll: true });
  }
  function instalar(id: string) {
    if (!escolhendo || pausado || descendo || telaHa < .35) return; escolhendo = false; partida.applyImplant(id); som.play('implant', undefined, undefined, .8); $('implante').hidden = true;
    andar(partida.depth + 1).then(ok => { if (ok) { musica(partida.theme.music, 2.5); cmd.reset(); mostrarTelas(); } }).catch(semAndar);
  }
  /** Cartas ganhas por quem recomecou no meio: aparecem no proximo resultado. */
  let ganhas: string[] = [], venceu = false;
  /** O que as conquistas, as estrelas e as missoes medem. */
  const feitos = () => { const g = partida, s = g.stats, f = g.fatos; return { robos: s.kills, sequencia: s.chain, andar: g.depth, salas: f.salas, intactas: f.intactas, guardioes: f.guardioes, cofres: f.cofres, relampago: f.relampagos, armas: f.armas, descarga: f.descarga, choque: f.choque, pontaria: s.shots >= 60 ? Math.floor(s.hits / s.shots * 100) : 0, nucleo: Number(g.mode === 'won') }; };
  /** Guarda recorde, desafio e cartas. Vale tambem para quem recomeca ou sai no meio. */
  function guardarPontos() {
    const n = partida.score, novo = n > recorde; if (novo) { recorde = n; gravar(`${ID}.recorde`, String(n)); }
    // Os feitos que as conquistas medem (o "mede" de jogos/comum/album.ts) vao no ultimo argumento.
    const premio = registrar(ID, n, vale ? DIA : null, feitos()); missoes.ver(n, feitos, true); ganhas = premio.novas = [...ganhas, ...premio.novas]; return { n, novo, premio };
  }
  const guardarNoMeio = () => { if (fase === 'jogo' && partida.score) guardarPontos(); };
  /** encerrou: a pessoa parou antes do fim, e isso nao pode aparecer como derrota. */
  function terminar(encerrou = false) {
    fase = 'fim'; vez++; descendo = escolhendo = false; $('descendo').hidden = $('implante').hidden = true; guardarTempo(); const { n, novo, premio } = guardarPontos(), g = partida, ganhou = g.mode === 'won'; ganhas = []; radio.clear(); musica('title', 3);
    $('titulo').textContent = n ? valor(n) : encerrou ? 'Partida encerrada' : 'Quase!'; $('titulo').className = 'fim';
    $('texto').textContent = META ? (n > META ? `Desafio vencido! Você passou a marca de ${valor(META)}.` : `Faltou pouco: são mais ${valor(META - n + 1)} para vencer o desafio. Tente de novo!`)
      : ganhou ? `Você derrotou a Matriarca e parou o núcleo, com ${g.stats.kills} robôs destruídos!` : encerrou ? 'Você encerrou antes da hora. Quando quiser, tente de novo!' : `Você caiu no andar ${g.depth} de ${FLOORS}, com ${g.stats.kills} ${g.stats.kills === 1 ? 'robô destruído' : 'robôs destruídos'}.`;
    $('recorde').textContent = novo ? 'Novo recorde!' : `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = !recorde;
    const frase = fraseDoResultado(ID, premio); $('ganhou').hidden = !frase; $('ganhou').firstChild!.textContent = frase + ' '; $('jogar').textContent = 'Jogar de novo';
    // Na partida livre, quem caiu do segundo andar em diante pode tentar o mesmo andar, com os pontos que tinha ao chegar nele.
    andarDeNovo.hidden = !!DIA || ganhou || encerrou || g.depth < 2; andarDeNovo.textContent = `Tentar o andar ${g.depth} de novo`;
    $('desafiar').hidden = !n; $<HTMLAnchorElement>('desafiar').href = conviteDaPartida(ID, n, DIA || null);
    ranking.oferecer(n); ajeitar(); mostrarTelas();
  }
  const andarDeNovo = document.createElement('button'); andarDeNovo.id = 'andar-de-novo'; andarDeNovo.type = 'button'; andarDeNovo.className = 'segundo'; andarDeNovo.hidden = true; andarDeNovo.addEventListener('click', () => iniciar(true)); $('jogar').after(andarDeNovo);
  /** Prepara a abertura e o resultado conforme o limite do dia. Verdadeiro se nao pode mais jogar hoje. */
  function naTela() {
    guardarTempo(); const fim = tempoAcabou();
    $('jogar').hidden = fim; $('tela-tempo').hidden = !fim && jogouHoje() < 60; $('tela-tempo').textContent = fraseDoTempo() + (fim ? ' O limite de hoje acabou. Até amanhã!' : '');
    if (fim) andarDeNovo.hidden = true;
    return fim;
  }
  function mostrarTelas() {
    const menu = fase !== 'jogo', fim = menu && naTela(), toque = cmd.device === 'touch';
    $('tela').hidden = !menu; $('hud').hidden = menu; $('pausa').hidden = !pausado; $('implante').hidden = menu || !escolhendo; $('toque').hidden = menu || escolhendo || !toque; esconderSeta(!menu && !pausado && !escolhendo); cmd.setEnabled(jogando());
    $('dica').textContent = cmd.device === 'pad' ? 'Analógico esquerdo: anda. Direito: mira. RT (R2): atira. A (✕): rola.' : toque ? 'Polegar esquerdo: anda. Direito: mira e atira.' : 'WASD: anda. Mouse: mira e atira. Espaço: rola.';
    if (pausado) {
      $('esgotou').hidden = !esgotou; $('continuar').hidden = esgotou; $('recomecar').hidden = esgotou; $('mais-tempo').hidden = !esgotou || !podePedirMais(); $('pausa-tempo').textContent = fraseDoTempo() + ' Se você recomeçar ou sair, os pontos desta partida continuam valendo.'; opcoes();
      mostrarEstado(partida.score.toLocaleString('pt-BR'), REGRAS[ID].unidade[partida.score === 1 ? 0 : 1], linhaDaMeta(ALVO ? valor(ALVO) : '', !META && DIA === diaDeHoje(), recorde ? valor(recorde) : ''));
      $(esgotou ? (podePedirMais() ? 'mais-tempo' : 'encerrar') : 'continuar').focus({ preventScroll: true });
    } else if (menu) $(fim ? 'voltar' : 'jogar').focus({ preventScroll: true });
  }
  function opcoes() { for (const [id, x] of [['musica', comMusica], ['mira', mira], ['mira-mouse', miraMouse], ['tremor', tremor]] as const) $(id).setAttribute('aria-pressed', String(x)); $('mira').hidden = cmd.device === 'mouse'; $('mira-mouse').hidden = cmd.device !== 'mouse'; }
  function pausar(x: boolean) {
    if (fase !== 'jogo' || (!x && esgotou)) return; pausado = x; guardarTempo(); if (!x) { som.unlock(); cmd.reset(); } ouvir(); mostrarTelas();
    if (!x && escolhendo) ($('cartas').firstChild as HTMLElement | null)?.focus({ preventScroll: true });
  }

  // --- botoes, teclas e troca de aba
  $('jogar').addEventListener('click', () => jogar());
  for (const id of ['como-jogar', 'como-pausa']) $(id).addEventListener('click', () => tutorial.abrir(() => $(id).focus({ preventScroll: true })));
  for (const ev of ['pointerdown', 'click'] as const) $('pausar').addEventListener(ev, () => pausar(true));
  $('continuar').addEventListener('click', () => pausar(false));
  $('recomecar').addEventListener('click', () => { guardarNoMeio(); pausado = false; iniciar(); });
  $('mais-tempo').addEventListener('click', () => { maisTempo(); esgotou = false; pausar(false); });
  encerrarComCerteza(() => esgotou, () => { esgotou = false; pausado = false; terminar(true); });
  setasNasTelas();
  ligarSom({ get mudo() { return mudo; }, ajustar(m) { mudo = m; ouvir(); } });
  $('musica').addEventListener('click', () => { comMusica = !comMusica; gravar(`${ID}.musica`, comMusica ? 'sim' : 'nao'); tocarMusica(); opcoes(); });
  $('mira').addEventListener('click', () => { mira = cmd.settings.assist = !mira; gravar(`${ID}.mira`, mira ? 'sim' : 'nao'); opcoes(); });
  $('mira-mouse').addEventListener('click', () => { miraMouse = cmd.settings.assistMouse = !miraMouse; gravar(`${ID}.mira-mouse`, miraMouse ? 'sim' : 'nao'); opcoes(); });
  $('tremor').addEventListener('click', () => { tremor = !tremor; gravar(`${ID}.tremor`, tremor ? 'sim' : 'nao'); opcoes(); });
  addEventListener('keydown', e => { const n = Number(e.key); if (escolhendo && !pausado && n >= 1 && n <= 3) ($('cartas').children[n - 1] as HTMLElement).click(); });
  /** O navegador so deixa tocar depois de um toque ou tecla. Na abertura, entra a musica do original. */
  const destravar = () => { som.unlock(); if (fase === 'abertura' && !tocando) musica('title', 2); };
  addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && (e.code === 'KeyP' || e.code === 'Escape') && fase === 'jogo') { e.preventDefault(); pausar(!pausado); } });
  for (const ev of ['pointerup', 'keydown', 'touchend'] as const) addEventListener(ev, () => { if (fase !== 'abertura' || !mudo) destravar(); }, { passive: true });
  // Girar o celular muda os botoes de lugar no meio da partida: pausa, e a pessoa volta quando estiver pronta.
  matchMedia('(orientation:portrait)').addEventListener?.('change', () => { if (cmd.device === 'touch' && jogando()) { pausar(true); desenhar(); } });
  document.addEventListener('visibilitychange', () => { guardarTempo(); if (document.hidden) { if (fase === 'jogo' && !pausado) pausar(true); som.suspend(true); } else { som.suspend(false); if (pausado) desenhar(); } });
  addEventListener('pagehide', () => { guardarTempo(); guardarNoMeio(); });
  addEventListener('pointerdown', () => { delete document.body.dataset.controle; }, true);

  // --- controle nas telas: meio segundo de espera para ninguem pular o resultado sem querer
  let telaAberta: HTMLElement | null = null, desde = 0, telaHa = 1; const caiu = vigiarQueda();
  function menus(dt: number) {
    const q = caiu(pausado); if (q.caiu && fase === 'jogo' && !pausado) pausar(true); $('sem-controle').hidden = !(q.avisa && pausado);
    const b = botoes(dt), el = tutorial.aberto ? $('tutorial') : !$('pausa').hidden ? $('pausa') : !$('implante').hidden ? $('implante') : !$('tela').hidden ? $('tela') : null;
    if (el !== telaAberta) { telaAberta = el; desde = 0; } desde += dt; telaHa = desde;
    if (!el) { if (b.pausa) pausar(true); return; }
    if (el.id === 'implante') { if (b.pausa) { pausar(true); return; } if (b.lado) b.passo = b.lado > 0 ? 1 : -1; } else if (passoNoVolume(b.lado)) return;
    if (!b.passo && !b.confirma && !b.fecha && !b.pausa) return;
    document.body.dataset.controle = ''; cmd.device = 'pad'; mudouAparelho(); if (desde < .5) return;
    if (el.id === 'tutorial' && b.fecha) { tutorial.fechar(); return; }
    if (el.id === 'pausa' && (b.pausa || b.fecha)) { pausar(false); return; }
    const l = [...el.querySelectorAll<HTMLElement>('button, a[href], .volume')].filter(e => e.offsetParent && (e as HTMLAnchorElement).target !== '_blank'), i = l.indexOf(document.activeElement as HTMLElement);
    if (b.passo) l[(Math.max(0, i) + b.passo + l.length) % l.length]!.focus(); else if (b.confirma) (l[i] ?? l[0]!).click();
  }

  // --- cada quadro
  // Comeca nitido, desce se pesar e lembra o degrau que andou liso neste aparelho.
  const nitidez = criarNitidez({ ultimo: NIVEIS.length - 1, aplicar: n => { const [escala, reflexo, fino] = NIVEIS[n]!; Object.assign(qualidade, { scale: escala, reflScale: reflexo, fino }); imagem.applyScale(); }, ler: () => ler(`${ID}.nitidez`), gravar: n => gravar(`${ID}.nitidez`, n) });
  { const [escala, reflexo, fino] = NIVEIS[nitidez.nivel]!; Object.assign(qualidade, { scale: escala, reflScale: reflexo, fino }); imagem.applyScale(); }
  const PARADA: GameInput = { mx: 0, my: 0, dyaw: 0, dpitch: 0, dash: false, fire: false, reload: false, weapon: null, cycle: 0, assist: 0, autoFire: false, aim: null };
  function mover(dt: number, comando: GameInput) {
    const g = partida; g.update(dt, comando); const l = g.events.splice(0);
    if (!tremor) g.fx.shakeX = g.fx.shakeY = 0;
    if (fase !== 'jogo') return;
    for (const e of l) { avisar(e); if ((fase as Fase) !== 'jogo') return; }
    if (clareia) { g.fade = Math.min(1, g.fade + dt * 1.4); if (g.fade >= 1) clareia = false; }
    if (elevador >= 0) { elevador += dt; g.fade = Math.max(0, 1 - Math.max(0, elevador - .6)); if (elevador > 1.9) { elevador = -1; oferecerImplante(); } }
    if (caiuHa >= 0 && (caiuHa += dt) > 2.4) { caiuHa = -1; terminar(); }
  }
  som.occluded = (x, z) => !partida.level.los(partida.player.x, 1.5, partida.player.z, x, 1.3, z);
  function ouvir() { som.setGeral(mudo || pausado || tutorial.aberto ? 0 : volumeGeral()); }
  /** real: o tempo de verdade desde o ultimo quadro. Em aparelho lento ele passa do dt, e e ele que vale para o limite do dia. */
  function avancar(dt: number, real = dt) {
    menus(dt); if (pausado || tutorial.aberto) return;
    t += dt; if (fase === 'jogo') radio.update(dt);
    if (fase === 'jogo') { contarTempo(real); if (tempoAcabou()) { esgotou = true; esconderAvisoDoTempo(); pausar(true); return; } mostrarAvisoDoTempo(avisoDoTempo()); }
    if (descendo || escolhendo) return;
    // Na abertura e no resultado o jogo so respira: ninguem anda. As falas do comeco ficam para a partida.
    if (fase === 'abertura') { if (!calmo) mover(dt, PARADA); } else if (fase === 'jogo') { const c = cmd.frame(dt); mover(dt, robo ? jogarSozinho(partida, t) : c); }
    if (fase === 'jogo' && !descendo && !escolhendo) { const p = partida.player; som.listener.x = p.x; som.listener.z = p.z; painel(dt); }
    if (recadoAte && t > recadoAte) { $('recado').classList.remove('vivo'); recadoAte = 0; }
  }
  /** Nas telas de fora da partida, a Rin sai de tras do menu: para a direita no computador, para cima no celular em pe. */
  function enquadrar() { const c = imagem.camera, w = innerWidth, h = innerHeight; if (fase === 'jogo') { if (c.view?.enabled) c.clearViewOffset(); } else if (w > h) c.setViewOffset(w, h, -w * .2, 0, w, h); else c.setViewOffset(w, h, 0, h * .27, w, h); }
  function desenhar() { if (descendo) return; enquadrar(); partida.draw(imagem); imagem.render(partida.frameView(imagem.vw / imagem.vh)); }
  let ultimo = 0, andando = 0, par = false;
  const quadro = (agora: number) => {
    const real = agora - (ultimo || agora), dt = Math.min(.05, real / 1000); ultimo = agora;
    avancar(dt, real / 1000); ouvir(); if (pausado || tutorial.aberto || escolhendo) return;
    // Na abertura e no resultado, 30 quadros por segundo bastam e poupam a bateria.
    if (fase !== 'jogo' && (par = !par)) return; desenhar();
    // Aparelho que nao acompanha perde nitidez e sombra, um degrau por vez, em vez de engasgar.
    nitidez.quadro(jogando() ? real : 0);
  };
  /** Guarda o que a pessoa ja fez e explica, em vez de deixar a imagem congelada. */
  const pararJogo = () => { cancelAnimationFrame(andando); andando = -1; pararComAviso('erro', () => { guardarNoMeio(); fase = 'fim'; som.setGeral(0); }); };
  const protegido = protegerQuadro(quadro, pararJogo), girar = (agora: number) => { protegido(agora); if (andando >= 0) andando = requestAnimationFrame(girar); };

  if (META) $('texto').textContent = `Você foi desafiado! ${FACA} mais de ${valor(META)}.${cartaNoConvite(ID, DIA)}`;
  else if (DIA) $('texto').textContent = DIA === diaDeHoje() ? `Desafio do dia: ${FACA.toLowerCase()} ${valor(ALVO)} e ganhe a carta ${cartaDoDia(DIA).nome}.` : `Desafio de outro dia: ${FACA.toLowerCase()} ${valor(ALVO)}. Este não dá mais carta.`;
  colorir($('texto'));
  if (ALVO) $('rotulo').textContent = `de ${ALVO.toLocaleString('pt-BR')}`;
  if (recorde) { $('recorde').textContent = `Seu recorde: ${valor(recorde)}`; $('recorde').hidden = false; }
  avancar(1 / 60); desenhar(); $('carga').hidden = true; mostrarTelas();
  if (HASH.has('direto') && !tempoAcabou()) jogar();
  // Atalhos que mudam a partida so existem na versao de teste.
  if (TESTE) Object.assign(window, { __jogo: {
    avancar, desenhar, imagem, cmd, som, GUNS, IMPLANTS,
    partida: () => partida, feitos,
    estado: () => ({ fase, pausado, descendo, escolhendo, mira, miraMouse, musica: comMusica, tremor, semente: partida.seed, zona: partida.theme?.key, pontos: partida.score, vida: partida.player.hp, modo: partida.mode, nivel: nitidez.nivel, aparelho: cmd.device, ...feitos() }),
    /** Joga sozinho por `seg` segundos, pelo mesmo caminho de quem joga, sem desenhar. `forte`: nada acerta a Rin. */
    comecar(s: number) { proxima = s; fase = 'abertura'; iniciar(); },
    erro: errar,
    instalar: () => { telaHa = 1; ($('cartas').firstChild as HTMLElement).click(); },
    robo(seg: number, forte = false) { robo = true; for (let n = 0; n < seg * 30 && jogando(); n++) { if (forte) partida.player.ghostT = 1; avancar(1 / 30); } robo = false; },
    /** Um quadro com o robo jogando, com imagem. */
    quadro(dt: number, forte = false) { robo = true; if (forte) partida.player.ghostT = Math.max(partida.player.ghostT, .05); avancar(dt); robo = false; desenhar(); },
    andar: (n: number) => andar(n).then(() => mostrarTelas()),
    /** As salas de um andar aonde a Rin nao chegaria andando, com as portas abertas e sem quebrar nada. */
    semCaminho(semente: number, n: number) {
      const plano = generateFloor(semente, n), lv = new Level(plano), P = .5, L = Math.ceil(lv.w * CELL / P), casa = (x: number, z: number) => Math.floor(z / P) * L + Math.floor(x / P), fim = { x: 0, z: 0 }; for (const d of plano.doors) d.open = 1;
      const fila = [[plano.start.x, plano.start.z] as [number, number]], visto = new Set([casa(plano.start.x, plano.start.z)]), salas = new Set<number>(); let saida = false;
      for (const [x, z] of fila) {
        salas.add(lv.regionAt(x, z)); saida ||= Math.hypot(x - plano.exit.x, z - plano.exit.z) < 2.5;
        for (const [dx, dz] of [[P, 0], [-P, 0], [0, P], [0, -P]] as const) { lv.move(x, z, dx, dz, .4, fim); const k = casa(fim.x, fim.z); if (!visto.has(k)) { visto.add(k); fila.push([fim.x, fim.z]); } }
      }
      return { salas: plano.rooms.filter(r => !salas.has(r.id)).map(r => r.kind), saida };
    },
    /** Para as fotos: distancia da camera e quanto ela olha para o lado da Rin. */
    foto(dist = 21, dx = 0, dz = 0) { const p = partida.player; cima.dist = dist; cima.hold = dx || dz ? { x: p.x + dx, z: p.z + dz } : null; desenhar(); },
    /** Todas as armas, vida e escudo cheios. */
    armar() { const p = partida.player; for (const g of GUN_ORDER) { p.guns.add(g); p.mag[g] = p.magSize(g); const d = GUNS[g]; if (d.ammo !== 'none') p.ammo[d.ammo] = d.maxAmmo; } p.hp = p.maxHp; p.armor = 100; },
    derrubar() { for (const f of partida.foes) if (f.alive && f.state !== 'spawn') f.die(partida); },
    ferir(n: number) { const p = partida.player; p.ghostT = 0; partida.hurtPlayer(n, p.x + 1, p.z); },
  } });
  if (!(TESTE && HASH.has('manual'))) andando = requestAnimationFrame(girar);
}

document.documentElement.dataset.abriu = '1'; // ver ferramentas/montar/aviso-de-carga.mjs
// Um respiro antes do trabalho pesado, para a tela de carregamento aparecer.
requestAnimationFrame(() => setTimeout(() => {
  comecar().catch(e => { console.error(e); semJogo('Este aparelho não conseguiu abrir o jogo.'); });
}, 30));
