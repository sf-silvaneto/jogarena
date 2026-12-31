// The bathroom, as plain data, at about twenty times life size: 1 unit is a metre to him and five centimetres to you.
// The collider builder and the renderer both read this file, so what you see is what the wheels touch.
// +Z runs along the counter towards the window, +Y is up, the mirror is on +X (his left when he rides at the light).
import { Kit, arc, box, cyl, drape, prism, prismX, deck, ease, wall } from './kit.js';

export const TUB = -3;          // the tub surround is this far below the counter
export const FLOOR = -15;       // and the real floor is a very long way down
export const SINK = { x: 0.3, z: -12, y: 0, hx: 4.7, hz: 5.4, rc: 4.35, H: 2.2 };
export const BATH = { x: -18.5, z: 25, y: TUB, hx: 15, hz: 6.9, rc: 6.3, H: 3.4, lean: true };

export function buildLevel() {
  const K = new Kit(), { solids } = K, edge = K.edge.bind(K), rail = K.rail.bind(K), basin = K.basin.bind(K), cut = K.cut.bind(K);

  // --- the basins -------------------------------------------------------------------------
  const w1 = wall(SINK.H, 1.32); const sinkRim = basin(SINK, 'sink', () => w1, 14, 5);
  // one end of a bath is made to lean back on: a long mellow roll-in facing the counter
  const steep = wall(BATH.H, 1.33), lean = wall(BATH.H, 1.03); const bathRim = basin(BATH, 'bath', (p) => { const k = ease(Math.min(1, Math.max(0, (p.nx - 0.35) / 0.6))); return steep.map((q, i) => [q[0] + (lean[i][0] - q[0]) * k, q[1] + (lean[i][1] - q[1]) * k]); }, 18, 14);

  // --- slabs ----------------------------------------------------------------------------------
  solids.push(deck('counter', [[-7.5, -29.5], [7.5, -29.5], [7.5, 14], [-7.5, 14]], [cut(SINK, sinkRim)], 0, 'terrazzo'));
  solids.push(deck('surround', [[-36, 14], [7.5, 14], [7.5, 36], [-36, 36]], [cut(BATH, bathRim)], TUB, 'terrazzo'));
  solids.push(box(-7.5, 7.5, -0.8, -0.001, 13.7, 14, 'terrazzo', { skirt: true }), box(-7.5, -7.2, -0.8, -0.001, -29.5, 13.7, 'terrazzo', { skirt: true }));
  solids.push(box(-7.1, 7.5, FLOOR, -0.8, 13.2, 13.95, 'cabinet', { end: true }), box(-7.1, -6.9, FLOOR + 1.6, -0.8, -29.5, 13.2, 'cabinet', { front: true }), box(-6.4, 7.5, FLOOR, -2.4, -29.5, 13.2, 'dark', { hidden: true }));
  solids.push(box(-36, 7.5, TUB - 0.8, TUB - 0.001, 14, 14.3, 'terrazzo', { skirt: true }), box(-36, 7.5, FLOOR, TUB - 0.8, 14.12, 14.6, 'tile', { apron: true }), box(-36, 7.5, FLOOR, TUB - 3.7, 14.6, 36, 'dark', { hidden: true }));
  solids.push(box(-53, 8, FLOOR - 1, FLOOR, -31, 38, 'floor', { floor: true }));

  // --- counter: raised edge, back shelf, coved end --------------------------------------------------
  solids.push(box(-7.5, -7.0, 0, 0.32, -25.4, 14, 'terrazzo', { surf: 'ledge', lip: true }));
  edge('counter edge', 'ledge', [[-7.0, 0.32, -25.4], [-7.0, 0.32, 14]], [1, 0, 0]);
  solids.push(box(6.9, 7.5, 0, 0.46, -25.4, 14, 'terrazzo', { surf: 'ledge' }));
  edge('back shelf', 'ledge', [[6.9, 0.46, -25.4], [6.9, 0.46, 14]], [-1, 0, 0]);
  { const q = arc(-25.4, -1, 2.4, 1.6, 0).reverse(); solids.push(prism(-7.5, 7.5, [[-29.5, 1.6], ...q], 0, 'terrazzo', { smooth: true, cove: true })); edge('cove', 'coping', [[-7.5, 1.62, q[0][0]], [7.5, 1.62, q[0][0]]], [0, 0, 1]); }

  // --- counter: the things people leave out -------------------------------------------------------------
  // toothbrush across two slivers of soap
  rail('toothbrush', [[-4.7, 0.36, -3.8], [-4.7, 0.36, 2.4]], 0.075, { brush: true });
  solids.push(box(-5.05, -4.35, 0, 0.27, -3.3, -2.8, 'soap', { surf: 'prop', sliver: 1 }), box(-5.05, -4.35, 0, 0.27, 0.6, 1.1, 'soap', { surf: 'prop', sliver: 2 }));
  // a phone, face up. It is always face up.
  solids.push(box(-4.12, -2.12, 0, 0.18, 6.2, 10.4, 'phone', { surf: 'ledge', phone: true }));
  edge('phone', 'ledge', [[-4.12, 0.18, 6.2], [-4.12, 0.18, 10.4]], [-1, 0, 0]); edge('phone', 'ledge', [[-2.12, 0.18, 6.2], [-2.12, 0.18, 10.4]], [1, 0, 0]);
  // toothpaste: flat at the crimp, fat at the shoulders
  { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push([-2.6 + 5.0 * t, 0.03 + 0.77 * Math.pow(t, 1.12)]); } solids.push(prism(-2.95, -0.65, p, 0, 'paste', { smooth: true, surf: 'prop', paste: true })); solids.push(box(-2.25, -1.35, 0.02, 0.74, 2.42, 3.5, 'paste', { surf: 'prop', cap: true })); }
  // two bars of soap in a line, a gap between
  for (const [y, a, b, n] of [[0.42, -4.2, -0.4, 0], [0.5, 2.6, 6.8, 1]]) { solids.push(box(3.4, 5.2, 0, y, a, b, 'soap', { surf: 'ledge', bar: n + 1 })); edge('soap', 'ledge', [[3.4, y, a], [3.4, y, b]], [-1, 0, 0]); edge('soap', 'ledge', [[5.2, y, a], [5.2, y, b]], [1, 0, 0]); }

  // --- counter to bath: folded towels, a hanging towel, a bath brush ----------------------------------------
  solids.push(box(-3.5, -0.5, TUB, TUB + 1.5, 14, 17.6, 'towel', { surf: 'towel', folded: 3 }));
  edge('towels', 'ledge', [[-3.5, TUB + 1.5, 17.6], [-0.5, TUB + 1.5, 17.6]], [0, 0, 1]);
  solids.push(prism(0.2, 5.0, drape(12.4, 0, 21.75, TUB), TUB - 0.1, 'towel', { smooth: true, surf: 'towel', hanging: true }));
  rail('back scratcher', [[-5.4, 0.56, 12.7], [-5.4, TUB + 0.34, 21.0]], 0.1, { bamboo: true });

  // --- the bath surround ----------------------------------------------------------------------------------------
  solids.push(box(-36, -7.5, TUB, TUB + 0.32, 14, 14.5, 'terrazzo', { surf: 'ledge', lip: true }));
  edge('bath edge', 'ledge', [[-36, TUB + 0.32, 14.5], [-7.5, TUB + 0.32, 14.5]], [0, 0, 1]);
  { const q = arc(32.4, 1, 2.6, 1.7, TUB); solids.push(prism(-3.0, 7.5, [...q, [36, TUB + 1.7]], TUB, 'terrazzo', { smooth: true, cove: true })); const z = q.at(-1)[0]; edge('cove', 'coping', [[-3.0, TUB + 1.72, z], [7.5, TUB + 1.72, z]], [0, 0, -1]); }
  { const q = arc(5.3, 1, 2.6, 1.5, TUB); solids.push(prismX(22.2, 31.6, [...q, [7.5, TUB + 1.5]], TUB, 'terrazzo', { smooth: true, cove: true })); const x = q.at(-1)[0]; edge('cove', 'coping', [[x, TUB + 1.52, 22.2], [x, TUB + 1.52, 31.6]], [-1, 0, 0]); }
  // an oak bath tray: ride across it, or under it
  const ty = TUB + 0.3; solids.push(box(-22.4, -19.2, ty - 0.2, ty, 16.9, 33.1, 'oak', { surf: 'wood', tray: true }), prism(-22.4, -19.2, [[15.9, TUB + 0.01], [16.9, ty]], TUB, 'oak', { surf: 'wood', wedge: true }), prism(-22.4, -19.2, [[33.1, ty], [34.1, TUB + 0.01]], TUB, 'oak', { surf: 'wood', wedge: true }));
  edge('bath tray', 'ledge', [[-19.2, ty, 16.9], [-19.2, ty, 33.1]], [1, 0, 0]); edge('bath tray', 'ledge', [[-22.4, ty, 16.9], [-22.4, ty, 33.1]], [-1, 0, 0]);

  // --- rims you can grind ------------------------------------------------------------------------------------------
  K.coping(SINK, sinkRim, 'sink');
  { const r = K.ring(BATH, bathRim), under = (q) => q.p[0] > -22.9 && q.p[0] < -18.7, s = r.findIndex((q, i) => under(q) && !under(r[(i + 1) % r.length])); let run = []; // split where the tray sits on the rim
    for (let i = 1; i <= r.length; i++) { const q = r[(s + i) % r.length]; if (under(q)) { if (run.length > 1) edge('bath', 'coping', run.map(k => k.p), null, { sides: run.map(k => k.n), rim: true }); run = []; } else run.push(q); } if (run.length > 1) edge('bath', 'coping', run.map(k => k.p), null, { sides: run.map(k => k.n), rim: true }); }

  // --- things that stand in the way ------------------------------------------------------------------------------------
  solids.push(cyl(5.98, SINK.z, 0, 3.0, 0.3, { faucet: true }), cyl(5.98, SINK.z - 1.9, 0, 0.95, 0.26, { tap: true }), cyl(5.98, SINK.z + 1.9, 0, 0.95, 0.26, { tap: true }));
  solids.push(cyl(5.75, -18.9, 0, 3.1, 0.62, { bottle: 'soap' }), cyl(5.95, -4.95 - 1.1, 0, 1.5, 0.5, { bottle: 'scent' }), cyl(5.75, 9.7, 0, 1.9, 0.78, { bottle: 'cup' }), cyl(5.95, 11.9, 0, 0.9, 0.7, { bottle: 'jar' }));
  solids.push(cyl(-27.6, 34.9, TUB, TUB + 4.2, 0.72, { bottle: 'shampoo' }), cyl(-25.7, 35.0, TUB, TUB + 3.5, 0.66, { bottle: 'conditioner' }), cyl(-14.6, 34.9, TUB, TUB + 1.5, 0.8, { bottle: 'candle' }), cyl(-12.4, 35.1, TUB, TUB + 3.0, 0.55, { bottle: 'salts' }));
  solids.push({ type: 'ball', x: -28.0, y: TUB - BATH.H + 0.86, z: 26.9, r: 1.02, mat: 'prop', surf: 'rubber', duck: 'body' }, { type: 'ball', x: -27.4, y: TUB - BATH.H + 2.02, z: 26.7, r: 0.66, mat: 'prop', surf: 'rubber', duck: 'head' });

  // --- the room -----------------------------------------------------------------------------------------------------------
  solids.push(box(7.5, 8.5, FLOOR, 38, -31, 38, 'wall', { wall: 'mirror' }), box(-53, 8.5, FLOOR, 38, -31, -29.5, 'wall', { wall: 'back' }), box(-53, 8.5, FLOOR, 38, 36, 37.5, 'wall', { wall: 'window' }), box(-53, -52, FLOOR, 38, -31, 38, 'wall', { wall: 'door' }));
  solids.push(box(-37.4, -36, FLOOR, 3.2, 14, 36, 'tile', { pony: true }));

  // spots worth coming back to after a fall: flat, and not on the brink
  const safe = (p) => (p.y > -1 && p.y < 0.6 && p.x > -5.9 && p.x < 5.9 && p.z > -25 && p.z < 9.5 && !(p.z > -17.6 && p.z < -6.4 && p.x > -4.6)) || (p.y < TUB + 0.5 && p.y > TUB - 0.2 && p.x < 6 && p.z > 17.4 && p.z < 32 && p.x > -2.9);
  // probes that are buried in something: the light bake must not trust them
  const buried = (p) => (p.y < -0.05 && p.x > -7.1 && p.z < 13.9 && !(((p.x - 0.3) / 4.4) ** 2 + ((p.z + 12) / 5.1) ** 2 < 1 && p.y > -2.1)) || (p.y < TUB - 0.05 && p.x > -36 && p.z > 14 && !(p.x > -33 && p.x < -4.4 && p.z > 18.8 && p.z < 31.2 && p.y > TUB - 3.2));
  return K.level({
    id: 'bathroom', floor: FLOOR, safe, buried, bounds: { x: [-51.6, 7.3], z: [-29.3, 35.8] }, killY: FLOOR - 1, spawn: { pos: [-1.6, 0, -23.6], yaw: 0 },
    glossy: (p) => (p.z > 13.95 && p.y < -0.6 ? TUB : 0), // the height of the polished surface he is on, for the planar reflection
    light: { gi: 'gi.bin', sun: [-0.35, 0.37, 0.86], color: [1.0, 0.80, 0.58], power: 11.5, outside: 'garden', dim: 0.92, exposure: 0.66, squint: 0.8, probe: [-4.5, 5.2, 6] },
    window: { x: [-33, -3.6], y: [-1.1, 23.5], z: 36.8, cols: 4, rows: 3, bar: 0.22 }, // opening and glazing bars. The sun only gets in through here
  });
}
