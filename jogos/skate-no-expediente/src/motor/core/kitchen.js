// The kitchen on a sunny Wednesday. +Z runs along the worktop to the table and the window, the tiled wall is on +X.
import { Kit, arc, ball, box, cyl, drape, prism, prismX, deck, wall } from './kit.js';

export const FLOOR = -15, T = -3;                 // the floor, the table
export const SINKS = [{ x: 0.3, z: -11.2, y: 0, hx: 4.5, hz: 3.7, rc: 3.3, H: 2.0 }, { x: 0.3, z: -2.4, y: 0, hx: 4.5, hz: 3.7, rc: 3.3, H: 2.0 }];
export const WOK = { x: 0.3, z: 7.2, y: 0, hx: 3.9, hz: 3.9, rc: 3.9, H: 1.6 };
export const HOB = { x0: -5.0, x1: 5.2, z0: 2.6, z1: 11.8 };

export function buildLevel() {
  const K = new Kit(), w1 = wall(2.0, 1.3), w2 = wall(WOK.H, 1.14);
  const rims = SINKS.map((s, i) => K.basin(s, i ? 'right sink' : 'left sink', () => w1, 14, 4, 'inox')), rimW = K.basin(WOK, 'wok', () => w2, 18, 1, 'hob');

  // --- the worktop -------------------------------------------------------------------------------------------
  const { x0, x1, z0, z1 } = HOB;
  K.add(deck('worktop', [[-7.5, -29.5], [7.5, -29.5], [7.5, 14], [-7.5, 14]], [...SINKS.map((s, i) => K.cut(s, rims[i])), [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]], 0, 'marble'));
  K.add(deck('hob', [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [K.cut(WOK, rimW)], 0, 'hob', { surf: 'glass', plate: true }));
  K.add(box(-7.5, 7.5, -0.8, -0.001, 13.7, 14, 'marble', { skirt: true }), box(-7.5, -7.2, -0.8, -0.001, -29.5, 13.7, 'marble', { skirt: true }));
  K.add(box(-7.1, 7.5, FLOOR, -0.8, 13.2, 13.95, 'cabinet', { end: true }), box(-7.1, -6.9, FLOOR + 1.6, -0.8, -29.5, 13.2, 'cabinet', { front: true }), box(-6.4, 7.5, FLOOR, -2.4, -29.5, 13.2, 'dark', { hidden: true }));
  K.add(box(-7.5, -7.0, 0, 0.32, -25.4, 14, 'marble', { surf: 'ledge', lip: true })); K.edge('counter edge', 'ledge', [[-7.0, 0.32, -25.4], [-7.0, 0.32, 14]], [1, 0, 0]);
  K.add(box(6.9, 7.5, 0, 0.46, -25.4, 14, 'marble', { surf: 'ledge' })); K.edge('back shelf', 'ledge', [[6.9, 0.46, -25.4], [6.9, 0.46, 14]], [-1, 0, 0]);
  { const q = arc(-25.4, -1, 2.4, 1.6, 0).reverse(); K.add(prism(-7.5, 7.5, [[-29.5, 1.6], ...q], 0, 'foil', { smooth: true, surf: 'foil', foil: true })); K.edge('foil', 'coping', [[-7.5, 1.62, q[0][0]], [7.5, 1.62, q[0][0]]], [0, 0, 1]); }
  SINKS.forEach((s, i) => K.coping(s, rims[i], i ? 'right sink' : 'left sink')); K.coping(WOK, rimW, 'wok');

  // --- what is out on it -----------------------------------------------------------------------------------------
  K.ledge('chopping board', box(-4.5, -0.7, 0, 0.27, -22.4, -17, 'oak', { surf: 'wood', board: true }));
  K.rail('chopstick', [[-5.9, 0.36, -15.2], [-5.9, 0.36, -8.2]], 0.075, { chopstick: true });
  K.add(box(-6.35, -5.45, 0, 0.27, -14.4, -13.9, 'rest', { surf: 'prop', rest: 1 }), box(-6.35, -5.45, 0, 0.27, -9.7, -9.2, 'rest', { surf: 'prop', rest: 2 }));

  // --- worktop to table: fresh pasta, a wooden spoon ------------------------------------------------------------------
  K.add(prism(0.2, 5.0, drape(12.4, 0, 21.75, T), T - 0.1, 'dough', { smooth: true, surf: 'dough', dough: true }));
  K.rail('wooden spoon', [[-5.4, 0.56, 12.7], [-5.4, T + 0.34, 21.0]], 0.11, { spoon: true });

  // --- the table -----------------------------------------------------------------------------------------------------------
  K.add(deck('table', [[-35, 14.6], [7.5, 14.6], [7.5, 36], [-35, 36]], [], T, 'gingham', { surf: 'cloth' }));
  K.add(box(-35, 7.5, T - 1.0, T - 0.002, 14.6, 15.0, 'gingham', { hidden: true }), box(-35, -34.6, T - 1.0, T - 0.002, 14.6, 36, 'gingham', { hidden: true }), box(-34.6, 7.5, T - 1.0, T - 0.5, 15, 36, 'gingham', { hidden: true }));
  { const q = arc(-30.6, -1, 2.4, 1.6, T).reverse(); K.add(prismX(20, 34, [[-34.6, T + 1.6], ...q], T, 'parchment', { smooth: true, surf: 'paper', parchment: 1 })); K.edge('baking paper', 'coping', [[q[0][0], T + 1.62, 20], [q[0][0], T + 1.62, 34]], [1, 0, 0]); }
  { const q = arc(4.6, 1, 2.4, 1.45, T); K.add(prismX(22.2, 31.4, [...q, [7.5, T + 1.45]], T, 'parchment', { smooth: true, surf: 'paper', parchment: 2 })); const x = q.at(-1)[0]; K.edge('baking paper', 'coping', [[x, T + 1.47, 22.2], [x, T + 1.47, 31.4]], [-1, 0, 0]); }
  { const q = arc(32.2, 1, 2.6, 1.7, T); K.add(prism(-3.0, 7.5, [...q, [36, T + 1.7]], T, 'towel', { smooth: true, surf: 'towel', teatowel: true })); const z = q.at(-1)[0]; K.edge('tea towel', 'coping', [[-3.0, T + 1.72, z], [7.5, T + 1.72, z]], [0, 0, -1]); }
  // two cheeses, a gap between
  K.add(prismX(24.6, 28.6, [[-14.2, T + 1.1], [-9.4, T + 0.012]], T, 'cheese', { surf: 'cheese', cheese: 1 }), prismX(24.6, 28.6, [[-21.9, T + 0.012], [-17.1, T + 1.1]], T, 'cheese', { surf: 'cheese', cheese: 2 }));
  K.rail('baguette', [[-20.5, T + 0.24, 21.9], [-8.5, T + 0.24, 21.9]], 0.4, { baguette: true });
  K.ledge('butter', box(-14.8, -10.2, T, T + 0.5, 31.0, 32.6, 'butter', { surf: 'ledge', butter: true }), 'x');
  K.ledge('chocolate', box(-24.4, -18.2, T, T + 0.4, 30.8, 32.8, 'chocolate', { surf: 'ledge', chocolate: true }), 'x');

  // --- things that stand in the way ---------------------------------------------------------------------------------------------
  K.add(cyl(5.98, -6.8, 0, 3.0, 0.32, { faucet: true }), cyl(5.6, -22.4, 0, 3.1, 1.1, { kettle: true }), box(4.7, 6.7, 0, 2.7, -19.8, -16.2, 'prop', { toaster: true }), cyl(5.95, -10.6, 0, 2.6, 0.5, { bottle: 'soap' }), cyl(6.0, 5.4, 0, 1.9, 0.72, { jar: true }), cyl(6.0, 7.9, 0, 3.4, 0.5, { bottle: 'oil' }), cyl(6.05, 12.7, 0, 2.3, 0.48, { mill: 1 }), cyl(6.05, 11.3, 0, 1.9, 0.44, { mill: 2 }));
  K.add(box(5.3, 6.7, 0, 0.62, 1.3, 3.3, 'sponge', { surf: 'rubber', sponge: true }));
  K.add(ball(-5.0, T + 0.8, 34.3, 0.85, { fruit: 'orange' }), ball(-7.0, T + 0.8, 34.8, 0.85, { fruit: 'orange' }), ball(-27.4, T + 0.8, 34.6, 0.72, { fruit: 'lemon' }), cyl(-10.2, 34.8, T, T + 2.4, 0.85, { jam: true }), cyl(-16.6, 34.8, T, T + 3.7, 0.78, { milk: true }), cyl(-26.0, 17.0, T, T + 1.1, 0.7, { egg: true }));

  // --- the room ----------------------------------------------------------------------------------------------------------------------
  K.add(box(-53, 8, FLOOR - 1, FLOOR, -31, 38, 'lino', { floor: true }));
  K.add(box(7.5, 8.5, FLOOR, 38, -31, 38, 'wall', { wall: 'side' }), box(-53, 8.5, FLOOR, 38, -31, -29.5, 'wall', { wall: 'back' }), box(-53, 8.5, FLOOR, 38, 36, 37.5, 'wall', { wall: 'window' }), box(-53, -52, FLOOR, 38, -31, 38, 'wall', { wall: 'door' }));

  const safe = (p) => (p.y > -0.2 && p.y < 0.5 && p.x > -5.9 && p.x < 4.4 && p.z > -25 && p.z < -16) || (p.y < T + 0.5 && p.y > T - 0.2 && p.x < 4.5 && p.x > -29 && p.z > 22.6 && p.z < 31.5 && !(p.x > -25 && p.x < -7.4));
  const inBowl = (b, p) => ((p.x - b.x) / b.hx) ** 2 + ((p.z - b.z) / b.hz) ** 2 < 1 && p.y > -b.H + 0.15;
  const buried = (p) => (p.y < -0.05 && p.x > -7.1 && p.z < 13.9 && !SINKS.some(b => inBowl(b, p)) && !inBowl(WOK, p)) || (p.y < T - 0.02 && p.y > T - 1 && p.x > -35 && p.z > 14.6);
  return K.level({
    id: 'kitchen', floor: FLOOR, safe, buried, bounds: { x: [-51.6, 7.3], z: [-29.3, 35.8] }, killY: FLOOR - 1, spawn: { pos: [1.4, 0, -23.8], yaw: 0 }, glossy: () => 0,
    light: { gi: 'gi-kitchen.bin', sun: [-0.5, 0.5, 0.71], color: [1.0, 0.90, 0.74], power: 10, outside: 'yard', dim: 0.95, exposure: 0.575, squint: 0.92, probe: [-4.5, 5.2, 6] },
    window: { x: [-31, -1], y: [-0.4, 24.5], z: 36.8, cols: 3, rows: 2, bar: 0.3 },
  });
}
