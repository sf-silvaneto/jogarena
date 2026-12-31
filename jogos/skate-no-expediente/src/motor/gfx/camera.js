// The camera operator: someone heavy on a good board, a few metres behind.
// He is stepped at the same fixed 120 Hz as the skating and interpolated with it, so nothing depends on the frame rate,
// and every value that moves him is a spring or a double low-pass: a kink in the physics is never a kink in the picture.
import * as THREE from 'three';
import { groups, G_STATIC, G_BARRIER } from '../core/world.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, UP = V(0, 1, 0), TAU = Math.PI * 2;
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, wrap = (a) => a - TAU * Math.round(a / TAU);
const ONLY = groups(0xffff, G_STATIC | G_BARRIER);
/** two low-passes in a row: smooth in value and in speed */
class Soft {
  constructor(v, k) { this.a = v.clone ? v.clone() : v; this.b = v.clone ? v.clone() : v; this.k = k; }
  to(t, dt, k = this.k) { const f = 1 - Math.exp(-k * dt); if (this.a.clone) { this.a.lerp(t, f); this.b.lerp(this.a, f); } else { this.a += (t - this.a) * f; this.b += (this.a - this.b) * f; } return this.b; }
  set(v) { if (this.a.clone) { this.a.copy(v); this.b.copy(v); } else this.a = this.b = v; }
}

export class Operator {
  constructor(phys, bounds, F) {
    this.phys = phys; this.B = bounds; this.F = F; this.A = V(); this.Av = V(); this.yaw = 0; this.yr = 0; this.goal = 0; this.gr = 0; this.side = 0; this.band = 0; this.dip = 0; this.dipV = 0; this.len = 3; this.fresh = true; this.menu = null;
    this.u = new Soft(V(0, 1, 0), 12); this.back = new Soft(0, 5); this.slope = new Soft(0, 7); this.lift = this.liftV = 0; this.ahead = new Soft(V(), 6); this.roll = new Soft(0, 7); this.fov = new Soft(50, 4.5); this.push = new Soft(V(), 16); this.wide = new Soft(0, 6); this.out = new Soft(0, 9); this.fall = new Soft(0, 6);
    const st = () => ({ p: V(), t: V(), roll: 0, fov: 50 }); this.was = st(); this.now = st();
  }
  /** jump to him on the next step instead of flying there */
  cut() { this.fresh = true; this.menu = null; }
  /** come over from wherever the menu left the lens */
  glide(p, t, fov) { this.menu = { p: p.clone(), t: t.clone(), fov, k: 0 }; }
  hit(impact) { this.dipV -= Math.min(1.7, impact * 0.2); }

  /** s: { P, V, u, air, airT, bail, mode, speed, lat (sideways m/s2, left is +), porcelain, tall } */
  step(dt, s) {
    const { P, V: vel, u } = s, F = this.F, was = this.was; if (P.distanceTo(this.A) > 4) this.fresh = true;
    if (this.fresh) { this.yaw = this.goal = Math.atan2(F.x, F.z); this.yr = this.gr = this.side = this.band = this.dip = this.dipV = 0; this.A.copy(P); this.Av.copy(vel); this.u.set(u); this.back.set(0); this.slope.set(0); this.lift = this.liftV = 0; this.ahead.set(V()); this.roll.set(0); this.fov.set(50); this.push.set(V()); this.wide.set(0); this.out.set(0); this.fall.set(0); this.len = 9; }
    // --- which way to look. Travel, not the way he faces, so switch and fakie change nothing. High on a wall the answer is already "back down".
    const steep = ss(0.12, 0.7, 1 - u.y), nh = V(u.x, 0, u.z); if (nh.lengthSq() > 1e-6) nh.normalize(); const d = V(vel.x, 0, vel.z).addScaledVector(nh, steep * 2.6 * clamp(1 - vel.y / 3, 0, 1.6)), dl = s.bail ? 0 : d.length(), w = ss(0.4, 2.2, dl);
    let e = 0; if (dl > 0.4) { const g = Math.atan2(d.x, d.z), r = clamp(wrap(g - this.goal) / dt, -4, 4); this.goal = g; e = wrap(g - this.yaw); this.gr += ((Math.abs(e) < 1 ? r : 0) - this.gr) * (1 - Math.exp(-7 * dt)); } else this.gr *= Math.exp(-7 * dt);
    // up a wall and straight back: do not run round him. Settle for a view from the side and let him swing past, the same side every time.
    if (Math.abs(e) > 2) { if (!this.side) this.side = Math.abs(e) > 2.7 ? this.open(P) : Math.sign(e); if (Math.sign(e) !== this.side) e += this.side * TAU; this.band += (0.82 - this.band) * (1 - Math.exp(-8 * dt)); }
    else { if (Math.abs(e) < this.band + 0.25) this.side = 0; if (w > 0.5) this.band *= Math.exp(-dt / (s.porcelain ? 5 : 1.3)); }
    const e2 = Math.sign(e) * Math.max(0, Math.abs(e) - this.band), W = 4.6; this.yr += clamp(W * W * e2 * w + 2 * W * (this.gr * 0.5 * w - this.yr), -13, 13) * dt; this.yr = clamp(this.yr, -2.9, 2.9); this.yaw += this.yr * dt; F.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); const R = V(-F.z, 0, F.x);

    // --- where he is, with inertia: at a steady speed there is no lag, a shove or a landing leaves the camera behind for a moment
    const A = this.A, Av = this.Av, wh = 7.5, wv = 8.5; for (const k of ['x', 'y', 'z']) { const q = k === 'y' ? wv : wh; Av[k] += (q * q * (P[k] - A[k]) + 2 * q * (vel[k] - Av[k])) * dt; A[k] += Av[k] * dt; }
    { const o = V().subVectors(A, P), l = o.length(); if (l > 1.1) A.addScaledVector(o, -(1 - 1.1 / l) * (1 - Math.exp(-9 * dt))); } // a long leash that pulls, never yanks (feet to hips when he falls)
    this.dipV += (-15 * 15 * this.dip - 2 * 0.62 * 15 * this.dipV) * dt; this.dip += this.dipV * dt;
    const us = this.u.to(u, dt), sl = this.slope.to(s.speed > 1 && !s.bail ? clamp(vel.y / Math.max(3, s.speed), -1, 1) : 0, dt), sp = Math.min(14, s.speed), back = this.back.to(s.bail ? 0.7 : 0.045 * sp + 0.6 * steep + (s.air ? 0.9 * ss(0.25, 0.7, s.airT) : 0) + (s.porcelain ? 0.2 : 0), dt), wide = this.wide.to(s.porcelain ? 1 : 0, dt);
    const tip = ss(0.15, 0.85, 1 - us.y); // lying out from a wall he takes up room towards the lens: aim at the middle of him, not at his feet
    const piv = V(0, 0.45 - 0.35 * tip, 0).addScaledVector(us, 0.35 + 0.5 * tip).add(A), look = this.ahead.to(V().copy(F).multiplyScalar((0.3 + 0.045 * sp) * (1 - 0.8 * tip)).addScaledVector(R, clamp(-this.yr * 0.28, -0.6, 0.6)).addScaledVector(UP, 0.16 * wide + (s.air ? -0.12 : 0)), dt), now = this.now; let fov;
    was.p.copy(now.p); was.t.copy(now.t); was.roll = now.roll; was.fov = now.fov;
    if (s.mode === 1) { now.p.copy(A).addScaledVector(F, 1.05).addScaledVector(R, 1.15); now.p.y += 0.22; now.t.copy(A); now.t.y += 0.62; fov = 106; }
    else if (s.mode === 2) { now.p.copy(A).addScaledVector(R, -4.4 - 0.05 * sp).addScaledVector(F, 0.8); now.p.y += 0.75; now.t.copy(A).addScaledVector(F, 0.04 * sp); now.t.y += 0.75; fov = 40 + 0.6 * sp; }
    else {
      const el = 0.25 + 0.07 * wide - 0.34 * Math.min(0, sl) - 0.10 * Math.max(0, sl) + this.fall.to(s.bail ? 0.16 : 0, dt), D = (s.tall ? 3.15 : 2.62) + back, off = V(us.x, 0, us.z).normalize(), dir = (a, o, k = this.out.b) => o.copy(F).multiplyScalar(-Math.cos(a)).addScaledVector(R, 0.14 * Math.cos(a)).addScaledVector(UP, Math.sin(a)).addScaledVector(off, k).normalize(), q = V();
      // masonry behind him: climb over it rather than crash into his back, and look a third of a second ahead to start in time
const need = (o) => { let a = 0; for (let i = 0; i < 8; i++, a += 0.14) if (!this.phys.cast(o, dir(el + a, q), D + 0.45)) break; return Math.min(1, a); }, soon = V().copy(piv).addScaledVector(vel, 0.32), shut = s.bail || !!this.phys.cast(piv, V().copy(vel).normalize(), 0.32 * vel.length() + 0.2);
      // a roof (the bath tray): he goes under it and so does the lens, never up through the planks
      const roof = (o) => { const h = this.phys.cast(o, UP, 3); return h && h.d > 0.05 && h.n.y < -0.9 ? o.y + h.d - 0.45 : 1e3; }, top = Math.min(roof(piv), shut ? 1e3 : roof(soon), this.fresh ? 1e3 : roof(now.p)), cap = top > 900 ? 1 : Math.asin(clamp((top - piv.y) / D, -0.15, 1)) - el;
      const high = Math.min(cap, Math.max(need(piv), shut ? 0 : need(soon))), wa = high > this.lift ? 13 : cap < 1 ? 12 : 7; this.liftV = clamp(this.liftV + clamp(wa * wa * (high - this.lift) - 2 * wa * this.liftV, -30, 30) * dt, -2.6, 2.6); const lift = this.lift += this.liftV * dt;
      // planks above and a wall behind: step out sideways, away from the wall
      { let k = 0; if (cap < 1) { let far = 0; for (let i = 0; i < 6; i++) { const h = this.phys.cast(piv, dir(el + Math.min(lift, cap), q, i * 0.4), D + 0.4); if (!h) { k = i * 0.4; break; } if (h.d > far + 0.15) { far = h.d; k = i * 0.4; } } } this.out.to(k, dt, k > this.out.b ? 11 : 4); }
      dir(el + lift, q);
      // still in the way: come closer, but as a person would, never in one frame
      const h = this.phys.cast(piv, q, D + 0.3), free = h && h.d > 1e-3 ? clamp(h.d - 0.3, 0.8, D) : D; if (this.fresh) { this.len = free; this.lenV = 0; } const wl = free < this.len ? 13 : 4.5; this.lenV += (wl * wl * (free - this.len) - 2 * wl * this.lenV) * dt; this.len = Math.max(0.7, this.len + this.lenV * dt);
      now.p.copy(piv).addScaledVector(q, this.len); now.t.copy(piv).add(look); fov = 50 + 1.6 * sp;
    }
    this.clear(now.p, dt); now.p.y += this.dip; now.t.y += this.dip * 0.55;
    const b = this.B; now.p.x = clamp(now.p.x, b.x[0] + 0.2, b.x[1] - 0.15); now.p.z = clamp(now.p.z, b.z[0] + 0.2, b.z[1] - 0.2);
    now.roll = s.mode ? 0 : this.roll.to(s.bail ? 0 : clamp(s.lat * 0.0085, -0.07, 0.07), dt); now.fov = this.fov.to(fov, dt, s.mode ? 9 : 4.5);
    if (this.fresh) { this.fov.set(fov); now.fov = fov; was.p.copy(now.p); was.t.copy(now.t); was.roll = now.roll; was.fov = fov; this.fresh = false; }
  }
  /** a hand's breadth of air between the lens and everything solid */
  clear(p, dt) {
    const m = 0.38, q = V(), g = this.phys.world.projectPoint(p, false, undefined, ONLY); if (g) { q.set(p.x - g.point.x, p.y - g.point.y, p.z - g.point.z); const l = q.length(); if (l < m && l > 1e-4) q.multiplyScalar((m - l) / l); else q.set(0, 0, 0); } if (this.fresh) this.push.set(q); p.add(this.push.to(q, dt));
  }
  /** which side of him has more room to swing through: +1 or -1 */
  open(P) { const o = V(P.x, P.y + 1, P.z), F = this.F, f = (s) => this.phys.cast(o, V(-F.z * -s, 0.35, F.x * -s).normalize(), 5)?.d ?? 5; return f(1) >= f(-1) ? 1 : -1; }

  /** writes the interpolated view; returns how far away he is */
  shoot(cam, a, dt, shake, t, tall) {
    const { was, now } = this, S = shake * 0.026, p = cam.position.lerpVectors(was.p, now.p, a), T = V().lerpVectors(was.t, now.t, a); let fov = lerp(was.fov, now.fov, a), roll = lerp(was.roll, now.roll, a); if (tall) fov = Math.min(90, fov * 1.22);
    const m = this.menu; if (m) { m.k += dt * 1.1; const k = ss(0, 1, m.k); p.lerpVectors(m.p, V().copy(p), k); T.lerpVectors(m.t, V().copy(T), k); fov = lerp(m.fov, fov, k); roll *= k; if (m.k >= 1) this.menu = null; }
    p.x += Math.sin(t * 38) * S; p.y += Math.sin(t * 49.4) * S; p.z += Math.cos(t * 34.2) * S; cam.up.copy(UP); cam.lookAt(T); if (roll) cam.rotateZ(roll); cam.fov = fov; cam.updateProjectionMatrix(); return p.distanceTo(T);
  }
}
