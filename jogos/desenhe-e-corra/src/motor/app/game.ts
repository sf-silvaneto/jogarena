// Everything behind the paper: renderer, circuit, race, and the state machine from the red button back to the sheet.
//   sheet -> leaving -> reveal -> grid -> race -> flag -> results -> (grid | sheet), com a pausa por cima de grid e race.
// Do original sairam a pausa, o resultado, os recados e o link proprios: quem cuida disso e ../../jogo.ts, com as telas da Jogarena.
import type { CameraMode, CarView, Env, FrameCtx, Quality, RaceEvent, TimeOfDay, Track, WorldHandle } from '../contracts';
import type { AudioEngine } from '../audio';
import type { RaceRequest, Sheet } from '../ui/sheet';
import { createField } from '../ai';
import { createCarModel, warmCarGeometry, type CarModelEx } from '../car';
import { createInput } from '../input';
import { brakeHelp, guiar, HELP, MARGEM_CALMO } from '../input/brakeHelp';
import { calmo } from '../calmo';
import { createRace, RIVALS, type Race } from '../race';
import { buildFieldSlowly, createCameraRig, createEffects, createGovernor, createPipeline, createReveal, phoneOf, revealUniforms, scanWorldAhead, type CameraRig, type Effects, type HeightMap, type Reveal, type TrackField } from '../render';
import { groundOf, type Ground } from '../sim';
import { createHud, type Hud } from '../ui/hud';
import { createEnv, createWorld, type WorldExtras } from '../world';
import { standAt } from './ghost';
import { mustPlaySafe, phoneSpeed, playSafe, probe, readPrefs, running, tierFor, writePrefs } from './support';

export type Phase = 'sheet' | 'leaving' | 'reveal' | 'grid' | 'race' | 'flag' | 'paused' | 'results';
export interface GameOptions {
  root: HTMLElement; sheet: Sheet; audio: () => AudioEngine | null;
  quality?: Quality;
  /** A semente dos rivais: no desafio do dia, a mesma para todos. */
  semente: () => number;
  /** A meta ja escrita para o placar, ou vazio; e os pontos ate agora. */
  meta: () => string; pontos: (r: Race) => number;
  /** A pessoa pediu a pausa, ou o jogo precisa dela. */
  aoPausar: () => void;
  aoFim: (r: Race) => void;
  aviso: (texto: string) => void;
  falhou: (motivo: 'erro' | 'video', e?: unknown) => void;
}
interface Place { key: string; track: Track; tod: TimeOfDay; quality: Quality; ground: Ground; env: Env; world: WorldHandle & WorldExtras; rig: CameraRig; fx: Effects; /** Everything the reveal needs, see warmUp(). */ field?: TrackField; heights?: HeightMap; warm?: Promise<void>; warmed?: boolean }
interface Run { race: Race; hud: Hud; req: RaceRequest; laps: number }

/** Segundos entre a bandeirada e o resultado. O minimo passa dos 5 da punicao por queimar a largada, que ainda pode mudar a posicao. */
const ESPERA = 6.5, ESPERA_MIN = 5.2;
const NUMBERS = [7, 4, 9, 22, 31, 16, 27, 8], HAZE: Record<TimeOfDay, number> = { noon: 1, golden: .7, overcast: 0 };
const breathe = () => new Promise<void>(r => setTimeout(r));

export type Game = ReturnType<typeof createGame>;
export function createGame(o: GameOptions) {
  const { root, sheet } = o, prefs = readPrefs(), gpu = probe().gpu, coarse = matchMedia('(pointer: coarse)').matches;
  // Phones and tablets: decided once, here, behind the sheet. Never a change of tier while the race is on screen.
  const safe = coarse && mustPlaySafe(); if (coarse && !safe && !o.quality) { const was = prefs.gpu === gpu ? prefs.speed ?? 0 : 0; prefs.speed = was >= 1350 ? was : Math.max(was, phoneSpeed()); }      // the best ever seen: power saving must not mark a phone down for good
  const phone = coarse && !o.quality ? phoneOf(prefs.speed ?? 0, safe) : undefined, sceneOf = (q: Quality): Quality => phone?.rich && q === 'low' ? 'medium' : q;   // land, trees, crowd and shadows
  let quality: Quality = coarse && !o.quality ? 'low' : o.quality ?? (prefs.gpu === gpu && prefs.quality ? prefs.quality : tierFor(gpu, coarse));

  // ---------------------------------------------------------------- stage
  const stage = document.createElement('div'); stage.className = 'app-stage'; stage.hidden = true;
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-label', 'A corrida'); canvas.setAttribute('role', 'img'); stage.append(canvas);
  const title = document.createElement('div'); title.className = 'app-title slip'; title.setAttribute('aria-hidden', 'true'); const tName = document.createElement('b'), tFacts = document.createElement('span'); title.append(tName, tFacts);
  root.prepend(stage); root.append(title);

  const pipe = createPipeline(canvas, quality, phone), gov = createGovernor(pipe, { locked: !!o.quality || coarse, floor: coarse ? 0.5 : undefined, onChange: q => setTier(q, true) });
  const input = createInput(root); let cars: CarModelEx[] = [];
  const makeCars = () => { cars = NUMBERS.map((number, i) => createCarModel({ colour: i ? RIVALS[i - 1].colour : '#D7141A', number, code: i ? RIVALS[i - 1].code : 'EU', isPlayer: i === 0, quality })); };

  // ---------------------------------------------------------------- state
  let phase: Phase = 'sheet', held: 'grid' | 'race' = 'race', place: Place | null = null, run: Run | null = null, reveal: Reveal | null = null;
  let clock = 0, rodando = false, resetAt = -9, lampsSeen = false, throttleHeld = false, dead = false, stopDraw = 0, wantCam: CameraMode = prefs.camera ?? 'chase', slowTold = false, cockpit = false;
  const views: CarView[] = [], ctx: FrameCtx = { dt: 0, time: 0, camera: pipe.camera, views, player: null as never, quality };
  let mira: ((camera: FrameCtx['camera'], carro: CarView) => void) | null = null;
  const save = () => writePrefs({ quality: o.quality ? prefs.quality : quality, gpu, speed: prefs.speed, camera: wantCam, hud: run?.hud.mode ?? prefs.hud });
  function setTier(q: Quality, measured = false) {
    quality = ctx.quality = q; place?.env.setQuality(sceneOf(q)); place?.fx.setQuality(q); for (const c of cars) c.setQuality(q); if (measured) save();
  }
  const at = (p: Phase) => phase === p, go = (p: Phase) => { phase = p; clock = 0; };

  // ---------------------------------------------------------------- circuit: built once per drawing and light, often before the button is pressed
  let building: { key: string; p: Promise<Place> } | null = null, job = 0, wanted = '';
  const keyOf = (t: Track, tod: TimeOfDay) => `${t.code}|${t.name}|${tod}`;
  function drop() { if (!place) return; const p = place; place = null; p.fx.dispose(); p.world.dispose(); p.env.dispose(); for (const c of cars) c.root.removeFromParent(); }
  function ensure(track: Track, tod: TimeOfDay, ready: Promise<boolean>): Promise<Place> {
    const key = keyOf(track, tod); wanted = key;
    if (place?.key === key) return Promise.resolve(place);
    if (building?.key === key) return building.p;
    const id = ++job, stale = () => { if (id !== job || dead) throw new Error('superseded'); }, before = building?.p.catch(() => {});
    const p = (async () => {
      await before; stale();
      await Promise.race([ready, new Promise(r => setTimeout(r, 2500))]); stale();    // the road shows the racing line as rubber, and rivals drive it
      drop(); if (!cars.length) { makeCars(); await breathe(); stale(); }
      const ground = groundOf(track), q = quality, env = createEnv(pipe.renderer, pipe.scene, tod, track); env.setQuality(sceneOf(q));
      let world: Place['world'];
      try { await breathe(); stale(); world = await createWorld(track, env, sceneOf(q)); if (id !== job || dead) { world.dispose(); throw new Error('superseded'); } } catch (e) { env.dispose(); throw e; }
      pipe.scene.add(world.root); pipe.haze = HAZE[tod];
      const rig = createCameraRig({ camera: pipe.camera, track, ground, towers: world.cameraTowers, reducedMotion: calmo(), onCut: () => pipe.cut() });
      const fx = createEffects({ pipeline: pipe, ground, env, quality: q });
      place = { key, track, tod, quality: q, ground, env, world, rig, fx }; if (id !== job) { drop(); throw new Error('superseded'); }
      return place;
    })();
    building = { key, p }; alive(); void p.catch(() => {}).then(() => { if (building?.p === p) building = null; });
    return p;
  }
  /** Builds and compiles while the player is still looking at the sheet, so the button answers at once. */
  async function prepare(track: Track, tod: TimeOfDay, ready: Promise<boolean>) {
    if (phase !== 'sheet') return;
    try { const p = await ensure(track, tod, ready); if (place !== p) return; await breathe(); await warmUp(p); }
    catch (e) { if ((e as Error).message !== 'superseded') console.warn('[race] could not prepare the circuit early', e); }
  }
  /** Shaders, textures, shadow maps, car bodies, the reveal's maps and the rivals' plans: each in its own task, once per place. */
  function warmUp(p: Place): Promise<void> {
    return p.warm ??= (async () => {
      const step = async () => { await breathe(); if (place !== p || dead) throw new Error('superseded'); }, t = p.track, s = sheet.settings;
      p.field = await buildFieldSlowly(t); await step();
      createRace(t, { laps: s.laps, rivals: s.rivals, pace: s.pace, seed: 1 }, createField(t, { pace: s.pace, seed: 1 })); await step();       // fills the caches for this pace
      warmCarGeometry(); await step();
      if (!run) for (let i = 0; i < cars.length; i++) { const v = warmViews[i], q = t.grid[(i + 7) % 8], a = { x: 0, y: 0, z: 0, yaw: 0 }; p.ground.place(q.s, q.n, a); standAt(v, t, p.ground, q.s, a.x, a.z, a.yaw, 0); pipe.scene.add(cars[i].root); cars[i].update(v, { ...ctx, dt: 0, views: warmViews, player: warmViews[0] }); }
      await step(); const you = run ? views : warmViews; let shown = false; pipe.paper.prime(p.field);
      await pipe.warm(() => { if (place !== p) throw new Error('superseded'); shown = pipe.paper.enabled; pipe.paper.enabled = true; pipe.sheetOnly = false; revealUniforms.uReveal.value = 1e6; p.env.setFade(1); p.rig.snap(you[0]); p.world.update({ ...ctx, dt: 0, views: you, player: you[0] }); });
      pipe.paper.enabled = shown; reveal?.redraw(); await step();                                                                              // same task as the hidden frame: it never reaches the screen
      p.heights = await scanWorldAhead(pipe, t, p.world.root); p.warmed = true;
    })().catch(e => { p.warm = undefined; throw e; });
  }
  const warmViews: CarView[] = NUMBERS.map((_, i) => ({ id: i, isPlayer: i === 0, pos: pipe.camera.position.clone(), yaw: 0, pitch: 0, roll: 0, speed: 0, vx: 0, vz: 0, steer: 0, wheelAngle: new Float64Array(4), wheelY: new Float64Array(4), wheelUse: new Float64Array(4), wheelSurf: new Uint8Array(4), wheelOmega: new Float64Array(4), wheelLoad: new Float64Array(4).fill(1960), rpm: 4000, gear: 1, throttle: 0, brake: 0, latG: 0, longG: 0, tow: 0, hit: 0 }));
  /** The sheet has nothing to race any more. */
  function forget() { if (phase !== 'sheet') return; wanted = ''; job++; const b = building?.p; if (b) void b.catch(() => {}).then(() => { if (phase === 'sheet' && !wanted) drop(); }); else drop(); }

  // ---------------------------------------------------------------- race
  function newRun(p: Place, req: RaceRequest): Run {
    const s = req.settings, seed = o.semente(), race = createRace(p.track, { laps: s.laps, rivals: s.rivals, pace: s.pace, seed }, createField(p.track, { pace: s.pace, seed: seed * 7 + p.track.seed % 1000 }));
    const hud = createHud(root, { track: p.track, laps: s.laps, playerId: 0, device: () => input.source, meta: o.meta(), pontos: () => o.pontos(race) });
    hud.setMode(prefs.hud ?? 'full');
    views.length = 0; views.push(...race.views); ctx.player = race.views[0];
    cars.forEach((c, i) => { if (i < views.length) pipe.scene.add(c.root); else c.root.removeFromParent(); }); cars[0].setCockpit(cockpit = false);
    p.fx.clear(); p.world.setLamps(0); lampsSeen = false; throttleHeld = false;
    return { race, hud, req, laps: s.laps };
  }
  function endRun() { if (!run) return; run.hud.dispose(); run = null; views.length = 0; }

  async function race(req: RaceRequest) {
    if (phase !== 'sheet' || dead) return; go('leaving'); void o.audio()?.resume();
    const track = req.track, tod = req.settings.tod, key = keyOf(track, tod);
    const seat = (p: Place) => { run = newRun(p, req); o.audio()?.setStands(p.world.stands); updateCars(0); };
    try {
      if (place && place.key !== key) { job++; drop(); }
      const leaving = sheet.leave(); if (place?.warmed) { await breathe(); if (place?.warmed) seat(place); }                                  // while the words fade off the paper
      const h = await leaving; if (!h) throw new Error('no handover');
      pipe.resize(); stage.hidden = false; tName.textContent = track.name; tFacts.textContent = `${(track.length / 1000).toFixed(1).replace('.', ',')} km, ${track.corners.length} curva${track.corners.length === 1 ? '' : 's'}`;
      pipe.blur = calmo() ? 0 : 1;
      const rv = reveal = createReveal({
        pipeline: pipe, track, ground: groundOf(track), sheet: h, reducedMotion: calmo(), landing: p => place!.rig.landing(views[0], p), field: place?.field, world: () => place!.world.root,
        env: { setFade: k => place?.env.setFade(k), get sunDir() { return place?.env.sunDir ?? sunGuess; } },
        onBeat: b => { if (b === 'fly') { o.audio()?.setRunning(true); title.classList.add('is-on'); } },
      });
      rv.prepare(); await swapSheet(h.dpr); rv.start(); go('reveal'); start();
      const slow = window.setTimeout(() => o.aviso('Montando a pista.'), 3500), p = await ensure(track, tod, req.ready).finally(() => clearTimeout(slow));
      if (!at('reveal')) return;
      if (!run) { await breathe(); seat(p); } if (!p.warmed) { await warmUp(p); if (!at('reveal')) return; }
      await rv.worldReady({ heights: p.heights, warm: true }); o.aviso('');
    } catch (e) { if (dead) return; reveal?.dispose(); reveal = null; stop(); endRun(); o.falhou('erro', e); }
  }
  const sunGuess = pipe.camera.position.clone().set(.5, .6, .4);
  /** The 3D view already shows the same picture underneath. At high pixel ratios it is a touch softer, so it fades. */
  async function swapSheet(dpr: number) {
    if (dpr > 1.01 && !calmo()) { const a = sheet.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'linear', fill: 'forwards' }); await a.finished.catch(() => {}); sheet.hide(); a.cancel(); } else sheet.hide();
  }
  function land() {
    reveal = null; toGrid(4.2);
  }
  /** Cars on the grid, lamps still dark. */
  function toGrid(orbit: number) {
    const p = place!; go('grid'); p.rig.snap(views[0]); p.rig.startGrid(orbit); input.setMode('race'); o.audio()?.setRunning(true);
    const r = run!; window.setTimeout(() => { if (run === r && (phase === 'grid' || phase === 'race')) { title.classList.remove('is-on'); r.hud.setVisible(true); } }, orbit > 3 ? 700 : 150);
  }
  function again() {
    if (!run || !place || (phase !== 'results' && phase !== 'paused')) return;
    const req = run.req, p = place; endRun(); run = newRun(p, req); updateCars(0); start(); toGrid(2.6);
  }
  async function leave(to: 'keep' | 'empty') {
    if (phase !== 'results' && phase !== 'paused') return;
    go('leaving'); o.audio()?.setRunning(false); input.setMode('menu');
    stop(); await sheet.enter({ state: to, instant: true }); endRun(); stage.hidden = true; go('sheet');
    if (to === 'empty' || !sheet.track) forget();
  }

  // ---------------------------------------------------------------- pause
  function doPause() {
    if ((phase !== 'grid' && phase !== 'race') || !run || !place) return; held = phase; phase = 'paused';
    o.audio()?.setRunning(false); input.setMode('menu'); stopDraw = .5;
  }
  function resume() { if (phase !== 'paused') return; phase = held; input.setMode('race'); o.audio()?.setRunning(true); throttleHeld = false; start(); }

  // ---------------------------------------------------------------- after the flag
  function flag() { go('flag'); input.setMode('menu'); place!.rig.startFinish(views[0]); cars[0].setCockpit(cockpit = false); }
  function showResults() {
    if (phase !== 'flag' || !run || !place) return; go('results'); stopDraw = coarse ? 1.5 : 1e9;      // no celular o painel cobre quase tudo: a imagem para e poupa bateria
    run.hud.setVisible(false); o.audio()?.setRunning(false); o.aoFim(run.race);
  }
  /** Para no meio, a pedido: o resultado aparece por cima da corrida, que fica parada atras. */
  function encerrar() { if (phase !== 'paused' || !run) return; go('results'); stopDraw = .5; run.hud.setVisible(false); o.aoFim(run.race); }

  // ---------------------------------------------------------------- frame
  const OFF = { throttle: 0, brake: 0, steer: 0, device: 'keys' as const, shift: 0 as const };
  function updateCars(dt: number) { ctx.dt = dt; for (let i = 0; i < views.length; i++) cars[i].update(views[i], ctx); }
  function events(r: Run, p: Place) {
    const q = r.race.events, a = o.audio(); if (!q.length) return;
    for (let i = 0; i < q.length; i++) {
      const e: RaceEvent = q[i]; r.hud.event(e); a?.race(e); p.fx.race(e);
      if (e.t === 'lamp') { p.world.setLamps(e.count); lampsSeen = true; } else if (e.t === 'go') { p.world.setLamps(0); throttleHeld = false; go('race'); }
      else if (e.t === 'finish' && e.car === 0) flag();
    }
    q.length = 0;
  }

  function frame(dt: number) {
    const p = place, r = run, a = o.audio(); clock += dt; ctx.time += dt; ctx.dt = dt;
    if (phase === 'reveal') {
      const on = reveal ? reveal.update(dt) : false;
      if (r && p) { updateCars(dt); p.world.update(ctx); p.env.update(ctx); pipe.setCars(views); if (reveal && reveal.time > 3) a?.frame(ctx, 'chase'); }
      if (!on && r && p) { land(); p.rig.update(0, views[0]); }
      gov.frame(dt, pipe.sheetOnly && p?.warmed ? 'still' : 'idle'); pipe.render(dt); return;
    }
    if (!r || !p) return;
    if (phase === 'paused') { input.read(dt); if ((stopDraw -= dt) > 0) pipe.render(dt); return; }
    const you = input.read(dt), rig = p.rig;
    if (phase === 'grid') {
      if (clock > .5) r.race.start();
      // Throttle held from before the first lamp is not a jump start: it only counts once it is pressed again.
      if (!lampsSeen) throttleHeld = you.throttle > .05; else if (you.throttle < .05) throttleHeld = false;
      if (throttleHeld || !lampsSeen) you.throttle = 0;
    }
    if (phase === 'race' && r.req.settings.brakes !== 'off') {
      const l = r.race.locs[0], v = views[0], club = r.req.settings.pace === 'club'; brakeHelp(p.track, l, v.speed, v.yaw, you, club ? MARGEM_CALMO : HELP.margin);
      if (club) guiar(p.track, l, v.pos.x, v.pos.z, v.speed, v.yaw, you);
    }
    r.race.step(dt, you); events(r, p); updateCars(dt); 
    if (rig.shot === 'none' && rig.mode !== wantCam && (phase === 'grid' || phase === 'race')) rig.setMode(wantCam);
    const inside = rig.shot === 'none' && rig.mode === 'cockpit'; if (inside !== cockpit) cars[0].setCockpit(cockpit = inside);
    rig.update(dt, views[0]); mira?.(pipe.camera, views[0]); pipe.tele = (rig.shot === 'finish' || (rig.shot === 'none' && rig.mode === 'tv'));
    p.world.update(ctx); p.env.update(ctx); p.fx.update(ctx); pipe.setCars(views);
    a?.frame(ctx, rig.shot === 'finish' ? 'tv' : rig.mode); if (phase === 'race') input.feedback(views[0]);
    if (phase !== 'results') r.hud.update(r.race, dt);
    if (phase === 'flag') { if (clock > 3.4) r.hud.setVisible(false); if (clock > ESPERA) showResults(); }
    if (phase !== 'results') pipe.render(dt); else if ((stopDraw -= dt) > 0) pipe.render(dt); else stop();
    gov.frame(dt, phase === 'grid' && clock > .4 ? 'grid' : phase === 'race' ? 'race' : 'idle');
    if (gov.slow && !slowTold && phase === 'race') { slowTold = true; r.hud.message('Este aparelho está lento para a corrida'); }
  }
  /** Quem chama a cada quadro e jogo.ts; aqui so se diz se ha o que desenhar. */
  function start() { rodando = true; }
  function stop() { rodando = false; }

  // ---------------------------------------------------------------- controls
  input.onAction(a => {
    const driving = phase === 'grid' || phase === 'race';
    if (a === 'pause' && driving) o.aoPausar();
    else if (a === 'camera' && driving && place) { if (place.rig.shot !== 'none') place.rig.endGrid(.6); else { wantCam = place.rig.cycle(); save(); } }
    else if (a === 'reset' && phase === 'race' && run && ctx.time - resetAt > 1.2) { resetAt = ctx.time; run.race.resetCar(0); }
    else if (a === 'hud' && driving && run) { prefs.hud = run.hud.cycle(); save(); }
  });
  const skipKey = (e: KeyboardEvent) => { if (phase === 'flag' && clock > ESPERA_MIN && (e.key === 'Enter' || e.key === 'Escape') && !e.repeat) { e.preventDefault(); showResults(); } if (phase === 'reveal' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat && e.key !== 'm' && e.key !== 'M' && e.key !== 'Tab') { e.preventDefault(); reveal?.skip(); } }, skipTap = () => { if (phase === 'reveal') reveal?.skip(); else if (phase === 'flag' && clock > ESPERA_MIN) showResults(); };
  const onSize = () => { pipe.resize(); };
  addEventListener('keydown', skipKey); stage.addEventListener('pointerdown', skipTap); addEventListener('resize', onSize);
  const watch = new ResizeObserver(onSize); watch.observe(stage);                                      // turning a phone can report its new size late
  // Phones stop the sound for a call or a locked screen, and only a touch may start it again.
  const wake = () => { const a = o.audio(); if (phase !== 'sheet' && a?.context && a.context.state !== 'running' ) void a.resume(); }; addEventListener('pointerup', wake, { passive: true });
  const alive = () => { if (coarse) running(!dead && !document.hidden && (!!place || !!building)); }; document.addEventListener('visibilitychange', alive); const gone = () => { if (coarse) running(false); }; addEventListener('pagehide', gone);
  pipe.onContext(s => { if (s === 'lost' && coarse) { gone(); playSafe(); } stop(); o.audio()?.setRunning(false); if (s === 'lost') o.falhou('video'); });

  return {
    race, prepare, forget, again, leave, encerrar, pausar: doPause, continuar: resume, input,
    get phase() { return phase; }, get corrida() { return run?.race ?? null; }, get lugar() { return place; }, get qualidade() { return quality; }, get camera() { return pipe.camera; }, pipe, views,
    /** Um quadro. Falso se nao havia nada para desenhar. */
    quadro(dt: number): boolean { if (!rodando) return false; frame(Math.min(.1, Math.max(0, dt))); return true; },
    /** So a regra e a fisica, sem gastar video: o teste corre uma partida inteira em segundos. */
    quadroSemImagem(dt: number) { const r = pipe.render; pipe.render = () => {}; try { frame(dt); } finally { pipe.render = r; } },
    /** Troca a camera por fora: fotos e trailer. */
    mirar(f: typeof mira) { mira = f; pipe.cut(); },
    dispose() { dead = true; stop(); endRun(); drop(); for (const c of cars) c.dispose(); input.dispose(); removeEventListener('keydown', skipKey); removeEventListener('resize', onSize); removeEventListener('pointerup', wake); document.removeEventListener('visibilitychange', alive); removeEventListener('pagehide', gone); gone(); watch.disconnect(); pipe.dispose(); stage.remove(); title.remove(); },
  };
}
