// A cena: o que era src/main.js de Big Butt Skateboarding, Copyright (c) 2026 Vladyslav Khrystych, licenca MIT, sem os menus.
// Os menus, o placar e o tempo sao de ../jogo.ts. A fisica, a camera e os efeitos sao os do original.
import * as THREE from 'three';
import { buildLevel, LEVELS, HARD, CLOTH } from './core/level.js';
import { createWorld } from './core/world.js';
import { Skater, NEUTRAL, DECK_H } from './core/skater.js';
import { TrickLine } from './core/tricks.js';
import { Ragdoll } from './core/ragdoll.js';
import { bakeTextures } from './gfx/textures.js';
import { makeMaterials, BASE, OWN } from './gfx/materials.js';
import { buildRoom } from './gfx/room.js';
import { light, loadGI } from './gfx/gi.js';
import { Stage } from './gfx/render.js';
import { loadModels } from './gfx/models.js';
import { Worker } from './gfx/worker.js';
import { ROUPA } from './gfx/cloth.js';
import { Particles, Papers, Smear } from './gfx/fx.js';
import { Operator } from './gfx/camera.js';
import { Feel } from './feel.js';

const STEP = 1 / 120, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, UP = V(0, 1, 0);

/** ouvir: o que a partida quer saber (manobra, linha, queda, compromissos). som: os sons de ./audio.js. */
// semImagem: so nos testes sem placa de video. A partida roda inteira, com texturas minimas e sem desenhar nada.
export async function criarCena(canvas, { toque, som, ouvir, semImagem = false }) {
const stage = new Stage(canvas, toque || semImagem ? 'low' : 'high'); const tex = semImagem ? 32 : stage.q.tex; if (toque || semImagem) Object.assign(ROUPA, { iters: 4, sub: 2, passos: 1 });
const models = await loadModels(), skin = await bakeTextures(stage.r, tex, BASE), him = new Worker(stage.scene, models, makeMaterials(skin)), fx = new Particles(stage.scene), papers = new Papers(stage.scene), smear = new Smear(stage.scene);
let level, phys, room, sk, op, view, home;
const line = new TrickLine((t, d) => { if (t === 'trick') { const a = ouvir.agenda(); a.names.push(d.name); a.len = Math.max(a.len, line.items.length); ouvir.manobra(d, line); } else if (t === 'banked') { ouvir.agenda().pairs = {}; ouvir.linha(d); } else { ouvir.agenda().pairs = {}; ouvir.perdeu(d.lost, d.reason); } });
const feel = new Feel();
const G = { mode: 'menu', cam: 0, slow: false, ts: 1, acc: 0, time: 0, rag: null, camF: V(0, 0, 1), inp: NEUTRAL(), floor: 0, orbit: 0.6, shake: 0, fish: 0, sinceBail: 0 };
function respawn(m, sp) { if (G.rag) { G.rag.dispose(); G.rag = null; } papers.clear(); sk.reset(m, sp); feel.reset(sk); him.first = true; G.camF.set(Math.sin(m.yaw), 0, Math.cos(m.yaw)); op.cut(); smear.lift(); line.clear(); if (sp !== 1.2) ouvir.voltou(); }
const pose = (r) => Object.fromEntries(Object.entries(r.B).map(([k, b]) => { const p = b.translation(), q = b.rotation(); return [k, { p: V(p.x, p.y, p.z), q: new THREE.Quaternion(q.x, q.y, q.z, q.w) }]; }));
/** the ragdoll as it is between two steps */
function fallen(a) { const r = Object.create(G.rag), A = G.rag0, C = G.rag1; r.B = Object.fromEntries(Object.keys(C).map(k => [k, { translation: () => V().lerpVectors(A[k].p, C[k].p, a), rotation: () => new THREE.Quaternion().slerpQuaternions(A[k].q, C[k].q, a) }])); return r; }
function step(inp) {
  sk.step(STEP, inp); if (G.rag) { phys.world.step(); G.rag0 = G.rag1; G.rag1 = pose(G.rag); } feel.step(STEP, sk);
  for (const e of sk.events.splice(0)) {
    line.handle(e, sk); if (G.mode === 'play') som.event(e);
    if (e.type === 'grind') { ouvir.agenda().grinds.push(e); ouvir.agenda().par(e.edge, sk.pos.z); G.shake = 0.35; op.hit(2); } if (e.type === 'grindEnd') { ouvir.agenda().ends.push({ edge: G.lastEdge, full: e.full }); } if (sk.grind) G.lastEdge = sk.grind.s.e.name;
    him.event(e); if (e.type === 'land') { ouvir.agenda().pousou(sk.surf, sk.pos); G.shake = clamp(e.impact * 0.085 - 0.08, 0, 0.8); op.hit(e.impact); for (let i = 0; i < 4 + e.impact * 3.5; i++) fx.emit(1, V(sk.pos.x, sk.pos.y - 0.07, sk.pos.z), V(sk.vel.x * 0.4, 0.2, sk.vel.z * 0.4), 0.4 + e.impact * 0.11, 0.05, 0.7); }
    if (e.type === 'bail') { interpolate(1); him.pose(STEP, view, inp); G.rag = new Ragdoll(phys.world, him, sk, e, him.case); papers.burst(him.case.userData.centre.clone().applyQuaternion(him.case.quaternion).add(him.case.position), sk.vel); G.sinceBail = 0; G.shake = 1; ouvir.caiu(); G.rag.base = him; G.rag0 = G.rag1 = pose(G.rag); }
  }
  line.update(STEP, sk); if (sk.state === 'ground') ouvir.agenda().andou(sk);
  if (G.mode !== 'menu') film(STEP);
}
function film(dt) {
  if (sk.state === 'bail' && G.rag) { const l = G.rag.B.pel.linvel(), p = G.rag1.pel.p; op.step(dt, { P: V(p.x, Math.max(G.floor, p.y - 0.8), p.z), V: V(l.x, l.y, l.z), u: UP, bail: true, mode: G.cam, speed: 0, lat: 0, tall: innerWidth < innerHeight }); }
  else op.step(dt, { P: feel.now.pos, V: sk.vel, u: sk.u, air: sk.state === 'air', airT: sk.airT, mode: G.cam, speed: sk.vel.length(), lat: feel.lat, porcelain: sk.surf === 'porcelain', tall: innerWidth < innerHeight });
}

const UP = V(0, 1, 0);
function interpolate(a) { const A = feel.was, C = feel.now; view.pos.lerpVectors(A.pos, C.pos, a); view.q.slerpQuaternions(A.q, C.q, a); view.boardQ.slerpQuaternions(A.bq, C.bq, a); view.f.set(0, 0, 1).applyQuaternion(view.q); view.u.set(0, 1, 0).applyQuaternion(view.q); view.x.set(1, 0, 0).applyQuaternion(view.q); }

function camera(dt) {
  if (G.hook) return G.hook(stage.cam, view, him);
  const P = view.pos, c = stage.cam;
  if (G.mode === 'menu') { // slow drift, him on the right, title on the left
    G.orbit += dt * 0.035; const tall = innerWidth < innerHeight, a = (tall ? -1.28 : -0.62) + Math.sin(G.orbit) * 0.16, d = tall ? 5.9 : 3.5; // he stands at the start of the line with the window behind him; on a tall screen he is seen from the side, above the title
    c.up.copy(UP); c.position.set(P.x + Math.sin(a) * d, P.y + (tall ? 1.15 : 0.78), P.z - Math.cos(a) * d); const T = V(P.x, P.y + (tall ? -0.5 : 0.92), P.z), s = V().subVectors(T, c.position).normalize(), r = s.clone().cross(V(0, 1, 0)); c.lookAt(T.addScaledVector(r, tall ? 0 : -0.85)); c.fov = tall ? 46 : 40; c.updateProjectionMatrix(); G.from = { p: c.position.clone(), t: T, fov: c.fov }; G.focus = d; return; }
  G.fish += ((G.cam === 1 ? 0.85 : 0) - G.fish) * (1 - Math.exp(-8 * dt)); G.shake *= Math.exp(-7 * dt * G.ts); if (G.cam !== G.cam0) { G.cam0 = G.cam; op.cut(); }
  G.focus = op.shoot(c, G.acc / STEP, dt, G.shake * G.ts, G.time, innerWidth < innerHeight);
}


function effects(dt) { // steel throws sparks on stone and glaze; soap, wood and towels only give up a little dust
  const g = sk.grind; if (g && G.ts > 0) { const st = HARD.test(g.s.e.name), zs = g.par ? (g.wS > 0.4 ? [0.2] : g.wS < -0.4 ? [-0.2] : [0.2, -0.2]) : []; for (const z of zs) if (st && Math.random() < dt * 60 * Math.min(1, g.v / 5) * 0.7) { const p = V(0, -0.062, z).applyQuaternion(view.boardQ).add(view.pos); for (let i = 0; i < 2; i++) fx.emit(0, p, V(sk.vel.x * 0.25, 0.7, sk.vel.z * 0.25), 1.1, 0.0036, 0.36); } if (!st && Math.random() < dt * 30) fx.emit(1, V(view.pos.x, view.pos.y - 0.05, view.pos.z), V(0, 0.15, 0), 0.25, 0.04, 0.6); }
  { const v = sk.vel.length(), k = sk.state === 'ground' ? (sk.slideAmt !== undefined ? Math.min(1, sk.slideAmt * 1.25 - 0.1) : Math.min(1, Math.abs(Math.sin(feel.slip)) * 1.3 - 0.15) * Math.min(1, v / 6)) : 0, on = k > 0.12 && !CLOTH.test(sk.surf) && !(sk.surf === 'porcelain' && sk.basin === 'chair'); // wheels going sideways: thin dust off the leading edge, a smear of film behind each truck
    for (const [i, z] of [[0, 0.2], [1, -0.2]]) { const p = V(0, -0.082, z).applyQuaternion(view.boardQ).add(view.pos); smear.put(i, p, view.u, sk.vel, on ? k : 0); if (on && Math.random() < dt * 80 * k) fx.emit(1, p.addScaledVector(view.u, 0.02), V(sk.vel.x * 0.35, 0.25 + 0.3 * k, sk.vel.z * 0.35), 0.25 + 0.4 * k, 0.035, 0.5 + 0.4 * k); } smear.update(dt); }
  if (G.rag && Math.random() < dt * 30 && G.rag.speed > 2.5) { const p = G.rag.pos; fx.emit(1, V(p.x, G.floor + 0.05, p.z), V(0, 0.3, 0), 0.5, 0.09, 0.9); }
}

/** Um passo. input: os comandos de ./input.js, ou null quando quem joga e o robo (roteiro) ou ninguem. desenhar: falso nos testes que so contam. */
function frame(dt, { input, roteiro, desenhar = true }) {
  G.time += dt; const playing = G.mode === 'play';
  if (playing) {
    G.inp = roteiro ? { ...NEUTRAL(), ...roteiro(G.time, sk) } : input ? input.read(performance.now() / 1000) : NEUTRAL();
    if (input) { if (input.hit('KeyC')) G.cam = (G.cam + 1) % 3; if (input.hit('KeyV')) G.slow = !G.slow; if (input.hit('KeyR')) respawn(home, 0);
      if (input.hit('KeyG') && sk.state === 'ground') { sk.marker = { pos: sk.pos.clone().addScaledVector(sk.u, -DECK_H), yaw: sk.yawOf(sk.speed > 0.5 ? sk.vel : sk.f) }; ouvir.marcou(); } if (input.hit('KeyT')) respawn(sk.marker, 0); }
    if (sk.state === 'bail') { G.sinceBail += dt; if (G.sinceBail > 2.6 || (G.sinceBail > 0.7 && input && (input.hit('Space') || input.hit('KeyW') || (input.device !== 'keys' && (G.inp.push || input.drag))))) respawn(sk.lastSafe, 1.2); }
  }
  input?.flush();
  const slow = G.slow || (sk.state === 'bail' && G.sinceBail < 0.45); G.ts += ((G.mode === 'pause' ? 0 : slow ? 0.28 : 1) - G.ts) * (1 - Math.exp(-dt * 12)); const sdt = Math.min(dt, 0.05) * G.ts;
  G.acc += sdt; const inp = playing ? G.inp : NEUTRAL(); let n = 0; while (G.acc >= STEP) { G.acc -= STEP; step(inp); n++; } if (n) input?.used(); // a tap shorter than a frame waits here until a step has seen it
  if (op.fresh && G.mode !== 'menu') film(STEP);
  interpolate(G.acc / STEP);
  const bail = sk.state === 'bail' && G.rag; if (sdt > 1e-5) { if (bail) him.setRagdoll(fallen(G.acc / STEP), sdt); else him.pose(sdt, view, inp); him.draw(view, bail); const fl = phys.cast(V(him.J.pel.x, him.J.pel.y + 0.3, him.J.pel.z), V(0, -1, 0), 6); G.floor = fl ? him.J.pel.y + 0.3 - fl.d : 0; const v = bail ? (() => { const l = G.rag.B.pel.linvel(); return V(l.x, l.y, l.z); })() : sk.vel; him.simulate(sdt, v, G.floor, bail); papers.update(sdt, (p) => { const h = phys.cast(V(p.x, p.y + 0.05, p.z), V(0, -1, 0), 30); return h ? p.y + 0.05 - h.d : level.floor; }); effects(sdt); fx.update(sdt, G.floor); }
  if (playing) { som.update(sdt, sk, G.ts, feel); ouvir.passou(sdt); }
  if (!desenhar || semImagem) return;
  if (sdt > 0) room.tick(sdt, { sound: playing ? som : null, pos: view.pos, up: view.u, ground: sk.state === 'ground' });
  camera(dt); const p = bail ? G.rag.pos : view.pos; stage.follow(p, G.camF.clone().multiplyScalar(G.mode === 'menu' ? 0 : 9)); stage.film.uniforms.get('uFish').value = G.fish; G.eye = (G.eye ?? 1) + ((sk.surf === 'porcelain' && sk.state !== 'bail' ? level.light.squint : 1) - (G.eye ?? 1)) * Math.min(1, dt * 1.6); stage.r.toneMappingExposure = level.light.exposure * G.eye; // the eye squints at all that white
  if (stage.dof) stage.focus(G.focus || 3.4, G.cam === 1); stage.render(dt, G.time, level.glossy(p));
}

/** Monta um comodo em volta dele: colisoes, imagem e luz. O anterior e jogado fora. */
async function carregar(id) {
  if (!LEVELS[id]) id = 'bathroom'; const next = buildLevel(id), [world, things] = await Promise.all([createWorld(next), loadModels(id), loadGI(next.light.gi)]);
  if (G.rag) { G.rag.dispose(); G.rag = null; } room?.dispose(); phys?.world.free(); level = next; phys = world;
  const own = await bakeTextures(stage.r, tex, OWN[id]); room = buildRoom(stage.scene, level, makeMaterials({ ...skin, ...own }, id), { ...models, ...things }); const bin = room.dispose; room.dispose = () => { bin(); for (const t of Object.values(own)) t.free.forEach(f => f()); }; light(stage.scene);
  sk = new Skater(phys, level); view = Object.assign(Object.create(sk), { pos: V(), q: new THREE.Quaternion(), boardQ: new THREE.Quaternion(), f: V(), u: V(), x: V(), feel }); home = { pos: V(...level.spawn.pos), yaw: level.spawn.yaw }; op = new Operator(phys, level.bounds, G.camF); G.acc = 0; G.eye = 1; G.floor = 0;
  api.zerar(); him.pose(STEP, view, NEUTRAL()); him.draw(view); him.simulate(STEP, sk.vel, 0); if (!semImagem) { await stage.preparar(); stage.room(level, room, [...him.all, papers.mesh]); } stage.follow(sk.pos, V());
  for (let i = 0; i < 50; i++) { him.pose(1 / 60, view, NEUTRAL()); him.simulate(1 / 60, sk.vel, 0); }
}

const api = {
  stage, G, line, carregar, frame,
  /** Do comeco do comodo, sem nada acumulado. */
  zerar() { line.total = line.best = 0; respawn(home, 0); interpolate(1); },
  jogar() { if (G.mode === 'menu') { op.cut(); film(STEP); if (G.from) op.glide(G.from.p, G.from.t, G.from.fov); } G.mode = 'play'; },
  pausar(x) { G.mode = x ? 'pause' : 'play'; },
  menu() { G.mode = 'menu'; G.orbit = 0.6; },
  camera() { G.cam = (G.cam + 1) % 3; },
  voltar() { respawn(home, 0); },
  medir: (l, a) => stage.size(l, a),
  get sk() { return sk; }, get view() { return view; }, get level() { return level; },
};
await carregar(ouvir.sala()); stage.post();
return api;
}
