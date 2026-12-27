// Joga sozinho, pelos mesmos comandos de quem joga: serve para os testes, as fotos e o video da pagina.
import { CELL } from './descida/world/types';
import { FlowField } from './descida/game/nav';
import type { Game, GameInput } from './descida/game/game';

const mapas = new WeakMap<object, FlowField>(), out = { x: 0, z: 0 };
let desvio: { x: number; z: number; casa: string } | null = null, vista: object | null = null, rumo = -1, preso = 0, parado = 0, fuga = 0, fx = 0, fz = 0, bx = 0, bz = 0, antesX = 0, antesZ = 0, lado = 1;
/** Quanto quem joga erra: 0 mira perfeito e rola sempre; 1 quase nao acerta. */
let erro = 0; export const errar = (n: number) => { erro = n; };
export function jogarSozinho(g: Game, t: number): GameInput {
  const p = g.player, lv = g.level, c: GameInput = { mx: 0, my: 0, dyaw: 0, dpitch: 0, dash: false, fire: false, reload: false, weapon: null, cycle: 0, assist: 0, autoFire: false, aim: null };
  if (vista !== lv) { vista = lv; rumo = -1; desvio = null; preso = parado = fuga = 0; }
  const longe = (o: { x: number; z: number }) => Math.hypot(o.x - p.x, o.z - p.z);
  const alvo = g.foes.filter(f => f.alive && f.state !== 'spawn' && !f.hidden && f.awake && lv.los(p.x, 1.15, p.z, f.x, 1.15, f.z)).sort((a, b) => longe(a) - longe(b))[0];
  if (alvo && longe(alvo) < 16) {
    const a = Math.atan2(-(alvo.z - p.z), alvo.x - p.x) + Math.sin(t * 2.3) * erro * .6; c.aim = { kind: 'dir', x: Math.cos(a), y: Math.sin(a) }; c.fire = Math.sin(t * 1.7) > erro * 2 - 1.4;
    if (longe(alvo) < 8) c.arc = g.arcCd <= 0; else c.flare = g.flareCd <= 0;
    if (g.od >= 1 && g.foes.filter(f => f.alive && f.awake).length > 3) c.over = true;
  }
  const perto = g.bullets.list.find(b => Math.hypot(b.x - p.x, b.z - p.z) < 1.6); if (perto && p.dashCd <= 0 && Math.sin(t * 5.1) > erro * 2 - 1) c.dash = true;
  const melhor = (['breaker', 'kestrel', 'lance', 'hornet'] as const).find(a => p.guns.has(a) && p.hasAmmo(a)); if (melhor && p.gun !== melhor) c.weapon = melhor;
  // Para onde ir: o que falta para liberar o elevador, a sala que falta e, no fim, o elevador.
  const sala = g.plan.rooms.find(r => r.state === 'locked'), falta = (r: Game['plan']['rooms'][number]) => r.kind !== 'corridor' && r.kind !== 'start' && (r.waves.length ? r.state !== 'clear' : !r.seen);
  let ir: { x: number; z: number }, entra: { x: number; z: number } | null = null;
  const resta = sala && !alvo && !sala.hold && g.foes.filter(f => f.alive && f.awake && !f.hidden).sort((a, b) => longe(a) - longe(b))[0];
  if (resta) ir = resta;
  else if (sala) { const h = sala.hold; ir = h ? { x: h.x + Math.cos(t) * 1.6, z: h.z + Math.sin(t) * 1.6 } : { x: sala.cx + Math.cos(t * .9) * sala.w * .9, z: sala.cz + Math.sin(t * .9) * sala.h * .9 }; }
  else if (g.liftOnline) { ir = g.markers().at(-1)!; const e = (g as unknown as { exitN: { x: number; z: number } }).exitN; if (longe(ir) < 2.4) entra = { x: ir.x - e.x * 2, z: ir.z - e.z * 2 }; }
  else { // escolhida uma sala, vai ate ela: trocar de ideia no caminho faz andar em circulo
    const m = g.markers()[0], ha = g.plan.rooms.filter(falta), r = ha.find(r => r.id === rumo) ?? ha.sort((a, b) => Math.hypot(a.cx - p.x, a.cz - p.z) - Math.hypot(b.cx - p.x, b.cz - p.z))[0]; rumo = r?.id ?? -1; ir = m ?? (r ? { x: r.cx, z: r.cz } : g.plan.exit);
  }
  // Rodou muito tempo no mesmo canto sem ninguem para enfrentar: passeia ate outra sala e tenta de novo.
  if (Math.hypot(p.x - bx, p.z - bz) > 4) { bx = p.x; bz = p.z; parado = 0; } else if (++parado > (alvo || resta ? 240 : 150)) { parado = 0; fuga = alvo ? 60 : 200; const v = g.plan.rooms.filter(r => sala ? r === sala : r.seen), r = v[Math.floor(Math.random() * v.length)]!; fx = r.cx + (Math.random() - .5) * r.w * 2; fz = r.cz + (Math.random() - .5) * r.h * 2; }
  if (fuga > 0) { fuga--; ir = { x: fx, z: fz }; if (longe(ir) < 2) fuga = 0; }
  // O destino pode cair em cima de um bloco: vai ate o chao livre mais perto dele.
  if (!lv.walkable(Math.floor(ir.x / CELL), Math.floor(ir.z / CELL)) || !lv.free(ir.x, ir.z, .3)) { let m = 1e9, b = ir; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const q = { x: (Math.floor(ir.x / CELL) + i + .5) * CELL, z: (Math.floor(ir.z / CELL) + j + .5) * CELL }, d = Math.hypot(q.x - ir.x, q.z - ir.z); if (d < m && lv.walkable(Math.floor(q.x / CELL), Math.floor(q.z / CELL)) && lv.free(q.x, q.z, .3)) { m = d; b = q; } } ir = b; }
  let ax = ir.x, az = ir.z;
  if (longe(ir) > CELL * .8) {
    let f = mapas.get(lv); if (!f) { f = new FlowField(lv); mapas.set(lv, f); } const portas = g.plan.doors.reduce((s, d, i) => s + (d.locked ? 1 << i % 30 : 0), 0), vai = (q: { x: number; z: number }) => { f.update(q.x, q.z, portas); return f.next(p.x, p.z, out); };
    // Um destino cercado de moveis nao tem caminho: serve o lugar mais perto dele que tenha.
    const casa = `${Math.floor(ir.x / CELL)},${Math.floor(ir.z / CELL)},${portas}`; let ok = vai(desvio?.casa === casa ? desvio : ir);
    if (!ok) { const l = []; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) l.push({ x: (Math.floor(ir.x / CELL) + i + .5) * CELL, z: (Math.floor(ir.z / CELL) + j + .5) * CELL }); const q = l.filter(q => lv.walkable(Math.floor(q.x / CELL), Math.floor(q.z / CELL)) && lv.free(q.x, q.z, .3)).sort((a, b) => Math.hypot(a.x - ir.x, a.z - ir.z) - Math.hypot(b.x - ir.x, b.z - ir.z)).find(vai); if (q) { desvio = { ...q, casa }; ok = true; } }
    if (ok) { ax = out.x; az = out.z; }
  }
  if (entra) { ax = entra.x; az = entra.z; preso = 0; }
  const d = Math.hypot(ax - p.x, az - p.z) || 1; c.mx = (ax - p.x) / d; c.my = -(az - p.z) / d;
  // Encostou em uma coluna: contorna por um lado e depois pelo outro.
  if (Math.hypot(p.x - antesX, p.z - antesZ) < .02) { if (++preso % 40 === 20) lado = -lado; } else preso = Math.max(0, preso - 2); antesX = p.x; antesZ = p.z;
  if (preso > 8) { const m = c.mx; c.mx = c.my * lado; c.my = -m * lado; }
  return c;
}
