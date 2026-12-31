// His desk, at a quarter to six. +Z runs along it towards the window, the wall with the call on it is on +X.
// Below the edge: the top drawer, pulled out, and the chair that has known him for eleven years.
import { Kit, arc, box, cyl, drape, prism, prismX, deck, ease, wall } from './kit.js';
import { roundRect } from './mesh.js';

export const FLOOR = -15, D = -1.5, C = -3;        // the carpet, the drawer, the chair
export const DRAWER = { x: -17, z: 13.2, y: D, hx: 6.4, hz: 10.6, rc: 5.6, H: 2.7, lean: false };
export const CHAIR = { x: -17, z: -16.4, y: C, hx: 4.9, hz: 4.2, rc: 3.9, H: 1.6 };
export const SEAT = { hx: 6.9, hz: 7.6, rc: 2.8 };
export const SCREEN = { x0: -4.5, x1: 2.5, z0: -0.4, z1: 15.6, y: 0.3, sag: 1.25 }; // an ultrawide on its back
export const bend = (z) => { const { z0, z1, y, sag } = SCREEN, h = (z1 - z0) / 2, R = (h * h + sag * sag) / (2 * sag), t = z - (z0 + z1) / 2; return y + R - Math.sqrt(R * R - t * t); };

export function buildLevel() {
  const K = new Kit(), X0 = -9, X1 = 7.5, Z0 = -24, Z1 = 30.5;

  // --- the basins: a moulded tray in the drawer, and the dent in the chair ---------------------------------
  const w1 = wall(DRAWER.H, 1.3), w2 = wall(CHAIR.H, 1.12), rimD = K.basin(DRAWER, 'drawer', () => w1, 16, 8, 'tray'), rimC = K.basin(CHAIR, 'chair', () => w2, 14, 4, 'seat', { soft: true });

  // --- the desk top ----------------------------------------------------------------------------------------
  K.add(deck('desk', [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]], [], 0, 'ash', { surf: 'desk' }));
  K.add(box(X0, X0 + 0.3, -0.7, -0.001, Z0, Z1, 'ash', { skirt: true }), box(X0, X1, -0.7, -0.001, Z1 - 0.3, Z1, 'ash', { skirt: true }), box(X0, X1, -0.7, -0.001, Z0, Z0 + 0.3, 'ash', { skirt: true }));
  K.add(box(X0 + 0.8, X1, FLOOR, -0.7, Z0 + 0.6, Z1 - 0.6, 'panel', { modesty: true }));
  for (const [a, b] of [[-20.2, -4.7], [1.1, 26.8]]) { K.add(box(X0, X0 + 0.5, 0, 0.32, a, b, 'ash', { surf: 'ledge', lip: true })); K.edge('desk edge', 'ledge', [[X0 + 0.5, 0.32, a], [X0 + 0.5, 0.32, b]], [1, 0, 0]); }
  K.add(box(6.9, X1, 0, 0.46, -20.2, 28.1, 'duct', { surf: 'ledge', duct: true })); K.edge('cable duct', 'ledge', [[6.9, 0.46, -20.2], [6.9, 0.46, 28.1]], [-1, 0, 0]);
  // two big prints curl up over what stands at the ends of the desk
  { const q = arc(-17.8, -1, 2.4, 1.6, 0).reverse(); K.add(prism(X0, X1, [[-21.2, 1.6], ...q], 0, 'blueprint', { smooth: true, print: 'blueprint' })); K.edge('blueprint', 'coping', [[X0, 1.62, q[0][0]], [X1, 1.62, q[0][0]]], [0, 0, 1]); }
  { const q = arc(25.6, 1, 2.6, 1.6, 0); K.add(prism(X0, X1, [...q, [Z1, 1.6]], 0, 'planner', { smooth: true, print: 'planner' })); const z = q.at(-1)[0]; K.edge('year planner', 'coping', [[X0, 1.62, z], [X1, 1.62, z]], [0, 0, -1]); }
  K.add(box(X0 + 0.2, X1, 0, 6.4, Z0 + 0.1, -21.2, 'binders', { binders: true }));

  // --- the middle of the desk: up a ring binder, down the broken monitor ----------------------------------------
  K.add(prism(-4.1, 2.1, [[-7.6, 0.012], [-1.7, 1.5], [-0.42, 1.55]], 0, 'binder', { surf: 'card', binder: 1 }), prism(-4.1, 2.1, [[15.62, 1.55], [16.9, 1.5], [22.8, 0.012]], 0, 'binder', { surf: 'card', binder: 2 }));
  { const n = 20, p = []; for (let i = 0; i <= n; i++) { const z = SCREEN.z0 + (SCREEN.z1 - SCREEN.z0) * i / n; p.push([z, bend(z)]); } K.add(prism(SCREEN.x0, SCREEN.x1, p, 0, 'screen', { smooth: true, surf: 'screen', screen: true }));
    for (const [x, s] of [[SCREEN.x0, -1], [SCREEN.x1, 1]]) K.edge('monitor', 'ledge', p.map(q => [x, q[1], q[0]]), [s, 0, 0]); }

  // --- the front edge: pencil, keyboard, mouse --------------------------------------------------------------------
  K.rail('pencil', [[-6.6, 0.36, -13.4], [-6.6, 0.36, -6.2]], 0.085, { pencil: true });
  K.add(box(-7.0, -6.2, 0, 0.27, -12.6, -11.9, 'eraser', { surf: 'prop', eraser: 1 }), box(-7.0, -6.2, 0, 0.27, -7.9, -7.2, 'eraser', { surf: 'prop', eraser: 2 }));
  K.add(prism(-8.2, -5.4, [[1.2, 0.012], [1.9, 0.22], [11.7, 0.22], [12.4, 0.012]], 0, 'keys', { surf: 'keys', keyboard: true }));
  { const p = []; for (let i = 0; i <= 16; i++) { const t = i / 16; p.push([14.2 + 3.8 * t, 0.012 + 0.62 * Math.sin(Math.PI * Math.pow(t, 0.9)) ** 1.5]); } K.add(prism(-7.75, -5.75, p, 0, 'mouse', { smooth: true, surf: 'prop', mouse: true })); }

  // --- the wall side: two books in a line, a stapler ----------------------------------------------------------------
  for (const [y, a, b, n] of [[0.42, -13.0, -9.2, 1], [0.5, -6.2, -2.0, 2]]) K.ledge('book', box(3.4, 5.2, 0, y, a, b, 'book', { surf: 'ledge', book: n }));
  K.add(prism(3.5, 5.0, [[15.2, 0.44], [20.8, 0.92]], 0, 'stapler', { surf: 'ledge', stapler: true })); for (const [x, s] of [[3.5, -1], [5.0, 1]]) K.edge('stapler', 'ledge', [[x, 0.44, 15.2], [x, 0.92, 20.8]], [s, 0, 0]);

  // --- desk to drawer, drawer to chair ---------------------------------------------------------------------------------
  K.add(prismX(-4.2, 0.6, drape(-15.6, D, -8.0, 0, 30), D - 0.1, 'printout', { smooth: true, surf: 'paper', printout: true }));
  K.add(prism(-19.4, -14.6, [[-11.35, C + 0.012], [-11.1, C + 0.06], [-4.95, D + 0.08], [-4.6, D + 0.012]], C - 0.02, 'clipboard', { surf: 'wood', clipboard: true }));

  // --- the drawer ----------------------------------------------------------------------------------------------------------
  const dx0 = -25.5, dz0 = -5, dz1 = 25;
  K.add(deck('tray', [[dx0, dz0], [X0, dz0], [X0, dz1], [dx0, dz1]], [K.cut(DRAWER, rimD)], D, 'tray', { surf: 'tray' }));
  K.add(box(dx0, X0 + 0.4, D - 3.9, D - 0.001, dz0, dz0 + 0.35, 'ash', { side: true }), box(dx0, X0 + 0.4, D - 3.9, D + 0.32, dz1 - 0.4, dz1, 'ash', { side: true }));
  K.add(box(dx0 - 0.6, dx0, D - 4.2, D + 0.34, dz0 - 0.5, dz1 + 0.5, 'ash', { surf: 'ledge', front: true })); K.edge('drawer front', 'ledge', [[dx0, D + 0.34, dz0 - 0.5], [dx0, D + 0.34, dz1 + 0.5]], [1, 0, 0]);
  K.coping(DRAWER, rimD, 'drawer');

  // --- the chair ---------------------------------------------------------------------------------------------------------------
  { const o = roundRect(SEAT.hx, SEAT.hz, SEAT.rc, 10, 2).map(p => [CHAIR.x + p.x, CHAIR.z + 0.9 + p.z]); K.add(deck('cushion', o, [K.cut(CHAIR, rimC)], C, 'seat', { surf: 'cloth', cushion: true })); }
  const cx0 = CHAIR.x - SEAT.hx, cx1 = CHAIR.x + SEAT.hx, cz0 = CHAIR.z + 0.9 - SEAT.hz, cz1 = CHAIR.z + 0.9 + SEAT.hz;
  K.add(box(cx0, cx0 + 1.4, C - 1.7, C - 0.02, cz0 + 1.5, cz1 - 1.5, 'seat', { hidden: true }), box(cx1 - 1.4, cx1, C - 1.7, C - 0.02, cz0 + 1.5, cz1 - 1.5, 'seat', { hidden: true }), box(cx0 + 1.5, cx1 - 1.5, C - 1.7, C - 0.02, cz0, cz0 + 1.4, 'seat', { hidden: true }), box(cx0 + 1.5, cx1 - 1.5, C - 1.7, C - 0.02, cz1 - 1.4, cz1, 'seat', { hidden: true }));
  K.add(box(cx0 - 1.3, cx0 + 0.1, C + 0.4, C + 12.5, cz0 + 1.4, cz1 - 1.4, 'back', { surf: 'rubber', backrest: true }));
  K.coping(CHAIR, rimC, 'chair');

  // --- things that stand in the way ------------------------------------------------------------------------------------------------
  K.add(box(5.2, 6.8, 0, 0.3, 3.9, 9.1, 'stand', { surf: 'prop', stand: true }), box(6.0, 6.7, 2.1, 9.8, -2.2, 15.2, 'call', { surf: 'prop', call: true }));
  K.add(cyl(5.95, 0.4, 0, 2.1, 0.72, { cup: true }), cyl(5.75, 12.2, 0, 1.9, 0.86, { mug: true }), cyl(6.0, 14.7, 0, 1.5, 0.72, { cactus: true }), cyl(5.85, 23.0, 0, 0.34, 0.98, { lamp: true }), box(5.4, 6.6, 0, 1.15, -17.0, -14.6, 'prop', { tape: true }));

  // --- the room ------------------------------------------------------------------------------------------------------------------------
  K.add(box(-53, 8, FLOOR - 1, FLOOR, -31, 38, 'carpet', { floor: true }));
  K.add(box(7.5, 8.5, FLOOR, 38, -31, 38, 'wall', { wall: 'side' }), box(-53, 8.5, FLOOR, 38, -31, -29.5, 'wall', { wall: 'back' }), box(-53, 8.5, FLOOR, 38, 36, 37.5, 'wall', { wall: 'window' }), box(-53, -52, FLOOR, 38, -31, 38, 'wall', { wall: 'door' }));

  const safe = (p) => (p.y > -0.2 && p.y < 0.5 && p.x > -7.9 && p.x < 4.8 && ((p.z > -17 && p.z < -7.8) || (p.z > 23 && p.z < 25))) || (p.y < D + 0.4 && p.y > D - 0.2 && p.x < -10.4 && p.x > -24.6 && p.z > -4 && p.z < 1.6);
  const inBowl = (b, p, m) => ((p.x - b.x) / b.hx) ** 2 + ((p.z - b.z) / b.hz) ** 2 < 1 && p.y > b.y - b.H + m;
  const buried = (p) => (p.y < -0.05 && p.x > X0 + 0.3 && p.z > Z0 && p.z < Z1) || (p.y < D - 0.05 && p.y > D - 4 && p.x > dx0 - 0.6 && p.x < X0 + 0.5 && p.z > dz0 && p.z < dz1 && !inBowl(DRAWER, p, 0.2)) || (p.y < C - 0.05 && p.y > C - 2 && p.x > cx0 && p.x < cx1 && p.z > cz0 && p.z < cz1 && !inBowl(CHAIR, p, 0.2)) || (p.x > SCREEN.x0 && p.x < SCREEN.x1 && p.z > SCREEN.z0 && p.z < SCREEN.z1 && p.y > 0 && p.y < bend(p.z) + 0.1);
  return K.level({
    id: 'desk', floor: FLOOR, safe, buried, bounds: { x: [-51.6, 7.3], z: [-29.3, 35.8] }, killY: FLOOR - 1, spawn: { pos: [-1.2, 0, -16.6], yaw: 0 }, glossy: () => 0,
    light: { gi: 'gi-desk.bin', sun: [-0.42, 0.25, 0.87], color: [1.0, 0.56, 0.27], power: 12.5, outside: 'city', dim: 0.95, exposure: 0.72, squint: 0.95, probe: [-4.5, 5.2, 6] },
    window: { x: [-40, 2.5], y: [-6, 25], z: 36.8, cols: 3, rows: 13, bar: 0.42 }, // venetian blinds, open
  });
}
void ease;
