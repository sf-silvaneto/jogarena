// The skating itself. No animation clips and no trick table: the board has real yaw / pitch / roll
// rates, the feet only catch it when the grip is coming round, and what the trick is called is
// worked out afterwards from what actually happened (see tricks.js).
//
// Frames: `q` is the rider's frame (+Z = the direction the front foot points, +Y = up the body).
// The board lives inside it as { yaw, pitch, roll }. Regular stance: the chest faces local -X.
import { Vector3 as V3, Quaternion, Matrix4 } from 'three';

export const DECK_H = 0.085;       // deck centre above the wheel contact
export const WHEELBASE = 0.2;      // truck offset from the centre
const SOFT = new Set(['rubber', 'card', 'cheese']); // cardboard and cheese give: a thump, never a broken nose
const G = 9.81, TAU = Math.PI * 2, PI = Math.PI;
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (a) => a - TAU * Math.round(a / TAU);
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export const TUNE = {
  pushTop: 10.4, pushAcc: 5.0, pushCycle: 0.62, pushSlow: 0.24, // the cycle stretches from 0.62 to 0.86 s with speed
  roll: 0.1, drag: 0.0034, bowlRoll: 0.03, bowlDrag: 0.0013, brake: 3.6, slideMu: 2.05, slideBite: 2, landMu: 3.6, grip: 16,
  pump: 1.9, lipOut: 2.6, fall: 0.9, bowlG: 11.5, // lipOut: slower than this over the coping with W held = roll out onto the deck
  popMin: 0.32, popMax: 1.05, charge: 0.36, gRise: 1.15, gFall: 1.42,
  flipTime: 0.4, shuvTime: 0.4, spinMax: 6.5, spinReach: 7.8,
  catchRoll: 1.1, catchYaw: 1.1, hurry: 1.6, lateRoll: 1.2, lateYaw: 1.2, buffer: 0.13,
  grindMu: 0.045, slideMuRail: 0.065, ledgeMu: 0.065,
  balMax: 0.58, balCentre: 7, balTip: 4.5, balCtl: 3.4, balFree: 8, offHold: 0.16, manBal: 4.6, manCtl: 3.4, manT0: 0.24,
};

export const NEUTRAL = () => ({ steer: 0, push: false, brake: false, crouch: false, flipX: 0, flipY: 0, power: 1, manual: 0, trim: 0, scoop: 0 });

const t1 = new V3(), t2 = new V3(), t3 = new V3(), tq = new Quaternion(), tm = new Matrix4();
const basis = (q, f, u) => { // q from forward + up, up wins
  t1.crossVectors(u, f); if (t1.lengthSq() < 1e-8) return q; t1.normalize(); t2.crossVectors(t1, u).normalize();
  return q.setFromRotationMatrix(tm.makeBasis(t1, u, t2));
};

export class Skater {
  constructor(world, level, seed = 7) {
    this.w = world; this.level = level; this.seed = seed;
    this.pos = new V3(); this.vel = new V3(); this.q = new Quaternion();
    this.f = new V3(); this.u = new V3(); this.x = new V3();
    this.board = { yaw: 0, pitch: 0, roll: 0, vy: 0, vr: 0, vp: 0, free: false };
    this.events = []; this.boardQ = new Quaternion();
    this.segs = [];
    for (const e of level.edges) {
      const pts = e.pts.map(p => new V3(...p)), chain = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const u = pts[i + 1].clone().sub(pts[i]), len = u.length(); u.normalize();
        const S = new V3().crossVectors(u, Y).normalize(), N = new V3().crossVectors(S, u).normalize();
        const s = { e, a: pts[i], b: pts[i + 1], u, len, S, N, i, chain, side: e.sides?.[i] || e.side }; chain.push(s); this.segs.push(s);
      }
    }
    this.marker = { pos: new V3(...level.spawn.pos), yaw: level.spawn.yaw };
    this.reset();
  }

  rnd() { this.seed = (this.seed * 1664525 + 1013904223) >>> 0; return this.seed / 4294967296 * 2 - 1; }
  emit(type, d = {}) { this.events.push({ type, t: this.time, ...d }); }

  reset(m = this.marker, speed = 0) {
    this.pos.copy(m.pos).addScaledVector(Y, DECK_H); this.q.setFromAxisAngle(Y, m.yaw);
    this.axes(); this.vel.copy(this.f).multiplyScalar(speed);
    Object.assign(this.board, { yaw: 0, pitch: 0, roll: 0, vy: 0, vr: 0, vp: 0, free: false });
    this.state = 'ground'; this.time ??= 0; this.stateT = 0; this.charge = 0; this.wasCrouch = false;
    this.aim = null; this.lean = 0; this.way = 1; this.pushT = -1; this.slide = 0; this.slideOn = false; this.spin = 0; this.bodyYaw = 0;
    this.manual = 0; this.manV = 0; this.manHold = 0; this.manCool = 0; this.grind = null; this.cool = 0; this.airT = 0;
    this.flickX = 0; this.flickY = 0; this.pred = null; this.predN = 0; this.popped = false; this.autoPop = 0; this.surf = 'paving';
    this.crouchAmt = 0; this.compress = 0; this.lastSafe ??= { pos: m.pos.clone(), yaw: m.yaw }; this.safeT = 0; this.sketch = 0; this.n0 = null;
    this.bal = 0; this.balV = 0; this.balAmt = 0; this.slideV = 0; this.slideHow = ''; this.slideLock = 0; this.slipAng = 0; this.slideAmt = 0; this.drop = null; this.inT = 0; this.bufPop = null; this.bufFlick = null; this.trimS = 0; this.approach = 0;
    this.tran = null; this.rollOut = false; this.bumpT = 0;
    this.updateBoardQ();
  }

  axes() { this.f.copy(Z).applyQuaternion(this.q); this.u.copy(Y).applyQuaternion(this.q); this.x.copy(X).applyQuaternion(this.q); }
  updateBoardQ() {
    const b = this.board;
    this.boardQ.copy(this.q).multiply(tq.setFromAxisAngle(X, -b.pitch)).multiply(tq.setFromAxisAngle(Y, b.yaw)).multiply(tq.setFromAxisAngle(Z, b.roll));
  }
  get speed() { return this.vel.length(); }
  get fakie() { return this.vel.dot(this.f) < -0.4; }

  step(dt, inp) {
    this.time += dt; this.stateT += dt; this.cool = Math.max(0, this.cool - dt); this.manCool = Math.max(0, this.manCool - dt);
    this.sketch = Math.max(0, this.sketch - dt * 1.4);
    if (this.state === 'bail') { this.updateBoardQ(); return; }
    this.axes();
    // crouch charge is shared by every state: load anywhere, pop anywhere there is something to pop off
    let release = false;
    if (inp.crouch) this.charge = Math.min(1, this.charge + dt / TUNE.charge);
    else if (this.wasCrouch) release = true;
    this.wasCrouch = inp.crouch;
    // a bare flick on the ground does a quick load and pops by itself
    if (this.autoPop > 0) { this.autoPop -= dt; this.charge = Math.min(0.72, this.charge + dt / 0.2); if (this.autoPop <= 0 && !inp.crouch) release = true; }
    else if (!inp.crouch && !release && this.state !== 'air' && (inp.flipX || inp.flipY) && !this.flickHeld) { this.autoPop = 0.13; }
    this.flickHeld = !!(inp.flipX || inp.flipY);
    if (this.flickHeld) this.pend = { x: inp.flipX, y: inp.flipY, p: inp.power || 1, s: inp.scoop, t: this.time };
    this.crouchAmt = damp(this.crouchAmt, inp.crouch || this.autoPop > 0 ? 1 : 0, 11, dt);

    if (this.state === 'ground') this.stepGround(dt, inp, release);
    else if (this.state === 'grind') this.stepGrind(dt, inp, release);
    else this.stepAir(dt, inp, release);
    for (const [k, [lo, hi]] of Object.entries(this.level.bounds)) { // the room has walls, whatever the rays say
      if (this.pos[k] < lo) { this.pos[k] = lo; this.vel[k] = Math.abs(this.vel[k]) * 0.3; }
      if (this.pos[k] > hi) { this.pos[k] = hi; this.vel[k] = -Math.abs(this.vel[k]) * 0.3; }
    }
    if (this.state === 'ground' || this.state === 'air') this.stayOutside();
    if (!inp.crouch && this.autoPop <= 0) this.charge = Math.max(0, this.charge - dt * 6);
    if (this.pos.y < this.level.killY) this.bail('fell out of this world');
    this.axes(); this.updateBoardQ();
  }

  /** a ray that starts inside a box sees nothing, so being inside one is never allowed to last a step */
  stayOutside() {
    const { pos, vel } = this, ok = this.okPos ||= pos.clone(), h = this.w.cast(t3.copy(pos).addScaledVector(Y, 0.03), Y, 0.05);
    if (!h || h.d > 1e-5) { ok.copy(pos); return; }
    const back = t1.copy(ok).sub(pos), L = back.length(); if (L > 0.5 || L < 1e-6) { ok.copy(pos); return; }
    back.divideScalar(L); const v = vel.dot(back); if (v < 0.4) vel.addScaledVector(back, 0.4 - v); pos.copy(ok).addScaledVector(back, 0.01);
  }

  // ---------------------------------------------------------------- ground
  stepGround(dt, inp, release) {
    const { pos, vel, f, u, x } = this;
    if (this.drop) return this.stepRollIn(dt, inp, release);
    if (release || this.buffered()) return this.pop(inp);
    const sp0 = vel.length(), y0 = pos.y, bowl = this.bowlAt(pos, 0.22); this.bumpT = Math.max(0, this.bumpT - dt);
    vel.addScaledVector(u, -vel.dot(u)); { const s = vel.length(); if (s > 0.01) vel.multiplyScalar(sp0 / s); }
    const side = -G * x.y;                                     // gravity across the board
    vel.y -= G * dt; vel.addScaledVector(u, -vel.dot(u)); const spG = vel.length();
    const flat = u.y > 0.975, grass = this.surf === 'grass';

    // steering: lean the trucks, the path curves
    const turnCap = this.manual ? 0.45 : 1;
    this.lean = damp(this.lean, inp.steer * turnCap, inp.steer * this.lean < 0 ? 22 : 16, dt);
    let along = vel.dot(f); const sp = Math.abs(along);
    if (sp > 0.4) this.way = along > 0 ? 1 : -1;               // which end of the board leads

    // carving: about one g of side force, a little more when it is fast, so the radius stays readable; the wall of a basin pushes back harder
    const kMax = Math.min(0.62, Math.max(bowl ? TUNE.bowlG : 0, 8.6 + 0.4 * Math.max(0, sp - 5)) / Math.max(1, sp * sp));
    let rate = this.lean * kMax * sp;                         // left is left of travel, whichever end leads
    if (sp < 1.6) rate += this.lean * 2.3 * (1 - sp / 1.6);   // kick-turns when nearly stopped
    if (!this.stepSlide(dt, inp, sp0, rate)) {
      // the wheels grip sideways, so on a slope the pull across the board turns it down the fall line instead of being eaten
      if (this.inT <= 0 && u.y < 0.985 && sp0 > 0.3) rate += clamp(TUNE.fall * this.way * side / Math.max(sp, 1.1), -4.5, 4.5);
      this.q.premultiply(tq.setFromAxisAngle(u, rate * dt)); vel.applyAxisAngle(u, rate * dt); this.axes(); // a stale frame here ate a third of every turn
      const s1 = vel.length(), lat = vel.dot(x);
      if (this.inT > 0) this.fallIn(dt, inp, lat);
      else {
        const kill = clamp(lat, -TUNE.grip * dt, TUNE.grip * dt); vel.addScaledVector(x, -kill);
        if (s1 > 1 && Math.abs(lat) < 0.2 * s1) vel.multiplyScalar(s1 / vel.length()); // rolling true: turning costs nothing
      }
      if (inp.brake && sp0 > 0) { const s = vel.length(); if (s > 0) vel.multiplyScalar(Math.max(0, s - TUNE.brake * dt) / s); }
    }
    this.graze();

    // rolling resistance
    { const s = vel.length(); if (s > 0) vel.multiplyScalar(Math.max(0, s - ((bowl ? TUNE.bowlRoll : TUNE.roll) + (bowl ? TUNE.bowlDrag : TUNE.drag) * s * s + (grass ? 5 : 0)) * dt) / s); }

    // pushing: the foot sweeps the floor at pushT 0.28..0.55, but the body carries the effort through the whole cycle
    along = vel.dot(f);
    const top = bowl ? 0.8 * this.bowlTop(bowl) : TUNE.pushTop, pace = Math.abs(along) / top;
    const canPush = inp.push && !this.walled && !inp.brake && !inp.crouch && !this.manual && this.autoPop <= 0 && flat && pace < 0.985 && this.slide === 0;
    if (this.pushT < 0 && canPush) { this.pushT = Math.abs(along) < 1 ? 0.2 : 0; this.pushSign = this.way; } // from a standstill the foot is already down
    if (this.pushT >= 0) {
      const p0 = this.pushT; this.pushT += dt / (TUNE.pushCycle + TUNE.pushSlow * Math.min(1, pace));
      if (p0 <= 0.28 && this.pushT > 0.28 && flat && !inp.crouch) this.emit('push');
      if (canPush) { const k = Math.sin(PI * clamp((this.pushT - 0.2) / 0.45, 0, 1)); vel.addScaledVector(f, this.pushSign * TUNE.pushAcc * Math.max(0, 1 - pace * pace) * (0.62 + 1.33 * k) * dt); }
      if (this.pushT >= 1 || (inp.crouch && this.pushT > 0.6)) this.pushT = -1;
    }

    // manual: an inverted pendulum over one axle
    this.stepManual(dt, inp);

    this.elbowRoom(dt);
    // obstacles in the way
    if (this.obstacle(dt, bowl)) return;
    if (bowl && this.atLip(bowl, inp, dt)) return;

    pos.addScaledVector(vel, dt);
    const n = new V3(); let c, lift = 0;
    if (bowl) { c = this.rideBowl(bowl, n); this.surf = 'porcelain'; this.basin = bowl.name; } else {
    // four wheels look for the floor
    const lead = vel.dot(f) >= 0 ? 1 : -1, hit = [];
    for (const i of [1, -1]) for (const j of [1, -1]) {
      t3.copy(pos).addScaledVector(f, WHEELBASE * i).addScaledVector(x, 0.075 * j).addScaledVector(u, 0.32);
      const h = this.w.cast(t3, t1.copy(u).negate(), 0.32 + DECK_H + 0.28);
      hit.push(h && h.d > 1e-4 ? { p: t3.clone().addScaledVector(u, -h.d), gap: h.d - 0.32 - DECK_H, n: h.n, surf: h.surf } : null);
    }
    const [fl, fr, bl, br] = hit, F = lead > 0 ? [fl, fr] : [bl, br], B = lead > 0 ? [bl, br] : [fl, fr];
    const best = (a) => (a[0] && a[1] ? (a[0].gap < a[1].gap ? a[0] : a[1]) : a[0] || a[1]);
    const lf = best(F), lb = best(B);
    const sp1 = vel.length(), sep = lf ? vel.x * lf.n.x + vel.y * lf.n.y + vel.z * lf.n.z : 0; let keel = null;
    if (!lf ? !lb || sp1 > 0.9 : (lf.gap > 0.02 && sep > 1.75) || lf.gap > 0.2) { // the front wheels ran out of floor: he is off once the middle of the board is too
      keel = u.y > 0.66 && this.w.cast(t3.copy(pos).addScaledVector(u, 0.32), t1.copy(u).negate(), 0.32 + DECK_H + 0.03);
      if (!keel || keel.d < 1e-4 || keel.n.x * vel.x + keel.n.y * vel.y + keel.n.z * vel.z > 0.3) return this.leave(inp);
    }
    const mid = (a, b) => (a && b ? a.p.clone().add(b.p).multiplyScalar(0.5) : (a || b)?.p.clone());
    const pF = mid(fl, fr), pB = mid(bl, br);
    if (keel) { n.set(keel.n.x, keel.n.y, keel.n.z); c = pos.clone().addScaledVector(u, 0.32 - keel.d); } else if (pF && pB) {
      const df = pF.clone().sub(pB);
      const pL = mid(fl, bl), pR = mid(fr, br);
      const dx = fl && bl && fr && br ? pL.sub(pR) : x.clone();
      n.crossVectors(df, dx).normalize(); c = pF.add(pB).multiplyScalar(0.5);
    } else { const h = lf || lb; n.set(h.n.x, h.n.y, h.n.z); c = pos.clone().addScaledVector(u, -DECK_H - h.gap); }
    if (n.dot(u) < 0.5) return this.leave(inp);
    this.surf = (keel || lf || lb).surf;
    }

    // pumping: legs doing work against the curve (angular momentum about the curve centre)
    const spd = vel.length();
    if (spd > 0.3) {
      const curve = -(t1.copy(n).sub(u).dot(vel) / spd) / dt, room = bowl ? this.bowlTop(bowl) - Math.sqrt(spd * spd + 2 * G * Math.max(0, pos.y - bowl.y + bowl.H)) : 9.5 - spd;
      if (curve > 0.4 && (inp.push || inp.crouch) && room > 0) vel.multiplyScalar(1 + (TUNE.pump * Math.min(1, room / 0.5) * Math.min(curve, 5) * dt) / spd);
      this.compress = damp(this.compress, clamp(curve * spd * 0.03, -0.4, 0.8), 14, dt);
    }
    // keep speed through smooth transitions, lose it in hard kinks
    const spP = vel.length(), into = vel.dot(n); vel.addScaledVector(n, -into);
    const s2 = vel.length(); if (s2 > 0.01 && Math.abs(into) < 0.35 * spP) vel.multiplyScalar(spP / s2); // spP: with what the legs just added
    if (bowl) pos.copy(c); else { lift = DECK_H - pos.clone().sub(c).dot(n); pos.addScaledVector(n, lift > 0.03 ? Math.max(0.03, lift * 0.35) : lift > 0 ? lift : lift * (1 - Math.exp(-40 * dt))); } // up a step: quickly, not in one frame
    const want = basis(new Quaternion(), this.f, n); if (bowl) this.q.copy(want); else this.q.slerp(want, 1 - Math.exp(-70 * dt));
    // height is speed: whatever the normals did, a metre down is always worth the same
    if (this.stateT > 0.02 && s2 > 1 && Math.abs(into) < 0.35 * spd) { const v = vel.length(), e = v * v - (spG * spG - sp0 * sp0) - 2 * G * (pos.y - y0); if (e > 0) vel.multiplyScalar(clamp(Math.sqrt(e) / v, 1 - 25 * dt / v, 1 + 25 * dt / v)); }

    if (this.surf === 'stairs' && spd > 1.2) { this.shake = 1; if (spd > 2.6) return this.bail('ate the stairs'); }

    // roll into a coping stall / grind when crossing it slowly
    if (!bowl && this.cool <= 0 && u.y < 0.93) this.tryGrind(dt, inp, true); // in a basin only a jump gets him onto the rim

    if (flat && spd < 9 && this.surf !== 'ledge' && this.surf !== 'stairs' && this.surf !== 'wood' && (!this.level.safe || this.level.safe(pos))) {
      this.safeT += dt; if (this.safeT > 0.8) { this.safeT = 0; this.lastSafe = { pos: pos.clone().addScaledVector(u, -DECK_H), yaw: this.yawOf(vel.length() > 0.5 ? vel : f) }; }
    }
    // board settles back under the feet
    const b = this.board; b.pitch = this.manual ? this.manual * this.manA : damp(b.pitch, 0, 22, dt); b.roll = damp(b.roll, -this.lean * this.way * 0.16 * (this.slide ? 0 : 1), 14, dt);
    b.yaw = damp(b.yaw, Math.round(b.yaw / PI) * PI, 20, dt);
  }

  /** Power slide. `slide` is the angle from the line of travel to the leading end of the board (+ = to his left).
   *  The board is thrown and held by the feet; the line only bends through friction, steering and the hook-up. */
  stepSlide(dt, inp, sp0, rate) {
    const { vel, u, f, x } = this, st = Math.abs(inp.steer), sg = Math.sign(inp.steer), wall = u.y < 0.93;
    if (this.stateT <= dt * 1.5) { this.slideV = 0; this.slideHow = 'skid'; this.lead = vel.dot(f) < 0 ? -1 : 1; this.slash = false; } // just landed: `slide` is how crooked
    if (this.slideLock && (!inp.brake || inp.steer * this.slideLock < 0.15)) this.slideLock = 0;
    if (!this.slideOn && inp.brake && st > 0.3 && sp0 > (wall ? 0.9 : 1.8) && !this.manual && !this.slideLock) {
      if (!this.slide) { this.lead = this.way; this.slideV = 0; }
      this.slideOn = true; this.slideDir = sg; this.slideT = 0; this.slideHold = 0; this.slideAim = 0; this.slideHow = 'drift'; this.slash = false; this.inT = 0; this.emit('slide');
    }
    if (!this.slideOn && !this.slide) { this.slipAng = 0; this.slideAmt = 0; return false; }

    // where the board really points, seen from the line of travel (gravity and walls bend the line too)
    let a = this.slide;
    if (sp0 > 0.3) {
      a = Math.atan2(t1.crossVectors(vel, f).dot(u), vel.dot(f)); if (this.lead < 0) a -= PI; a += TAU * Math.round((this.slide - a) / TAU);
      if (Math.abs(a - this.slide) > 1.2 && this.slideOn) { this.slash = true; a = wrap(a); if (a * this.slideDir > 0) { a -= PI * this.slideDir; this.lead *= -1; } } // stalled on a wall and coming back down: swing on round
    }
    const was = this.slide, stop = sp0 < (wall ? 0 : 0.8);
    let goal = 0, w = 11;
    if (this.slideOn) {
      this.slideT += dt; const D = this.slideDir;
      if (this.slideHow === 'drift' && !this.slash) {
        if (st > 0.3 && sg === D) { this.slideAim = 0.55 + 0.87 * Math.min(1, (st - 0.3) / 0.45); if (st > 0.6 && a * D > 1.2) this.slideHold += dt; }
        else if (st > 0.3) { this.slideAim = -0.3; this.slideHold = 0; if (a * D < -0.03) { this.slideDir = -D; this.slideAim = 0.55; } } // steer against it: the board comes back through and out the other side
        if ((this.slideHold > 0.95 && !wall) || a * D > 1.95) this.slideHow = 'revert';
      }
      goal = this.slash ? 0 : this.slideHow === 'revert' ? D * PI : this.slideDir * this.slideAim; w = this.slash || this.slideHow === 'revert' ? 9 : 16;
      if (!inp.brake || stop) { // let go: where the board points is where he goes, unless it was only a tap or he steers back
        this.slideOn = false; const b = Math.abs(a);
        this.slideHow = this.slash ? 'skid' : this.slideHow === 'revert' || b > 1.68 ? 'revert' : this.slideT > 0.13 && a * D > (wall ? 0.62 : 0.35) && inp.steer * D > -0.3 ? 'hook' : 'back'; this.hook = 0;
      }
    }
    if (!this.slideOn) { goal = this.slideHow === 'revert' ? this.slideDir * PI : 0; w = this.slideHow === 'hook' ? 10 : 11; }
    if (stop && !this.slideOn) { this.slide = 0; this.slideV = 0; this.slipAng = 0; this.slideAmt = 0; return false; }
    this.slideV += (w * w * (goal - a) - 1.9 * w * this.slideV) * dt; this.slideV = clamp(this.slideV, -11, 11);
    const d = this.slideV * dt; let turnB = d, turnV = 0; a += d;
    if (this.slideOn) turnV = inp.steer * 0.75 * Math.min(1, sp0 / 4) * dt;
    else {
      this.hook = damp(this.hook || 0, 1, 20, dt); turnV = rate * this.hook * dt;
      if (this.slideHow === 'hook') { const h = -d * this.hook; turnB += h; turnV += h; vel.multiplyScalar(1 - 0.05 * Math.abs(h)); }
    }
    vel.applyAxisAngle(u, turnV); this.q.premultiply(tq.setFromAxisAngle(u, turnB + (this.slideHow === 'hook' && !this.slideOn ? rate * this.hook * dt : turnV))); this.axes();
    if (this.slideHow !== 'hook' || this.slideOn) { // four wheels dragged sideways push back square to the board: brake at 90 degrees, bend the line at less
      const lat = vel.dot(x), mu = this.slideHow === 'skid' && !this.slash ? TUNE.landMu : TUNE.slideMu * (this.slideT < 0.25 || this.slideHow === 'back' ? TUNE.slideBite : 1);
      vel.addScaledVector(x, -clamp(lat, -mu * dt, mu * dt));
    }
    this.slide = a; this.slipAng = a - PI * Math.round(a / PI); this.slideAmt = clamp(Math.abs(Math.sin(a)) * vel.length() / 5, 0, 1);
    if (!this.slideOn && this.slideHow === 'hook' && a * this.slideDir < 0.02) this.slideV = 0;                                      // hooked up
    if (Math.abs(goal - a) < (this.slideOn ? 0.12 : this.slideHow === 'hook' && a * this.slideDir > 0.02 ? 0.025 : wall ? 0.32 : 0.1) && (this.slideHow === 'revert' || this.slash || !this.slideOn) && (this.slideOn || Math.abs(this.slideV) < (this.slideHow === 'hook' ? 0.5 : 2))) {
      if (this.slideHow === 'revert') { this.emit('revert'); this.lead *= -1; }
      if (wall) this.inT = 0.7;                                                            // slashed: let the wall take him down
      if (this.slideOn) this.slideLock = sg || this.slideDir;
      this.slideOn = false; this.slash = false; this.slide = goal === 0 ? a : a - goal; this.slideHow = 'back'; this.hook = 1;
      if (Math.abs(this.slide) < (wall ? 0.35 : 0.13)) { this.slide = 0; this.slideV = 0; this.slipAng = 0; this.slideAmt = 0; }
    }
    return true;
  }

  /** creeping into a wall at a very flat angle is below what obstacle() answers: run along it instead of seeping in */
  graze() {
    const { vel, pos, u } = this, s = vel.length(); if (s < 0.05) return;
    const k = this.w.cast(t3.copy(pos).addScaledVector(u, -0.035), t2.copy(vel).divideScalar(s), 0.42, false); if (!k || k.d < 1e-4) return;
    const nu = k.n.x * u.x + k.n.y * u.y + k.n.z * u.z, vn = k.n.x * vel.x + k.n.y * vel.y + k.n.z * vel.z;
    if (Math.abs(nu) < 0.15 && vn < 0 && vn >= -0.121 * s) vel.addScaledVector(t1.set(k.n.x, k.n.y, k.n.z), -vn);
  }

  stepManual(dt, inp) {
    if (!this.manual) {
      if (!inp.manual) this.manLock = false;
      if (inp.manual && !this.manLock && this.manCool <= 0 && this.speed > 1.1 && this.slide === 0) {
        this.manual = inp.manual; this.manA = Math.max(0.02, Math.abs(this.board.pitch)); this.manV = 2.0; this.manHold = 0; this.manD = this.pos.clone();
        this.emit('manual', { nose: inp.manual < 0 });
      }
      return;
    }
    this.manHold += dt;
    const e = this.manA - TUNE.manT0, up = this.manHold < 0.22;
    let a;
    if (inp.manual !== this.manual) a = -9;                       // let it down
    else if (up) a = (TUNE.manT0 - this.manA) * 60 - this.manV * 11;
    else {
      const diff = Math.min(1.5, 1 + this.manHold * 0.05);
      a = TUNE.manBal * diff * e - 0.5 * this.manV + inp.trim * -TUNE.manCtl + this.rnd() * 1.6 + Math.sin(this.time * 1.7) * 0.14;
    }
    this.manV += a * dt; this.manA += this.manV * dt;
    if (this.manA > 0.47) { // tail drags
      this.manA = 0.47; this.manV = Math.min(0, this.manV); this.emit('scrape'); this.vel.multiplyScalar(0.8); this.sketch = 0.7; this.endManual(false);
    } else if (this.manA < 0.015 && !up) this.endManual(true);
  }
  endManual(ok) { this.emit('manualEnd', { dist: this.pos.distanceTo(this.manD), time: this.manHold, ok }); this.manual = 0; this.manCool = 0.35; this.manLock = true; }

  thump(v) { if (this.time - (this.thumpAt ?? -1) > 0.2) { this.thumpAt = this.time; this.emit('bump', { v }); } }
  obstacle(dt, bowl) {
    const { pos, vel, u } = this, s = vel.length(); if (s < 0.05) return false;
    const d = t2.copy(vel).divideScalar(s).clone();
    for (const h of [-0.035, 0.12, 0.9]) {
      t3.copy(pos).addScaledVector(u, h);
      const len = (h > 0.5 ? 0.25 : 0.42) + s * dt, k = this.w.cast(t3, d, len, h > 0.1);
      if (!k || k.d < 1e-4) continue;
      if (k.surf === 'porcelain') continue;                            // the wheels follow basins by shape, never by feel
      const nu = k.n.x * u.x + k.n.y * u.y + k.n.z * u.z, nd = k.n.x * d.x + k.n.y * d.y + k.n.z * d.z;
      if (nu > 0.55 || nd > -0.12 || (h < 0.5 && nu < -0.15)) continue; // the last one: a rounded lip seen from the inside
      const vn = -nd * s;
      if (h < 0.5 && k.surf !== 'barrier' && this.canRollOver(k, d, h)) { if (this.bumpT <= 0 && vn > 0.6) { this.bumpT = 0.3; vel.multiplyScalar(0.92); this.emit('bump', { v: Math.min(vn, 2.5) }); } continue; }
      if (k.surf === 'rubber' || (k.surf === 'wood' && bowl)) { vel.addScaledVector(t1.set(k.n.x, k.n.y, k.n.z), vn * (bowl ? 1.7 : 1.2)); this.deflect(); this.thump(vn); return false; } // the duck gives, and the tray over the bath only turns him back
      if (vn > 6.5 && !SOFT.has(k.surf)) { this.bail(k.surf === 'barrier' || k.surf === 'stone' ? 'met the wall' : 'hung up'); return true; }
      vel.addScaledVector(t1.set(k.n.x, k.n.y, k.n.z), vn * 1.12); vel.addScaledVector(u, -vel.dot(u)); vel.multiplyScalar(1 - 0.35 * vn / s); this.deflect();  // a graze costs little, head on costs most
      if (vn > 0.6) this.thump(vn); return false;
    }
    return false;
  }

  /** after a bounce the board follows the way he is going now, whichever end leads */
  deflect() {
    const { vel, u, f } = this; vel.addScaledVector(u, -vel.dot(u)); if (vel.lengthSq() < 0.25) return;
    let a = Math.atan2(t3.crossVectors(f, vel).dot(u), f.dot(vel)); a -= PI * Math.round(a / PI); this.q.premultiply(tq.setFromAxisAngle(u, a)); this.axes();
  }
  /** a sliver, a tray, a box end lower than about a quarter of a metre: the board climbs it. The raised edges (0.32) still stop him */
  canRollOver(k, d, h) {
    if (this.w.cast(t1.copy(this.pos).addScaledVector(this.u, h + 0.5), d, k.d + 0.06)) return false; // still solid half a metre up: the look down from there would start inside it and find its floor
    const o = this.pos.clone().addScaledVector(this.u, h + 0.5).addScaledVector(d, k.d + 0.06), q = this.w.cast(o, this.u.clone().negate(), 0.9);
    return !!q && q.d > 1e-4 && q.n.x * this.u.x + q.n.y * this.u.y + q.n.z * this.u.z > 0.7 && h + 0.5 - q.d + DECK_H < (q.surf === 'wood' ? 0.33 : 0.28);
  }

  // ---------------------------------------------------------------- basins: riding the exact curve
  /** the basin whose wall is within `reach` under the wheels, if any */
  bowlAt(p, reach) {
    for (const b of this.level.basins || []) {
      const s = b.shape; if (!s || Math.abs(p.x - s.x) > s.hx + 0.3 || Math.abs(p.z - s.z) > s.hz + 0.3 || p.y > s.y + 0.4 || p.y < s.y - s.H - 0.3) continue;
      const a = s.at(p, this.near ??= { n: new V3(), s: 0, d: 0, ox: 0, oz: 0 }); if (a.d > -0.3 && a.s < reach) return s;
    }
    return null;
  }
  /** as fast as pumping can make him at the bottom: enough to fly most of the wall's height above the coping */
  bowlTop(s) { return Math.sqrt(2 * G * s.H * 1.85); }
  /** both trucks on the curve, the board a chord between them. Fills n, returns the deck centre */
  rideBowl(s, n) {
    const e = this.f.clone(), c = this.pos.clone().addScaledVector(this.u, -DECK_H), c0 = c.clone(), P = [new V3(), new V3()], N = [new V3(), new V3()], a = this.near;
    for (let i = 0; i < 4; i++) {
      for (const j of [0, 1]) { P[j].copy(c).addScaledVector(e, j ? -WHEELBASE : WHEELBASE); for (let k = 0; k < 2; k++) { s.at(P[j], a); P[j].addScaledVector(a.n, -a.s); } N[j].copy(a.n); }
      e.copy(P[0]).sub(P[1]).normalize(); c.copy(P[0]).add(P[1]).multiplyScalar(0.5);
      c.addScaledVector(e, t1.copy(c0).sub(c).dot(e)); // the curve bends his way, it never holds him back
    }
    n.copy(N[0]).add(N[1]); n.addScaledVector(e, -n.dot(e)).normalize(); c.addScaledVector(n, DECK_H);
    s.at(c, a); if (a.s < 0.05) c.addScaledVector(n, 0.05 - a.s); // the belly of the board clears the lip
    return c;
  }
  /** Coming up to the coping. Fast: he flies and comes back in. Slow with W held: he rolls out onto the deck. Slow without: he stalls and rolls back. */
  atLip(s, inp, dt) {
    const { pos, vel, u } = this, v = vel.length(); if (v < 0.05) return false;
    const lead = s.rimAt(pos.x + vel.x / v * WHEELBASE, pos.z + vel.z / v * WHEELBASE).d, r = s.rimAt(pos.x, pos.z), out = vel.x * r.nx + vel.z * r.nz;
    const al = vel.x * -r.nz + vel.z * r.nx, near = Math.min(lead, r.d - 0.25 * (this.slide ? 1 : Math.abs(al) / v)) < 0.1; // carving along the lip he needs more room to turn
    if (!near || out < 0.02 || u.y > 0.9) { if (!near || out < 0) this.rollOut = false; return false; }
    const across = al * al > 0.5 * v * v, up2 = v * v - (across ? al * al : 0), e = up2 + 2 * G * (pos.y - s.lip - DECK_H); // across: riding along the lip rather than at it. e: what is left at the coping
    if (this.rollOut) { if (e < 1.6) vel.multiplyScalar(Math.sqrt((v * v + Math.min(0.12, 1.6 - e)) / (v * v))); return false; }
    if (e <= 0 && !across && !this.slide) return false;
    if (u.y > 0.66) { this.rollOut = true; return false; }       // the middle of the board is over already
    const slash = this.slide !== 0 && e < Math.max(1, 40 * (s.lip + DECK_H - pos.y)), // sideways and able to stop before the lip
       small = slash || e < Math.max(1, 0.12 * al * al), towards = !slash && !inp.brake && inp.steer * (t1.crossVectors(u, vel).x * r.nx + t1.z * r.nz) > 0.7 * v * Math.sqrt(1 - (r.nx * u.x + r.nz * u.z) ** 2);
    if ((inp.push && !inp.crouch && !across && e < TUNE.lipOut ** 2) || (towards && (small || e < TUNE.lipOut ** 2))) { this.rollOut = true; return false; }
    if (small) { // not enough for an air, or he is slashing the lip: bend him back along the rim, or let him stall if he came straight at it
      const o = t1.set(r.nx, 0, r.nz).addScaledVector(u, -(r.nx * u.x + r.nz * u.z)).normalize(), w = vel.dot(o); t2.copy(vel); vel.addScaledVector(o, across || slash ? -Math.min(w, (slash ? 20 : 14 + 0.3 * al * al) * dt) : Math.sqrt(Math.max(0, w * w - Math.min(e + 0.05, 0.3))) - w);
      if (Math.abs(al) > 0.3 && !slash) { this.q.premultiply(tq.setFromAxisAngle(u, Math.atan2(t3.crossVectors(t2, vel).dot(u), t2.dot(vel)))); this.axes(); } return false;
    }
    this.leave(inp); return true;
  }

  /** The wheels fit closer to a wall than the man does: stop him while his head is still on this side of the tiles */
  elbowRoom(dt) {
    const { pos, vel, u, f } = this; this.walled = false; if (u.y < 0.8) return;
    for (const h of [1.0, 1.4]) {
      const d = t1.copy(f).multiplyScalar(this.way).setY(0).normalize().clone(), k = this.w.cast(t3.copy(pos).addScaledVector(u, h), d, 1.1); if (!k || k.d < 1e-4 || Math.abs(k.n.y) > 0.3) continue;
      const vn = -(k.n.x * vel.x + k.n.z * vel.z), deep = 0.84 - k.d; if (vn > 6) return; // that one is a crash
      this.walled = -(k.n.x * d.x + k.n.z * d.z) > 0.6; if (deep < 0) continue;
      const free = !this.w.cast(t3.copy(pos).addScaledVector(u, 0.3), t2.set(k.n.x, 0, k.n.z).normalize(), 1.2); // never squeeze him out through the other side of a gap
      const cut = Math.max(0, vn) * Math.min(1, dt * 18) + (free ? Math.min(deep * 30, 14) * dt : 0); vel.x += k.n.x * cut; vel.z += k.n.z * cut; return;
    }
  }

  /** Flying at the side of something. Barely too low: the board is lifted over the edge (never over a drop). Not too hard: a thump, and he drops. Only a real crash is left to stepAir */
  softWalls(dt) {
    const { pos, vel, u } = this, hs = Math.hypot(vel.x, vel.z); if (hs < 0.6) return;
    const d = new V3(vel.x / hs, 0, vel.z / hs), k = this.w.cast(pos, d, 0.35 + hs * 0.1), vn = k ? -(k.n.x * vel.x + k.n.z * vel.z) : 0;
    if (k && k.d > 1e-4 && k.surf === 'porcelain') { if (k.n.y > 0.1 && k.n.y < 0.7 && !this.tran) this.q.slerp(basis(new Quaternion(), this.f, t3.set(k.n.x, k.n.y, k.n.z).clone()), 1 - Math.exp(-22 * dt)); } // the far wall of a basin: feet to it
    else if (k && k.d > 1e-4 && k.n.y < 0.3 && vn > 0.3 * hs) {
      if (u.y > 0.6 && !this.w.cast(t3.copy(pos).addScaledVector(Y, 0.34), d, 0.55 + hs * 0.1) && this.w.cast(t3.copy(pos).addScaledVector(Y, 0.34).addScaledVector(d, 1.3), t1.set(0, -1, 0), 5)) { pos.y += 4.5 * dt; vel.y = Math.max(vel.y, 0); }
      else if ((vn <= 6.5 || k.surf === 'rubber') && k.d < 0.33 + hs * dt * 1.5) { vel.x += k.n.x * vn * 1.15; vel.z += k.n.z * vn * 1.15; if (vn > 1) this.thump(vn); }
    }
    const c = this.w.cast(t3.copy(pos).addScaledVector(u, 0.9), d, 0.3 + hs * dt * 1.5, true);
    if (c && c.d > 1e-4 && Math.abs(c.n.y) < 0.5 && c.surf !== 'porcelain') { const v = -(c.n.x * vel.x + c.n.z * vel.z); if (v > 0 && (v <= 6.5 || c.surf === 'rubber')) { vel.x += c.n.x * v * 1.15; vel.z += c.n.z * v * 1.15; if (v > 1) this.thump(v); } }
  }
  /** last third of a second of an air over a wall: the board comes round to the way he will be rolling, nose or tail first */
  straighten(dt, t, n) {
    if (t > 0.38 || this.board.free) return;
    const v = this.vel.clone(); v.y -= G * t; v.addScaledVector(n, -v.dot(n)); v.addScaledVector(this.u, -v.dot(this.u)); if (v.lengthSq() < 1) return; v.normalize();
    let a = Math.atan2(t2.crossVectors(this.f, v).dot(this.u), this.f.dot(v)); a -= PI * Math.round(a / PI);
    if (this.aim !== null) this.aim = this.bodyYaw + a; // the spin logic aims at the same thing
    const k = clamp(a * 12, -8, 8) * dt; this.q.premultiply(tq.setFromAxisAngle(this.u, k)); this.bodyYaw += k;
  }

  yawOf(v) { return Math.atan2(v.x, v.z); }

  // ---------------------------------------------------------------- leaving the floor
  pop(inp) {
    const { vel, u } = this, h = TUNE.popMin + (TUNE.popMax - TUNE.popMin) * this.charge;
    const pv = Math.sqrt(2 * G * (u.y > 0.9 ? TUNE.gRise : 1) * h), n = t1.copy(u).lerp(Y, u.y > 0.6 ? 0.55 : 0).normalize();
    if (this.manual) this.endManual(true);
    const steep = u.y < 0.6;
    this.liftNormal = u.clone();
    vel.addScaledVector(n, steep ? pv * 0.55 : pv);
    this.emit('pop', { h, grind: false });
    const pre = inp.steer * 2.86 + (this.slide ? clamp(this.slideV * 0.4, -2, 2) : 0); this.board.roll = wrap(this.board.roll); this.enterAir(); this.spin = pre; this.popped = true; this.popAt = this.time;
    this.board.vp = 0; this.popNose = 1;
    this.charge = 0; this.autoPop = 0;
    if (this.bufFlick) this.queue = { ...this.bufFlick, at: this.time + 0.05 }; else if (this.pend && this.time - this.pend.t < 0.12) this.queue = { ...this.pend, at: this.time + 0.05 }; else this.queue = null;
    this.bufPop = null; this.bufFlick = null;
  }
  enterAir() {
    this.tran = this.transition(); this.rollOut = false;
    this.state = 'air'; this.stateT = 0; this.airT = 0; this.bodyYaw = 0; this.aim = null; this.spin = 0; this.popped = false; this.pushT = -1; this.slide = 0; this.slideOn = false; this.queue = null;
    this.rolled = 0; this.shuved = 0; this.board.yaw = wrap(this.board.yaw); this.yaw0 = Math.round(this.board.yaw / PI) * PI; this.pred = null; this.predN = 0; this.takeoffY = this.pos.y;
    this.popG = !this.liftNormal || this.liftNormal.y > 0.9; this.bodyYaw0 = this.yawOf(this.f); this.approachPos = this.pos.clone(); this.chest0 = X.clone().applyQuaternion(this.q).negate(); this.manual = 0; this.fromGrind = false;
  }
  leave(inp) { // rolled off something
    const { vel, u } = this; if (this.manual) this.endManual(true);
    const steep = u.y < 0.62 && vel.y > 1; this.liftNormal = u.clone();
    this.enterAir(); this.cool = steep ? 0 : 0.12; this.fromLip = steep;
    if (this.tran) { // clear of the wall at once, the speed goes up instead of out
      const T = this.tran, vh = vel.dot(T.h), lo = Math.min(0.3, (0.7 - vel.y * u.y) / Math.sqrt(1 - u.y * u.y)); this.fromLip = true; if (T.s) { const a = T.s.at(this.pos, this.near); if (a.s < 0.11) this.pos.addScaledVector(a.n, 0.11 - a.s); }
      if (vh < lo) { vel.addScaledVector(T.h, lo - vh); vel.y = Math.sqrt(Math.max(0, vel.y * vel.y + vh * vh - lo * lo)); }
    }
    this.emit('leave');
  }
  /** Taking off from a steep wall: remember the wall, airAssist brings him back to it. */
  transition() {
    const { pos, vel, u } = this; if (this.grind || this.state !== 'ground' || u.y > 0.66 || vel.y < 0.4) return null;
    const s = this.bowlAt(pos, 0.3), h = new V3(u.x, 0, u.z).normalize();
    return { s, h, p: pos.clone(), lip: s ? s.lip + DECK_H : pos.y + 0.15, n: u.clone(), out: null };
  }
  /** The generous part of an air. Off a wall he drifts back over the same wall and comes down on it, along it.
   *  Popped with W held he goes the other way, onto the deck. Also the exact touchdown in a basin. */
  airAssist(dt, inp) {
    const { pos, vel, tran: T } = this; this.softWalls(dt);
    if (T) {
      let d; if (T.s) { const r = T.s.rimAt(pos.x, pos.z); d = r.d; T.h.set(-r.nx, 0, -r.nz); } else d = 0.12 + (pos.x - T.p.x) * T.h.x + (pos.z - T.p.z) * T.h.z;
      const apex = pos.y + (vel.y > 0 ? vel.y * vel.y / (2 * G) : 0), vh = vel.dot(T.h);
      if (T.out === null) { T.out = !!(T.s && this.popped && inp.push && apex > T.lip + 0.12);
        if (T.out) { const k = this.w.cast(t3.copy(pos).setY(T.lip + 0.35).addScaledVector(T.h, -0.5 - d), t1.copy(T.h).negate(), 6.5); T.far = clamp((k ? k.d : 6.5) - 1.6, 1.7, 3.9); } } // as far onto the deck as there is deck, so he lands rolling
      if (!this.popped && this.airT < 0.2 && this.charge > 0.25 && !inp.crouch) { // let go of the tail a moment late: it still counts
        const h = 0.12 + 0.2 * this.charge; vel.y = Math.sqrt(Math.max(0, vel.y) ** 2 + 2 * G * h); this.popped = true; this.popG = false; this.popAt = this.time; this.charge = 0; this.bufPop = null; T.out = null; this.emit('pop', { h, grind: false });
      }
      if (T.out && d < -1.1) this.tran = null;
      else if (apex > T.lip - 0.2 || T.on) {
        T.on = true; const yT = T.out ? T.lip : T.lip + 0.05, t = (vel.y + Math.sqrt(Math.max(0, vel.y * vel.y + 2 * G * (pos.y - yT)))) / G;
        if (t > 0.04) {
          const n = T.nT || T.n, aim = T.out ? (pos.y > T.lip - 0.03 ? -T.far : 0.12) : 0.22, vf = 0.85 * Math.abs(vel.y - G * t) * n.y / Math.hypot(n.x, n.z);
          const a = T.out ? 2 * (aim - d - vh * t) / (t * t) : (6 * (aim - d) - (4 * vh + 2 * vf) * t) / (t * t); // back in: arrive at the lip already moving along the wall
          vel.addScaledVector(T.h, clamp(a, -26, 26) * dt);
        }
        if (!T.s) { // a quarter pipe has ends: do not let him drift past them
          const w = t2.set(vel.x, 0, vel.z).addScaledVector(T.h, -vh), v = w.length(); t3.copy(pos).addScaledVector(w, t + 0.15).addScaledVector(T.h, 0.35 - d);
          if (v > 0.05 && !this.w.cast(t3, t1.set(0, -1, 0), pos.y - T.lip + 3)) vel.addScaledVector(w, -Math.min(v, 16 * dt) / v);
        }
        if (!T.out && T.s && vel.y < 0 && pos.y < yT && vel.dot(T.h) > 0) vel.addScaledVector(T.h, -9 * dt); // and hug it from there
        if (!T.out) {
          this.cool = Math.max(this.cool, 0.05); this.nearEdge = null;
          const n0 = T.n0 ||= T.n.clone(); if (T.s && !T.nT) { T.nT = new V3(); } if (T.s) { t3.copy(pos).addScaledVector(T.h, 0.33 - d); t3.y = T.lip - 0.65; T.nT.copy(T.s.at(t3, this.near).n); n0.copy(T.nT); }
          this.straighten(dt, t + 0.1, n0); this.pred = { t: Math.max(0.02, t + 0.1), n: n0, p: pos.clone().addScaledVector(T.h, 0.3 - d).setY(yT) }; this.predN = 9;
        }
      }
    }
    const s = this.airT > 0.03 && this.bowlAt(pos, DECK_H + 0.01); if (!s) return false;
    const n = this.near.n.clone(); if (this.near.d < 0.02 || vel.dot(n) > -0.02) return false;
    this.land({ d: 0.35 + DECK_H, n, surf: 'porcelain' }, inp); return true;
  }

  // ---------------------------------------------------------------- air
  /** a pop goes up quickly and comes down a little quicker; drops, gaps and basins keep honest gravity */
  airG(vy, y) { return this.popped && this.popG && y > this.takeoffY - 0.05 ? G * (vy > 0 ? TUNE.gRise : TUNE.gFall) : G; }
  /** a flick or a release just before the wheels touch is meant for the next pop */
  buffered() {
    const b = this.bufPop; if (!b) return false;
    if (this.time - b.t > TUNE.buffer + 0.1) { this.bufPop = null; this.bufFlick = null; return false; }
    if (this.stateT < 0.02) return false; this.charge = Math.max(this.charge, b.charge); return true;
  }
  /** called first thing on touchdown: feet stamp a board that is nearly round, and drop a stale buffer */
  touchdown(inp) {
    const b = this.board; if (this.bufPop && this.time - this.bufPop.t > TUNE.buffer) { this.bufPop = null; this.bufFlick = null; }
    if (!b.free || (b.dirR && inp.flipX * b.dirR > 0)) return; // still asking for more flip: the feet are not coming back
    if (Math.abs(wrap(b.roll)) < TUNE.lateRoll && Math.abs(b.yaw - Math.round(b.yaw / PI) * PI) < TUNE.lateYaw) { this.catchBoard(true); this.sketch = Math.max(this.sketch, 0.6); this.vel.multiplyScalar(0.92); }
  }
  flick(x, y, power, scoop) {
    const b = this.board;
    if (!b.free) { b.free = true; b.vr = 0; b.vy = 0; this.rollBase = Math.round(b.roll / TAU) * TAU; this.yawBase = Math.round(b.yaw / PI) * PI; }
    b.dirR = Math.sign(x); b.dirY = Math.sign(y); b.pow = power; b.big = scoop || 0; b.t = 0;
    if (x) b.vr = b.dirR * (TAU / TUNE.flipTime) * power;
    if (y) b.vy = b.dirY * (PI / TUNE.shuvTime) * power * (1 + b.big);
    this.emit('flick', { x, y });
  }

  stepAir(dt, inp, release) {
    const { pos, vel, board: b } = this;
    this.airT += dt; if (this.airT <= dt * 1.5 && !this.fromGrind) this.carry = 0;
    if (this.carry) { if (inp.steer * this.carry > 0.15) inp = { ...inp, steer: 0 }; else this.carry = 0; }     // the steer that took him off the rail is not a spin
    if (this.airT <= dt * 1.5) { this.trim0 = inp.trim; this.noseTail = 0; } if (Math.abs(inp.trim) > 0.4 && Math.sign(inp.trim) !== Math.sign(this.trim0)) this.noseTail = Math.sign(inp.trim); if (Math.abs(inp.trim) < 0.2) this.trim0 = 0;
    if (release) { // off the edge a moment ago still counts, a moment before landing counts next
      if (!this.popped && !this.fromLip && this.airT < 0.1 && this.vel.y < 1) { const g = this.fromGrind; this.pop(inp); this.fromGrind = g; return; }
      this.bufPop = { t: this.time, charge: this.charge };
    }
    if (!b.free && !this.queue && (inp.flipX || inp.flipY) && !(this.heldX || this.heldY) && this.airT > 0.15 && this.pred && this.pred.n.y > 0.8 && this.pred.t - this.predAge(dt) < TUNE.buffer) {
      this.bufFlick = { x: inp.flipX, y: inp.flipY, p: inp.power || 1, s: inp.scoop }; this.bufPop = { t: this.time, charge: Math.max(this.charge, 0.6) }; this.heldX = inp.flipX; this.heldY = inp.flipY;
    }
    if (this.airAssist(dt, inp)) return;
    // feet: start / keep the flick
    if (this.queue && this.time >= this.queue.at) { this.flick(this.queue.x, this.queue.y, this.queue.p, this.queue.s); this.queue = null; this.heldX = inp.flipX; this.heldY = inp.flipY; }
    else if (!this.queue && (inp.flipX || inp.flipY) && (inp.flipX !== this.heldX || inp.flipY !== this.heldY) && this.airT > 0.02) {
      const nx = inp.flipX && inp.flipX !== this.heldX, ny = inp.flipY && inp.flipY !== this.heldY;
      if (!b.free) this.flick(inp.flipX, inp.flipY, inp.power, inp.scoop);
      else { if (nx && !b.dirR) { b.dirR = Math.sign(inp.flipX); b.vr = b.dirR * TAU / TUNE.flipTime; } if (ny && !b.dirY) { b.dirY = Math.sign(inp.flipY); b.vy = b.dirY * PI / TUNE.shuvTime; } }
    }
    this.heldX = inp.flipX; this.heldY = inp.flipY;

    // body spin about the rider's own axis
    const near = this.nearEdge;
    let want = inp.steer * TUNE.spinMax;
    if (Math.abs(inp.steer) < 0.15) {
      // nobody spins for fun: shoulders settle so that the board lines up with travel (or with the rail)
      const err = this.alignError(near); const m = this.fromGrind ? 8.5 : 4.2; want = clamp(err * 9, -m, m); if (this.airT < 0.1 && !this.fromGrind) want = 0;
      this.aim = null;
    } else if (this.pred && this.pred.t < 0.45 && !near) { // spot the landing: commit to the last half turn that still fits, instead of coming down sideways
      const sg = Math.sign(inp.steer), T = Math.max(0.03, this.pred.t);
      if (this.aim === null || this.aimS !== sg) { let d = this.alignError(null) * sg; if (d < -0.15) d += PI; const max = TUNE.spinReach * T; while (d + PI <= max) d += PI; if (d > max) d -= PI; this.aim = this.bodyYaw + d * sg; this.aimS = sg; }
      want = clamp((this.aim - this.bodyYaw) / T, -9, 9);
    }
    else if (near) want = this.squareUp(near, Math.sign(inp.steer), want);
    this.spin = damp(this.spin, want, Math.abs(inp.steer) < 0.15 ? 9 : near ? 18 : this.aim !== null ? 16 : 6.5, dt);
    const dy = this.spin * dt; this.q.premultiply(tq.setFromAxisAngle(this.u, dy)); this.bodyYaw += dy;

    // lean towards the surface we are going to land on
    if (--this.predN <= 0) { this.pred = this.predict(); this.predN = 8; }
    const tgt = t3.copy(Y), T = this.pred ? Math.max(0.09, this.pred.t) : 0.5;
    if (this.pred && this.pred.n.y > 0.2) tgt.copy(this.pred.n);
    const ang = this.u.angleTo(tgt);
    if (ang > 1e-3) {
      const ax = t1.crossVectors(this.u, tgt); if (ax.lengthSq() > 1e-10) { ax.normalize(); this.q.premultiply(tq.setFromAxisAngle(ax, Math.min(ang, clamp((ang / T) * 1.5, 0, 6.5) * dt))); }
    }

    // the board
    if (b.free) {
      b.t += dt;
      const holdR = b.dirR && inp.flipX && Math.sign(inp.flipX) === b.dirR, holdY = b.dirY && inp.flipY && Math.sign(inp.flipY) === b.dirY;
      if (holdY && b.t > 0.19 && !b.big && b.t < 0.26) { b.big = 1; }             // digging in = scoop harder = 360
      const vyT = b.dirY ? b.dirY * (PI / TUNE.shuvTime) * b.pow * (1 + b.big * (1 + (b.t < 0.42 ? 0.3 : 0))) : 0;
      b.vy = damp(b.vy, vyT, 18, dt); if (!b.dirY) b.vy = damp(b.vy, 0, 3, dt);
      // a late flick is kicked harder, up to a point, so that it comes round just in time; holding on means "another one, if it fits"
      const left = Math.min(this.pred ? this.pred.t - this.predAge(dt) : 1, near ? this.nearT : 1), need = Math.max(b.dirR ? (this.toNext(b.roll - this.rollBase, b.dirR, TAU) - TUNE.catchRoll * 0.6) / Math.max(1, Math.abs(b.vr)) : 0, b.dirY && !b.big ? (this.toNext(b.yaw - this.yawBase, b.dirY, PI) - TUNE.catchYaw * 0.6) / Math.max(1, Math.abs(b.vy)) : 0);
      const hurry = left < 0.45 ? clamp(need / Math.max(0.03, left - 0.03), 1, TUNE.hurry) : 1, noTime = left < 0.62 * TUNE.flipTime;
      b.roll += b.vr * hurry * dt; b.yaw += b.vy * hurry * dt; b.vr *= 1 - 0.12 * dt;
      b.pitch = damp(b.pitch, 0.06 * Math.sin(b.t * 9), 9, dt);
      // catch: grip coming round, feet stop asking for more
      const dr = b.dirR ? this.toNext(b.roll - this.rollBase, b.dirR, TAU) : Math.abs(wrap(b.roll)), yy = b.dirY ? this.toNext(b.yaw - this.yawBase, b.dirY, PI) : 0;
      const doneR = !b.dirR || (Math.abs(b.roll - this.rollBase) > PI && (dr < TUNE.catchRoll || dr > TAU - 0.35) && (!holdR || noTime));
      const minYaw = b.dirY ? (b.big ? 1.5 * PI : 0.5 * PI) : 0;
      const doneY = !b.dirY || (Math.abs(b.yaw - this.yawBase) > minYaw && (yy < TUNE.catchYaw || yy > PI - 0.4) && (!(holdY && !b.big) || noTime));
      if (doneR && doneY) { const late = holdR; this.catchBoard(late); if (late) this.sketch = Math.max(this.sketch, 0.4); }
    } else {
      // nose comes up off the tail, then the front foot levels it out
      const p = this.popped ? clamp(this.airT / 0.09, 0, 1) * clamp(1 - (this.airT - 0.09) / 0.24, 0, 1) * 0.72 : 0;
      b.pitch = damp(b.pitch, p, this.popped && this.airT < 0.1 ? 40 : 16, dt);
      const Rt = Math.round(b.roll / TAU) * TAU, Yt = this.catchYaw ?? Math.round(b.yaw / PI) * PI;
      b.roll = damp(b.roll, Rt, 17, dt); b.yaw = damp(b.yaw, Yt, 17, dt);
      if (Math.abs(b.yaw - Yt) < 0.05) this.catchYaw = null;
    }

    vel.y -= this.airG(vel.y, pos.y) * dt;
    if (this.cool <= 0 && this.tryGrind(dt, inp, false)) return;
    const s = vel.length();

    // clipping the side of something
    if (s > 0.5) {
      const d = t2.set(vel.x, 0, vel.z), hs = d.length();
      if (hs > 0.6) {
        d.divideScalar(hs);
        const k = this.w.cast(t3.copy(pos), d, 0.3 + hs * dt, false);
        if (k && k.d > 1e-4 && k.n.y < 0.3 && k.n.x * d.x + k.n.z * d.z < -0.3 && this.u.y > 0.6) {
          const over = this.w.cast(t3.copy(pos).addScaledVector(Y, 0.13), d, 0.45 + hs * dt, false);
          const vn = -(k.n.x * vel.x + k.n.z * vel.z);
          if (!over) { pos.y += 0.02; vel.y = Math.max(vel.y, 0.2); }       // wheels just clear the lip
          else if (vn > 2.6) return this.bail('came up short');
          else { vel.x += k.n.x * vn * 1.2; vel.z += k.n.z * vn * 1.2; }
        }
        const c = this.w.cast(t3.copy(pos).addScaledVector(this.u, 0.9), d, 0.28 + hs * dt, true);
        if (c && c.d > 1e-4 && Math.abs(c.n.y) < 0.5) { const vn = -(c.n.x * vel.x + c.n.z * vel.z); if (vn > 3) return this.bail('met the wall'); if (vn > 0) { vel.x += c.n.x * vn * 1.2; vel.z += c.n.z * vn * 1.2; } }
      }
    }

    // touchdown
    const step = vel.length() * dt;
    let h = this.w.cast(t3.copy(pos).addScaledVector(this.u, 0.35), t1.copy(this.u).negate(), 0.35 + DECK_H + 0.02 + step), con = null;
    if (h && h.d > 1e-4 && h.d - 0.35 <= DECK_H + 0.004 && h.n.x * vel.x + h.n.y * vel.y + h.n.z * vel.z < 0.05) con = h;
    if (!con && step > 0) { h = this.w.cast(pos, t1.copy(vel).normalize(), step + 0.06); if (h && h.d > 1e-4 && h.n.x * vel.x + h.n.y * vel.y + h.n.z * vel.z < -0.1) con = h; }
    if (con) return this.land(con, inp);
    pos.addScaledVector(vel, dt);
  }

  predAge(dt) { return (8 - this.predN) * dt; }
  /** steering over a rail asks for a slide: swing to square on that side and stop there */
  squareUp(edge, sg, want) {
    let d = this.alignRail(edge); d = d * sg + PI / 2; d -= PI * Math.floor((d + 0.3) / PI); // yaw left to go, in the steering direction
    return sg * clamp(d * 12, -Math.abs(want), 8);
  }
  alignRail(edge) { const c = edge.u.dot(this.f), s = t2.crossVectors(this.f, edge.u).dot(this.u), a = Math.atan2(s, c); return a - PI * Math.round(a / PI); }

  toNext(a, dir, period) { const m = ((a * dir) % period + period) % period; return period - m; }

  catchBoard(sloppy = false) {
    const b = this.board, rolls = Math.round((b.roll - this.rollBase) / TAU), yaws = Math.round((b.yaw - this.yawBase) / PI);
    b.free = false; this.catchYaw = this.yawBase + yaws * PI; b.dirR = 0; b.dirY = 0; b.big = 0;
    if (rolls || yaws) this.emit('catch', { rolls: -rolls, yaws, sloppy, late: this.airT });
  }

  alignError(edge) {
    // smallest yaw that puts the board along the velocity (or square to / along a rail we are over)
    const d = t1.copy(this.vel); let ref;
    if (edge) ref = t1.copy(edge.u);
    else {
      if (this.liftNormal && this.u.y < 0.75) { // on a wall: line up with the fall line we came from
        ref = d.addScaledVector(this.u, -d.dot(this.u));
      } else ref = d.setY(0);
      if (ref.lengthSq() < 0.6) return 0;
    }
    ref.addScaledVector(this.u, -ref.dot(this.u)); if (ref.lengthSq() < 1e-4) return 0; ref.normalize();
    const c = ref.dot(this.f), s = t2.crossVectors(this.f, ref).dot(this.u); let a = Math.atan2(s, c); // rotate f by a to reach ref
    a = a - PI * Math.round(a / PI);
    if (edge && Math.abs(a) > 0.65) a = a - Math.sign(a) * PI / 2;          // close to square: go for the slide
    else if (edge && Math.abs(a) < 0.55 && Math.abs(a) > 0.2) a = 0;        // a deliberate angle stays an angle
    return a;
  }

  predict() {
    const p = this.pos.clone(), v = this.vel.clone(), h = 0.045; let t = 0;
    for (let i = 0; i < 46; i++) {
      const s = v.length(); t1.copy(v).divideScalar(s || 1);
      const k = this.w.cast(p, t1, s * h + 0.09);
      if (k && k.d > 1e-4 && k.n.x * v.x + k.n.y * v.y + k.n.z * v.z < 0) return { t: t + k.d / (s || 1), n: new V3(k.n.x, k.n.y, k.n.z), p: p.clone().addScaledVector(t1, k.d) };
      p.addScaledVector(v, h); v.y -= this.airG(v.y, p.y) * h; t += h;
    }
    return null;
  }

  land(con, inp) {
    const { pos, vel, board: b } = this, n = new V3(con.n.x, con.n.y, con.n.z);
    const impact = -vel.dot(n), sp = vel.length();
    let sketchy = 0;
    if (n.y < -0.1 || con.surf === 'rubber') { vel.addScaledVector(n, impact * 1.2 + 0.3); this.thump(impact); return; } // the underside of the tray, the duck
    if (n.y < 0.25 && !this.tran) { // flew into the side of something: a thump and he drops, unless it was a real crash
      if (impact > 6.5 && !SOFT.has(con.surf)) return this.bail('met the wall'); vel.addScaledVector(n, impact + 0.4); this.thump(impact); return;
    }
    if (n.dot(this.u) < 0.42) { if (n.dot(this.u) < -0.1 && sp > 2.2) return this.bail('landed on a shoulder'); sketchy = 0.5; }
    this.touchdown(inp);
    if (b.free) {
      const er = Math.abs(wrap(b.roll)), ey = Math.abs(b.yaw - Math.round(b.yaw / PI) * PI);
      if (er > 0.85 || ey > 0.95) return this.bail(er > 1.1 && er < 2.1 ? 'primo' : er > 2.1 ? 'grip down' : 'missed the catch');
      sketchy = 0.8; this.catchBoard(true);
    } else if (Math.abs(b.roll - Math.round(b.roll / TAU) * TAU) > 0.5) sketchy = 0.5;
    if (impact > 10.5) return this.bail('gravity collects');
    if (con.surf === 'stairs' && sp > 3) return this.bail('ate the stairs');

    const fl = this.f.clone().addScaledVector(n, -this.f.dot(n)).normalize();
    vel.addScaledVector(n, -vel.dot(n));
    { // a slope turns the fall into speed: the better it matches the way he falls, the less is lost
      const s = vel.length(), slope = clamp((0.99 - n.y) / 0.2, 0, 1), match = clamp(s / Math.max(sp, 0.01) * 1.5 - 0.25, 0, 1);
      if (s > 0.2) vel.multiplyScalar((s + (sp - s) * 0.92 * slope * match) / s);
    }
    const s = vel.length(), c = s > 0.3 ? vel.dot(fl) / s : 1, off = Math.acos(clamp(Math.abs(c), 0, 1));
    pos.addScaledVector(this.u, DECK_H - (con.d > 0.3 ? con.d - 0.35 : DECK_H));
    this.state = 'ground'; this.stateT = 0; basis(this.q, fl, n); this.axes(); this.surf = con.surf;
    b.roll = wrap(b.roll); b.yaw = wrap(b.yaw); b.free = false; this.catchYaw = null; this.nearEdge = null; this.fromLip = false; this.tran = null;
    this.compress = clamp(impact * 0.12, 0, 1);
    if (off > 0.55 && s > 1.4) { // arrive crooked: the wheels skid until they bite
      const side = Math.sign(t1.crossVectors(vel, fl).dot(n)) * (c < 0 ? -1 : 1); this.slide = off * side; sketchy = Math.max(sketchy, 0.6);
    } else if (s > 0.3) { vel.copy(fl).multiplyScalar(Math.sign(c) * s * Math.max(0.6, Math.cos(off * 0.8))); }
    if (impact > 7.8) sketchy = Math.max(sketchy, 0.6);
    if (sketchy) vel.multiplyScalar(1 - 0.22 * sketchy);
    this.sketch = Math.max(this.sketch, sketchy);
    this.emit('land', { impact, sketchy, spin: Math.round(this.bodyYaw / PI), air: this.airT, fakie: this.fakie, drop: this.takeoffY - pos.y });
    this.manCool = 0; this.cool = 0.05;
  }

  // ---------------------------------------------------------------- rails, ledges, coping
  tryGrind(dt, inp, rolling) {
    const { pos, vel, board: b } = this; this.nearEdge = null;
    for (const s of this.segs) {
      if (rolling && s.e.kind !== 'coping') continue;
      const rel = t1.copy(pos).sub(s.a), t = rel.dot(s.u); if (t < -0.12 || t > s.len + 0.12) continue;
      const lat = rel.dot(s.S), vert = rel.dot(s.N); if (Math.abs(lat) > 0.7 || vert > 1.5 || vert < -0.16) continue;
      const vu = vel.dot(s.u), vl = vel.dot(s.S), vn = vel.dot(s.N), av = Math.abs(vu);
      if (av < 0.8 || Math.abs(vl) > av * 1.3) continue;
      const dir = Math.sign(vu), fu = this.f.dot(s.u) * dir, fs = this.f.dot(s.S);
      let psi = Math.atan2(fs, fu); psi -= PI * Math.round(psi / PI);
      const par = Math.abs(psi) < 0.65, zc = par ? 0 : -lat * Math.sign(fs) / Math.max(0.5, Math.abs(fs));
      const off = par ? 0.062 : 0.014, lockH = s.side || s.e.kind === 'coping' ? DECK_H + 0.03 : off + 0.02;
      if (rolling) { if (Math.abs(lat) > 0.1 || av < Math.abs(vl) * 1.1 || vert > 0.16) continue; }
      else {
        if (vert > off && vert < 1.3 && vn < 1.6) {
          const h = vert - off, g = this.airG(-1, pos.y), tt = (vn + Math.sqrt(Math.max(0, vn * vn + 2 * g * h))) / g;
          if (tt < 0.5) {
            this.nearEdge = s; this.nearT = tt;
            const aim = par ? 0 : this.noseTail ? -0.27 * this.noseTail * Math.sign(fs) : clamp(lat, -0.27, 0.27) * (Math.abs(lat) > 0.17 ? 1 : 0); // a fresh nudge fore or aft picks the nose or the tail
            vel.addScaledVector(s.S, clamp((2 * (aim - lat - vl * tt)) / Math.max(0.004, tt * tt), -13, 13) * dt);
          }
        }
        if (vert > lockH || vn > 0.7) continue;
        if (par ? Math.abs(lat) > 0.2 : Math.abs(zc) > 0.42) continue;
        if (par && s.side && inp.manual && lat * (s.S.x * s.side[0] + s.S.z * s.side[2]) < -0.05) continue;
        if (b.free && (Math.abs(wrap(b.roll)) > TUNE.lateRoll)) { this.bail('primo on the rail'); return true; }
        if (b.free) this.catchBoard(true);
      }
      // locked
      const from = Math.sign(t2.copy(this.approachPos || pos).sub(s.a).dot(s.S)) || 1;
      const drop = -vn;
      if (drop > 6.5) { this.bail('cracked the rail'); return true; }
      this.grind = { s, t: clamp(t, 0, s.len), along: t - clamp(t, 0, s.len), held: Math.abs(inp.steer) > 0.2 ? Math.sign(inp.steer) : 0, out: 0, dist: 0, dir, v: Math.sqrt(av * av + 0.5 * vl * vl), par, psi, lat: par ? lat : clamp(lat, -0.34, 0.34), zcR: par ? 0 : (-lat) * fs / Math.max(0.5, Math.abs(fs)) , from, fs: Math.sign(fs), off: vert, offT: off, T: 0, flip: this.f.dot(s.u) * dir < 0, w: 0, wS: 0 };
      // how crooked he came in is what he has to ride out
      this.bal = clamp(lat * (par ? 0.9 : 0.2) + vl * 0.05, -0.34, 0.34) * dir; this.balV = clamp(vl * 0.2, -0.7, 0.7) * dir;
      const spin = Math.sign(this.bodyYaw) * Math.floor((Math.abs(this.bodyYaw) + 0.7) / PI);
      this.state = 'grind'; this.stateT = 0; this.compress = clamp(drop * 0.12, 0.1, 0.9); this.manual = 0; this.pushT = -1; this.slide = 0;
      b.yaw = wrap(b.yaw); b.roll = wrap(b.roll); b.free = false; this.catchYaw = null; this.bufPop = null; this.bufFlick = null; this.drop = null; this.inT = 0; this.nearEdge = null; // whole turns are done: nothing left to unwind
      this.emit('grind', { spin, edge: s.e.name, kind: s.e.kind, ...this.grindInfo() });
      return true;
    }
    return false;
  }

  grindInfo() {
    const g = this.grind, S = g.s.S;
    // frontside = the rail was on the chest side when the board left the ground
    const c = this.chest0 || t1.copy(X).applyQuaternion(this.q).negate(), side = -g.from * (c.x * S.x + c.z * S.z) >= 0 ? 'FS' : 'BS';
    let name;
    const noseFar = g.fs * -g.from > 0;
    if (!g.par) name = g.zcR > 0.2 ? 'Noseslide' : g.zcR < -0.2 ? 'Tailslide' : noseFar ? 'Boardslide' : 'Lipslide';
    else if (Math.abs(g.psi) < 0.2) name = g.w > 0 ? 'Nosegrind' : g.w < 0 ? '5-0' : '50-50';
    else name = g.w > 0 ? (noseFar ? 'Crooked Grind' : 'Overcrook') : (noseFar ? 'Feeble' : 'Smith Grind');
    return { name, side };
  }

  stepGrind(dt, inp, release) {
    const { pos, vel, board: b } = this, g = this.grind; let s = g.s;
    g.T += dt;
    const D = t1.copy(s.u).multiplyScalar(g.dir);
    if (release) { // pop out
      const h = TUNE.popMin * 0.9 + (TUNE.popMax * 0.85 - TUNE.popMin * 0.9) * this.charge;
      vel.copy(D).multiplyScalar(g.v); const L = t2.crossVectors(Y, D).normalize(); // travel-left
      const side = Math.abs(inp.steer) > 0.2 ? inp.steer * (g.fix && g.out < 0.25 ? 0.6 : 2.3) : (s.side ? 0.25 * (L.x * s.side[0] + L.z * s.side[2]) : 0);
      vel.addScaledVector(L, side); vel.y += Math.sqrt(2 * G * TUNE.gRise * h);
      this.liftNormal = null; this.emit('grindEnd', { time: g.T, pop: true, v: g.v }); this.emit('pop', { h, grind: true });
      const steer = inp.steer; this.enterAir(); this.spin = steer * 1.56; this.popped = true; this.fromGrind = true; this.carry = 0; this.cool = 0.28; this.balAmt = 0; this.charge = 0; this.autoPop = 0; this.grind = null;
      if (this.pend && this.time - this.pend.t < 0.12) this.queue = { ...this.pend, at: this.time + 0.04 };
      return;
    }
    // weight over a truck
    const w = Math.abs(inp.trim) > 0.4 ? Math.sign(inp.trim) : 0; g.w = w; g.wS = damp(g.wS, w || (g.par && Math.abs(g.psi) >= 0.2 ? -0.7 : 0), 9, dt);
    if (g.T > 0.12) { const i = this.grindInfo(); if (i.name !== g.name && (g.nameT = (g.nameT || 0) + dt) > 0.16) { if (g.name) this.emit('grindSwitch', { ...i }); g.name = i.name; g.nameT = 0; } }
    if (g.par) { if (Math.abs(g.psi) < 0.2) g.psi = damp(g.psi, 0, 10, dt); } else g.psi = damp(g.psi, Math.sign(g.psi) * PI / 2, 8, dt);
    // friction, gravity
    const mu = g.par ? (s.e.kind === 'ledge' ? TUNE.ledgeMu : TUNE.grindMu) : (s.e.kind === 'ledge' ? TUNE.ledgeMu * 1.25 : TUNE.slideMuRail);
    g.v += (-G * D.y - mu * G * Math.max(0.3, s.N.y)) * dt;
    if (g.v < 0.4) return this.offRail(0, false);
    const hop = this.lookAhead();
    if (hop === -1) return this.offRail(0, false);
    if (hop) { this.updateVel(D.copy(s.u).multiplyScalar(g.dir), g.v); vel.y += hop; this.liftNormal = null; this.emit('grindEnd', { time: g.T, pop: false, v: g.v, full: true, hop: true }); this.enterAir(); this.fromGrind = true; this.carry = Math.sign(inp.steer); this.cool = 0.4; this.balAmt = 0; this.grind = null; return; }
    g.t += g.v * g.dir * dt; g.dist += g.v * dt; g.along = damp(g.along, 0, 18, dt);
    while (g.t > s.len || g.t < 0) {
      const nx = s.chain[s.i + g.dir] || (s.e.closed ? s.chain[g.dir > 0 ? 0 : s.chain.length - 1] : null);
      if (!nx) { // ran off the end
        vel.copy(s.u).multiplyScalar(g.dir * g.v); vel.y += 0.35; pos.copy(g.dir > 0 ? s.b : s.a).addScaledVector(s.N, g.off).addScaledVector(s.S, g.lat).addScaledVector(s.u, g.dir * Math.max(0.01, g.dir > 0 ? g.t - s.len : -g.t));
        this.liftNormal = null; this.emit('grindEnd', { time: g.T, pop: false, v: g.v, full: true }); this.enterAir(); this.fromGrind = true; this.carry = 0; this.cool = 0.3; this.balAmt = 0; this.grind = null; return;
      }
      g.t = g.dir > 0 ? g.t - s.len : g.t + nx.len; g.s = s = nx;
    }
    // balance: settles by itself for the length of a rail, then slowly starts to ask for help. Falling off is a step, not a slam
    if (g.held && (inp.steer * g.held < 0.2 || g.T > 0.45)) g.held = 0;                  // the steer he landed with was for the spin
    g.mem = Math.abs(this.bal) > Math.abs(g.mem || 0) ? this.bal : damp(g.mem || 0, this.bal, 3, dt);   // the lean he has just seen, not only the one right now
    const st = g.held || Math.abs(inp.steer) < 0.2 ? 0 : inp.steer, sg = Math.sign(st);
    if (sg !== g.sg) { g.sg = sg; g.out = 0; if (sg) { g.fix = sg * g.mem < -0.09 || (g.last === -sg && g.T - g.lastT < 0.35); } } // against a lean, or left-right-left: that is balancing, not leaving
    if (sg) { g.last = sg; g.lastT = g.T; }
    if (sg && (!g.fix || sg * this.bal > 0.1)) g.out += dt * Math.min(1, Math.abs(st) * 1.6) * (inp.crouch ? 0.25 : 1);         // loaded: he is about to pop to that side
    if (sg && g.out > TUNE.offHold) return this.offRail(sg, true);
    const far = clamp((g.dist - TUNE.balFree) / 5, 0, 1), k = -TUNE.balCentre + (TUNE.balCentre + TUNE.balTip) * far;
    this.balV += (k * this.bal + st * TUNE.balCtl + this.rnd() * 1.2 * far + Math.sin(this.time * 1.3) * 0.5 * far - this.balV * (3.2 - 2.2 * far)) * dt;
    this.bal += this.balV * dt; this.balAmt = Math.min(1, Math.abs(this.bal) / TUNE.balMax);
    if (Math.abs(this.bal) > TUNE.balMax) return this.offRail(Math.sign(this.bal), false);

    g.off = damp(g.off, g.offT + (g.par ? 0.012 * Math.abs(g.wS) : 0), 30, dt); if (g.par) g.lat = damp(g.lat, 0, 18, dt);
    pos.copy(s.a).addScaledVector(s.u, g.t + g.along).addScaledVector(s.N, g.off).addScaledVector(s.S, g.lat);
    const Ut = this.tangent(s, g.t), St = s.S.clone(); if (s.e.sides) St.crossVectors(Ut, Y).normalize();   // round a rim the line is a curve, not a string of corners
    vel.copy(Ut).multiplyScalar(g.dir * g.v);
    // rider frame on the rail
    const tilt = this.bal * 0.55, dirv = Ut.clone().multiplyScalar(g.dir * (g.flip ? -1 : 1)), sideS = St.clone().multiplyScalar(g.flip ? -1 : 1);
    const psi = g.psi, F = dirv.multiplyScalar(Math.cos(psi)).addScaledVector(sideS, Math.sin(psi) * (g.flip ? -1 : 1) * 1);
    if (g.flip) { F.copy(Ut).multiplyScalar(-g.dir * Math.cos(psi)).addScaledVector(St, -Math.sin(psi)); }
    const L = t2.crossVectors(Y, t3.copy(s.u).multiplyScalar(g.dir)).normalize();
    const up = s.N.clone().lerp(Y, 0.35).normalize().addScaledVector(L, Math.tan(tilt)).normalize();
    F.addScaledVector(up, -F.dot(up)).normalize();
    this.q.slerp(basis(new Quaternion(), F, up), 1 - Math.exp(-24 * dt));
    // deck angle: sits on the pipe, tipped by weight
    b.pitch = damp(b.pitch, g.par ? -0.24 * g.wS : g.zcR ? 0.16 * Math.sign(g.zcR) * (Math.abs(g.zcR) > 0.2 ? 1 : 0) : 0, 14, dt);
    b.roll = damp(b.roll, tilt * -0.5, 14, dt); b.yaw = damp(b.yaw, Math.round(b.yaw / PI) * PI, 20, dt);
  }
  updateVel(D, v) { this.vel.copy(D).multiplyScalar(v); }

  /** Leave a rail to one side (+1 = his left, 0 = whichever is natural): onto the wall, onto the deck, or down beside it. */
  offRail(side, asked) {
    const g = this.grind, s = g.s, L = new V3().crossVectors(Y, t1.copy(s.u).multiplyScalar(g.dir)).normalize(), S = this.sideAt(s, g.t);
    if (!side) side = S ? (Math.sign(L.dot(S)) || 1) * (s.e.kind !== 'coping' && this.topAt(s, g.t, S, -0.42) ? -1 : 1) : 1;   // out of speed on a box: he stands on the box
    if (!asked && S && L.dot(S) * side < 0 && !this.topAt(s, g.t, S, -0.9)) side = -side;   // a slip never throws him off the far side of the world
    if (asked && this.blocked(s, g.t, L.clone().multiplyScalar(side * 0.42), g.dir, g.v)) { g.out = 0; return; }              // a tap or a bottle is standing there: not now
    if (this.rollIn(side)) return;
    this.stepOff(side);
  }
  stepOff(side) { // nothing to roll onto: drop beside it with the speed he has
    const g = this.grind, s = g.s, D = t1.copy(s.u).multiplyScalar(g.dir), L = t2.crossVectors(Y, D).normalize();
    this.vel.copy(D).multiplyScalar(g.v).addScaledVector(L, side * 1.4); this.vel.y += 0.35;
    this.emit('grindEnd', { time: g.T, pop: false, v: g.v, slipped: true }); this.liftNormal = null; this.enterAir(); this.fromGrind = true; this.carry = side; this.cool = 0.4; this.balAmt = 0; this.grind = null;
  }
  /** something solid at shin or chest height just ahead of a point beside the edge? */
  blocked(s, t, off, dir, v) {
    const D = s.u.clone().multiplyScalar(dir), o = s.a.clone().addScaledVector(s.u, t).add(off); o.y += 0.15; const len = v * 0.3 + 0.35;
    for (let i = 0; i < 2; i++, o.y += 0.6) { const k = this.w.cast(o, D, len); if (k && k.d > 1e-4 && k.n.x * D.x + k.n.z * D.z < -0.5) return true; }
    return false;
  }
  /** a rail that ends against something: hop onto it if it is low, step aside in time if it is tall */
  lookAhead() {
    const g = this.grind, reach = g.v * 0.4 + 0.4; let s = g.s, rem = g.dir > 0 ? s.len - g.t : g.t; if (s.e.closed) return false;
    while (rem < reach) { const nx = s.chain[s.i + g.dir]; if (!nx) break; s = nx; rem += s.len; } if (rem >= reach || s.chain[s.i + g.dir]) return false;
    const D = s.u.clone().multiplyScalar(g.dir), o = (g.dir > 0 ? s.b : s.a).clone().addScaledVector(D, -0.05), y0 = o.y; o.y += 0.09;
    let k = this.w.cast(o, D, 1.6); if (!k || k.d < 1e-4) { o.y += 0.12; k = this.w.cast(o, D, 1.6); } if (!k || k.d < 1e-4 || k.n.x * D.x + k.n.z * D.z > -0.5) return false;
    const gap = rem + k.d - 0.05 - WHEELBASE - 0.1, q = o.addScaledVector(D, k.d + 0.12); q.y = y0 + 1.1; const top = this.w.cast(q, t2.set(0, -1, 0), 1.2), h = top && top.d > 0.3 ? 1.1 - top.d : 9;
    const last = rem < g.v * 0.02 + 0.02; if (h > 0.75) return last || gap < g.v * 0.3 + 0.25 ? -1 : false;
    let vy = Math.sqrt(2 * G * (h + 0.16)); if (last) { const T = Math.max(0, gap) / g.v; return clamp((h + 0.06) / Math.max(0.05, T) + G * T / 2, vy, 4.2); }
    const up = (vy - Math.sqrt(Math.max(0, vy * vy - 2 * G * (h + 0.02)))) / G; return gap < g.v * up + 0.1 ? vy : false;
  }
  /** the open side of an edge at t, turned smoothly round curved rims */
  sideAt(s, t, out = new V3()) {
    const e = s.e; if (!s.side) return null; if (!e.sides) return out.set(...s.side);
    const k = clamp(t / s.len, 0, 1), b = e.sides[s.i + 1] || (e.closed ? e.sides[0] : s.side); return out.set(...s.side).multiplyScalar(1 - k).add(t3.set(...b).multiplyScalar(k)).normalize();
  }
  tangent(s, t) { if (!s.e.sides) return s.u.clone(); const T = new V3().crossVectors(this.sideAt(s, t), Y).normalize(); T.y = s.u.y; return T.dot(s.u) < 0 ? T.negate() : T; }
  /** floor next to an edge, `d` metres towards S: height above the edge and the normal */
  topAt(s, t, S, d) {
    const o = s.a.clone().addScaledVector(s.u, t).addScaledVector(S, d), y = o.y; o.y += 0.5; const k = this.w.cast(o, t2.set(0, -1, 0), 0.9);
    return k && k.d > 0.2 && k.n.y > 0.9 ? { p: o.addScaledVector(Y, -k.d), n: k.n, y: o.y - y } : null;
  }

  /** Off the coping and onto what is beside it without leaving the floor. The wheels follow a rounded path from the edge to
   *  the wall (or the deck); the speed along the edge is kept and gravity does the rest. */
  rollIn(side) {
    const g = this.grind, s = g.s, L = new V3().crossVectors(Y, t1.copy(s.u).multiplyScalar(g.dir)).normalize(), S = this.sideAt(s, g.t);
    if (!S) return false;
    const into = L.dot(S) * side > 0, r = { s, t: g.t + g.along, dir: g.dir, v: g.v, into, w: 0, p: 0, x0: 0, y0: 0, end: null };
    r.end = this.landing(r, S); if (!r.end) return false;
    const rel = t3.copy(this.pos).sub(s.a).addScaledVector(s.u, -r.t); r.x0 = rel.dot(S) * (into ? 1 : -1); r.y0 = rel.y;
    r.lead = this.f.dot(s.u) * g.dir < -0.05 ? -1 : 1; if (!g.par) r.lead = Math.sign(this.f.dot(S) * (into ? 1 : -1)) || 1;   // sliding sideways: the end that hangs over goes first
    this.emit('grindEnd', { time: g.T, pop: false, v: g.v, roll: into ? 'in' : 'out' });
    this.grind = null; this.balAmt = 0; this.state = 'ground'; this.stateT = 0; this.drop = r; this.slide = 0; this.slideOn = false; this.pushT = -1; this.manual = 0; this.cool = 0.5; this.lean = side; return true;
  }
  /** where the rolling path ends, in the plane across the edge: x away from it, y up */
  landing(r, S) {
    if (!r.into) { const k = this.topAt(r.s, r.t, S, -0.42); return k ? { x: 0.42, y: k.y + DECK_H, tx: 1, ty: 0 } : null; }
    if (r.s.e.kind !== 'coping') return null;
    const o = t3.copy(r.s.a).addScaledVector(r.s.u, r.t).addScaledVector(S, 1.1); o.y -= 0.34; const k = this.w.cast(o, t2.copy(S).negate(), 1.4); if (!k || k.d < 0.05) return null;
    const nx = k.n.x * S.x + k.n.z * S.z, ny = k.n.y, l = Math.hypot(nx, ny); if (nx < 0.3 * l) return null;
    return { x: 1.1 - k.d + DECK_H * nx / l, y: -0.34 + DECK_H * ny / l, tx: ny / l, ty: -nx / l };
  }
  stepRollIn(dt, inp, release) {
    const r = this.drop, { pos, vel, board: b } = this; let s = r.s;
    r.t += r.v * r.dir * dt;
    while (r.t > s.len || r.t < 0) { const nx = s.chain[s.i + r.dir] || (s.e.closed ? s.chain[r.dir > 0 ? 0 : s.chain.length - 1] : null); if (!nx) break; r.t = r.dir > 0 ? r.t - s.len : r.t + nx.len; r.s = s = nx; }
    if (release) this.bufPop = { t: this.time, charge: this.charge };
    const S = this.sideAt(s, r.t), O = S.clone().multiplyScalar(r.into ? 1 : -1), e = r.end = this.landing(r, S) || r.end;
    // a cubic from the edge to the wall, flat at the start, along the wall at the end
    const p = r.p, m = Math.hypot(e.x - r.x0, e.y - r.y0) * 1.1, h1 = (2 * p - 3) * p * p + 1, h2 = ((p - 2) * p + 1) * p, h3 = (3 - 2 * p) * p * p, h4 = (p - 1) * p * p;
    const d1 = 6 * p * (p - 1), d2 = (3 * p - 4) * p + 1, d3 = -d1, d4 = (3 * p - 2) * p;
    const X0 = h1 * r.x0 + h2 * m + h3 * e.x + h4 * m * e.tx, Y0 = h1 * r.y0 + h3 * e.y + h4 * m * e.ty;
    let tx = d1 * r.x0 + d2 * m + d3 * e.x + d4 * m * e.tx, ty = d1 * r.y0 + d3 * e.y + d4 * m * e.ty; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    r.w += (-G * ty + (r.w < 1.5 ? 14 : 0)) * dt; r.p = Math.min(1, p + Math.max(0.3, r.w) * dt / l);
    const T = new V3().crossVectors(O, Y).normalize(); if (T.dot(s.u) * r.dir < 0) T.negate();
    pos.copy(s.a).addScaledVector(s.u, r.t).addScaledVector(O, X0); pos.y += Y0;
    vel.copy(T).multiplyScalar(r.v).addScaledVector(O, tx * r.w); vel.y += ty * r.w;
    const up = O.multiplyScalar(-ty).addScaledVector(Y, tx), F = t3.copy(vel).multiplyScalar(r.lead), to = basis(new Quaternion(), F.clone(), up), an = this.q.angleTo(to);
    if (an > 1e-4) this.q.rotateTowards(to, Math.min(an * (1 - Math.exp(-30 * dt)), 11 * dt));
    b.pitch = damp(b.pitch, 0, 18, dt); b.roll = damp(b.roll, 0, 18, dt); b.yaw = damp(b.yaw, Math.round(b.yaw / PI) * PI, 20, dt);
    if (r.p >= 1) { this.drop = null; this.cool = 0.5; this.inT = r.into ? 1.6 : 0; this.stateT = 1; this.surf = r.into && s.e.rim ? 'porcelain' : 'stone'; }
  }
  /** just rolled in: the board follows the fall line instead of holding an edge across it */
  fallIn(dt, inp, lat) {
    const { vel, u, f } = this; this.inT -= dt; if (inp.brake || u.y > 0.93) this.inT = 0;
    const al = vel.dot(f) || 1e-3, a = Math.atan(lat / al); this.q.premultiply(tq.setFromAxisAngle(u, clamp(a, -6 * dt, 6 * dt))); this.axes();
    const s = vel.length(); if (s > 0.5) vel.multiplyScalar(1 + (TUNE.roll + TUNE.drag * s * s) * dt / s);                         // the drop is his: no drag until he is down
  }

  bail(reason) {
    if (this.state === 'bail') return;
    this.grind = null; this.state = 'bail'; this.stateT = 0; this.manual = 0; this.autoPop = 0; this.charge = 0; this.slide = 0; this.slideOn = false; this.slideAmt = 0; this.balAmt = 0; this.drop = null; this.inT = 0; this.bufPop = null; this.bufFlick = null; this.queue = null;
    this.emit('bail', { reason, speed: this.speed, freeRoll: this.board.free ? this.board.vr : 0, freeYaw: this.board.free ? this.board.vy : 0 });
  }
}
