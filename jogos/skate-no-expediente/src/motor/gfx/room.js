// Picks the decorator for a level.
import { builder } from './build.js';
import { dress as bathroom } from './bathroom.js';
import { dress as desk } from './desk.js';
import { dress as kitchen } from './kitchen.js';
const DRESS = { bathroom, desk, kitchen };
/** returns { root, tick(dt, ear), outside, mirror?, ... } */
export function buildRoom(scene, level, M, models) { const B = builder(scene, level, M); DRESS[level.id](B, models); const room = B.finish(); room.dispose = () => { scene.remove(room.root); room.root.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) if (!m.userData.keep) { for (const k of ['map', 'emissiveMap', 'alphaMap', 'bumpMap']) if (m[k]?.isCanvasTexture) m[k].dispose(); m.dispose(); } }); }; return room; }
