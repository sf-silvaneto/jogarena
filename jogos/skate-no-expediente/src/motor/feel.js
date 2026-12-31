// What the ride does to a body, read off the simulation step by step: the push of the ground, slip of the wheels, turn.
// Also hides the places where the simulation has to jump (touching down, locking on): the picture catches up in a few frames.
import * as THREE from 'three';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), ONE = Q(), clamp = THREE.MathUtils.clamp, G = 9.81;

export class Feel {
  constructor() { this.now = { pos: V(), q: Q(), bq: Q() }; this.was = { pos: V(), q: Q(), bq: Q() }; this.raw = { pos: V(), q: Q() }; this.vel = V(); this.ep = V(); this.eq = Q(); this.acc = V(); this.t = V(); this.d = Q(); this.e2 = Q(); this.reset(); }
  /** x, u, f: what he feels under his feet in m/s2, in the rider's frame (standing still is 0, 9.81, 0); g: the same as a load, 1 is standing */
  reset(sk) { this.x = 0; this.u = G; this.f = 0; this.slip = 0; this.twist = 0; this.lat = 0; this.acc.set(0, 0, 0); this.ep.set(0, 0, 0); this.eq.identity(); if (!sk) return; this.raw.pos.copy(sk.pos); this.raw.q.copy(sk.q); this.vel.copy(sk.vel); for (const s of [this.now, this.was]) { s.pos.copy(sk.pos); s.q.copy(sk.q); s.bq.copy(sk.boardQ); } }
  get g() { return this.u / G; }
  step(dt, sk) {
    const { now, was, raw, t, d } = this; was.pos.copy(now.pos); was.q.copy(now.q); was.bq.copy(now.bq); const k = (r) => 1 - Math.exp(-r * dt);
    // (quaternions are normalised here: those of the simulation drift off unit length)
    // jumps of place and of attitude, beyond what speed and spin explain, are paid off over the next few steps
    t.copy(sk.pos).sub(raw.pos).addScaledVector(sk.vel, -dt); let l = t.length(); if (l > 0.012) this.ep.addScaledVector(t, -(1 - 0.012 / l)); this.ep.multiplyScalar(Math.exp(-20 * dt)).clampLength(0, 0.35);
    d.copy(sk.q).invert().premultiply(raw.q).normalize(); l = 2 * Math.acos(clamp(Math.abs(d.w), 0, 1)); if (l > 0.09 && l < 1.7) { this.e2.identity().slerp(d, 1 - 0.09 / l); this.eq.multiply(this.e2); } this.eq.slerp(ONE, k(22));
    now.pos.copy(sk.pos).add(this.ep); now.q.copy(sk.q).premultiply(this.eq).normalize(); now.bq.copy(sk.boardQ).premultiply(this.eq).normalize(); raw.pos.copy(sk.pos); raw.q.copy(sk.q);
    if (was.bq.angleTo(now.bq) > 1.7) was.bq.copy(now.bq); // half a turn in one step is bookkeeping (nose and tail renamed), never draw it
    // force: a knock (landing, a kink) is an event, not a load, so it is left out here
    t.copy(sk.vel).sub(this.vel); this.vel.copy(sk.vel); const knock = t.length() > 0.45, on = sk.state === 'ground' || sk.state === 'grind'; if (!knock) { t.divideScalar(dt); this.acc.lerp(t, k(on ? 16 : 30)); if (on) t.y += G; else t.set(0, 0, 0); this.x += (t.dot(sk.x) - this.x) * k(14); this.u += (clamp(t.dot(sk.u), -5, 50) - this.u) * k(14); this.f += (t.dot(sk.f) - this.f) * k(14); }
    // sideways pull seen from above the board, left of travel is +
    const v = sk.vel.length(); { const L = this.t.crossVectors(sk.u, sk.vel); const a = v > 0.8 && on ? clamp(this.acc.dot(L) / v, -14, 14) : 0; this.lat += (a - this.lat) * k(9); }
    // the angle between the board and where it is really going, whichever end leads; + is the board turned to the left
    const PI = Math.PI, half = (a) => a - PI * Math.round(a / PI); let s = 0; if (sk.state === 'ground' && v > 0.8 && !sk.drop) s = sk.slipAng ?? half(-Math.atan2(sk.vel.dot(sk.x), sk.vel.dot(sk.f)));
    this.slip = half(this.slip + half(s - this.slip) * k(24)); // the short way round: a revert runs through 90 degrees without passing zero
    this.twist = sk.state === 'ground' && Math.abs(sk.slide) > PI / 2 ? Math.sign(sk.slide) * (PI - Math.abs(this.slip)) : this.slip; // the same, counted on past 90
  }
}
