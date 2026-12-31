// Thin wrapper over Rapier: static colliders of the level + fast ray queries.
import RAPIER from '@dimforge/rapier3d-compat';
import { prismMesh } from './mesh.js';

export const G_STATIC = 0x0001, G_DYN = 0x0002, G_BARRIER = 0x0004;
const groups = (member, filter) => ((member << 16) | filter) >>> 0;
export { RAPIER, groups };

export async function createWorld(level) {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = 1 / 120;
  const surf = new Map();
  const add = (desc, s, g = G_STATIC) => {
    const c = world.createCollider(desc.setCollisionGroups(groups(g, 0xffff)).setFriction(0.7).setRestitution(0.15));
    surf.set(c.handle, s); return c;
  };
  const cub = (b) => RAPIER.ColliderDesc.cuboid((b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2, (b.z1 - b.z0) / 2)
    .setTranslation((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
  for (const s of level.solids) {
    if (s.type === 'box') add(cub(s), s.surf || s.mat);
    else if (s.type === 'cyl') add(RAPIER.ColliderDesc.cylinder((s.y1 - s.y0) / 2, s.r).setTranslation(s.x, (s.y0 + s.y1) / 2, s.z), s.surf || s.mat);
    else if (s.type === 'ball') add(RAPIER.ColliderDesc.ball(s.r).setTranslation(s.x, s.y, s.z), s.surf || s.mat);
    else { const m = s.type === 'mesh' ? s : prismMesh(s); add(RAPIER.ColliderDesc.trimesh(new Float32Array(m.pos), new Uint32Array(m.idx)), s.surf || s.mat); }
  }
  for (const b of level.barriers) add(cub(b), 'barrier', G_BARRIER);
  for (const r of level.rails) for (let i = 0; i < r.pts.length - 1; i++) { // rails only collide with ragdolls and loose boards
    const [a, b] = [r.pts[i], r.pts[i + 1]], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d);
    const pitch = Math.atan2(Math.hypot(d[0], d[2]), d[1]), yaw = Math.atan2(d[0], d[2]);
    const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2);
    add(RAPIER.ColliderDesc.capsule(L / 2, r.r).setTranslation((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
      .setRotation({ x: cy * sp, y: sy * cp, z: -sy * sp, w: cy * cp }), 'metal', G_BARRIER);
  }
  world.step();

  const ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
  const FLT = groups(0xffff, G_STATIC), FLTB = groups(0xffff, G_STATIC | G_BARRIER);
  const cast = (o, d, max, barriers = false) => {
    ray.origin.x = o.x; ray.origin.y = o.y; ray.origin.z = o.z; ray.dir.x = d.x; ray.dir.y = d.y; ray.dir.z = d.z;
    const h = world.castRayAndGetNormal(ray, max, true, undefined, barriers ? FLTB : FLT);
    if (!h) return null;
    return { d: h.timeOfImpact, n: h.normal, surf: surf.get(h.collider.handle) };
  };
  return { world, cast, RAPIER };
}
