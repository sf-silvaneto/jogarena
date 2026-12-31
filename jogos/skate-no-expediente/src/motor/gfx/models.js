import * as THREE from 'three';
import { baixar } from '../baixar.js';
export async function loadBin(name) {
  const b = await baixar(`${name}.malha`), d = new DataView(b), n = d.getUint32(0, true), m = d.getUint32(4, true), ext = d.getFloat32(8, true);
  const q = new Int16Array(b, 16, n * 4), pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = (q[i * 4 + k] / 32767) * ext;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, 16 + n * 8, n * 4), 4, true));
  { const s = g.attributes.normal, f = new Float32Array(n * 3); for (let i = 0; i < n; i++) f.set([s.getX(i), s.getY(i), s.getZ(i)], i * 3); g.setAttribute('normal', new THREE.BufferAttribute(f, 3)); }
  g.setAttribute('tag', new THREE.BufferAttribute(new Uint8Array(b, 16 + n * 12, n * 4), 4, true));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, 16 + n * 16, m), 1)); return g;
}
const HIM = ['head', 'hair', 'hand_grip', 'hand_open', 'forearm', 'shoe', 'collar', 'pelvis'], THINGS = { bathroom: ['duck', 'towels', 'loo'] };
/** what he is made of, or with an id: what one room needs on top of that */
export async function loadModels(id) { const N = id ? THINGS[id] || [] : HIM, G = await Promise.all(N.map(loadBin)); return Object.fromEntries(N.map((n, i) => [n, G[i]])); }
