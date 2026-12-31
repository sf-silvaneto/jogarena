// When it goes wrong the solved skeleton becomes ten rigid bodies, the board and the briefcase become two more.
import * as THREE from 'three';
import { RAPIER, groups, G_DYN, G_STATIC, G_BARRIER } from './world.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), up = V(0, 1, 0);

export class Ragdoll {
  constructor(world, rp, sk, info, bag) {
    this.w = world; this.B = {}; const J = rp.J, v = sk.vel, col = groups(G_DYN, G_STATIC | G_BARRIER);
    const R = (n) => (Math.random() - 0.5) * n, mk = (name, pos, quat, desc, mass, fr = 0.55, off) => {
      const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z).setRotation(quat).setLinvel(v.x + R(0.6), v.y + R(0.4) + 0.4, v.z + R(0.6)).setLinearDamping(0.12).setAngularDamping(name === 'board' || name === 'case' ? 0.35 : 1.9).setCcdEnabled(true));
      if (off) desc.setTranslation(off.x, off.y, off.z); world.createCollider(desc.setMass(mass).setFriction(fr).setRestitution(0.12).setCollisionGroups(col), b); this.B[name] = b; return b; };
    const mid = (a, b) => a.clone().add(b).multiplyScalar(0.5), dir = (a, b) => new THREE.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize()), len = (a, b) => a.distanceTo(b);
    this.limb = {}; const seg = (n, a, b, r, m) => { const L = Math.max(0.08, len(a, b)); this.limb[n] = L; return mk(n, mid(a, b), dir(a, b), RAPIER.ColliderDesc.capsule(Math.max(0.01, L / 2 - r), r), m); };
    this.q0 = { pel: rp.Jq.pel.clone(), chest: rp.Jq.chest.clone(), head: rp.Jq.head.clone() };
    mk('pel', J.pel, rp.Jq.pel, RAPIER.ColliderDesc.capsule(0.05, 0.11), 12); // he lands on the soft part, and the soft part gives it back
    for (const s of [1, -1]) world.createCollider(RAPIER.ColliderDesc.ball(0.225).setTranslation(0.158 * s, -0.092, -0.215).setMass(2.5).setFriction(0.45).setRestitution(0.78).setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max).setCollisionGroups(col), this.B.pel);
    mk('chest', J.chest, rp.Jq.chest, RAPIER.ColliderDesc.capsule(0.08, 0.125), 14); mk('head', J.head, rp.Jq.head, RAPIER.ColliderDesc.ball(0.11), 4);
    for (const s of ['L', 'R']) { seg('ua' + s, J['sh' + s], J['el' + s], 0.045, 2); seg('fa' + s, J['el' + s], J['ha' + s], 0.04, 1.4); seg('th' + s, J['hi' + s], J['kn' + s], 0.06, 6); seg('sh' + s, J['kn' + s], J['an' + s], 0.05, 3.5); }
    const loc = (b, p) => { const t = b.translation(), q = b.rotation(); return p.clone().sub(V(t.x, t.y, t.z)).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w).invert()); }, joint = (a, b, p) => { const A = this.B[a], C = this.B[b]; world.createImpulseJoint(RAPIER.JointData.spherical(loc(A, p), loc(C, p)), A, C, true); };
    joint('pel', 'chest', mid(J.pel, J.chest)); joint('chest', 'head', J.neck); for (const s of ['L', 'R']) { joint('chest', 'ua' + s, J['sh' + s]); joint('ua' + s, 'fa' + s, J['el' + s]); joint('pel', 'th' + s, J['hi' + s]); joint('th' + s, 'sh' + s, J['kn' + s]); }
    this.neck = loc(this.B.chest, J.neck); this.feet = Object.fromEntries(['L', 'R'].map(s => { const q = this.B['sh' + s].rotation(); return [s, new THREE.Quaternion(q.x, q.y, q.z, q.w).invert().multiply(rp.Jq['ft' + s])]; }));
    const bq = sk.boardQ, b = mk('board', sk.pos, bq, RAPIER.ColliderDesc.cuboid(0.1, 0.012, 0.36), 2.6, 0.35); world.createCollider(RAPIER.ColliderDesc.cuboid(0.095, 0.026, 0.225).setTranslation(0, -0.056, 0).setMass(1).setFriction(0.12).setCollisionGroups(col), b);
    const f = sk.f, u = sk.u; b.setAngvel({ x: f.x * (info.freeRoll || R(5)) + R(3), y: f.y + u.y * (info.freeYaw || R(5)), z: f.z * (info.freeRoll || R(5)) + R(3) }, true); b.setLinvel({ x: v.x * 1.05 + R(1.4), y: Math.max(0.6, v.y * 0.3) + 0.9, z: v.z * 1.05 + R(1.4) }, true);
    const ct = bag.userData.centre, c = ct.clone().applyQuaternion(bag.quaternion).add(bag.position), k = mk('case', c, bag.quaternion, RAPIER.ColliderDesc.cuboid(...bag.userData.half), 2.4, 0.5); k.setAngvel({ x: R(9), y: R(9), z: R(9) }, true); k.setLinvel({ x: v.x * 0.9 + R(2), y: Math.max(0.5, v.y * 0.3) + 2.2, z: v.z * 0.9 + R(2) }, true);
    const sp = v.length(), t = v.clone().normalize(), ax = V(0, 1, 0).cross(t); this.B.chest.applyTorqueImpulse({ x: ax.x * sp * 0.35, y: R(2), z: ax.z * sp * 0.35 }, true);
    this.hits = 0;
  }
  read(rp) {
    const J = rp.J, T = (n) => { const t = this.B[n].translation(); return V(t.x, t.y, t.z); }, Qn = (n) => { const q = this.B[n].rotation(); return new THREE.Quaternion(q.x, q.y, q.z, q.w); };
    const ends = (n, a, b) => { const p = T(n), d = V(0, this.limb[n] / 2, 0).applyQuaternion(Qn(n)); J[a].copy(p).sub(d); J[b].copy(p).add(d); };
    J.pel.copy(T('pel')); J.chest.copy(T('chest')); J.head.copy(T('head')); rp.Jq.pel.copy(Qn('pel')); rp.Jq.chest.copy(Qn('chest')); rp.Jq.head.copy(Qn('head')); J.neck.copy(this.neck).applyQuaternion(rp.Jq.chest).add(J.chest);
    for (const s of ['L', 'R']) { const k = {}; for (const x of ['a', 'b', 'c', 'd']) k[x] = 0; ends('ua' + s, 'sh' + s, 'el' + s); const el = J['el' + s].clone(); ends('fa' + s, 'el' + s, 'ha' + s); J['el' + s].lerp(el, 0.5); ends('th' + s, 'hi' + s, 'kn' + s); const kn = J['kn' + s].clone(); ends('sh' + s, 'kn' + s, 'an' + s); J['kn' + s].lerp(kn, 0.5); rp.Jq['ft' + s].copy(Qn('sh' + s)).multiply(this.feet[s]); }
    rp.fc = V(0, 0, 1).applyQuaternion(rp.Jq.chest); rp.bu = V(0, 1, 0).applyQuaternion(rp.Jq.chest); rp.bailAxis = V(0, 1, 0).applyQuaternion(rp.Jq.chest);
    rp.board.position.copy(T('board')); rp.board.quaternion.copy(Qn('board')); const q = Qn('case'); rp.case.quaternion.copy(q); rp.case.position.copy(T('case')).sub(rp.case.userData.centre.clone().applyQuaternion(q));
  }
  get pos() { const t = this.B.pel.translation(); return V(t.x, t.y, t.z); }
  get speed() { const t = this.B.pel.linvel(); return Math.hypot(t.x, t.y, t.z); }
  dispose() { for (const b of Object.values(this.B)) this.w.removeRigidBody(b); }
}
