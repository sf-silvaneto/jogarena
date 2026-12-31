// Four ways to skate: gamepad (Skate layout), two thumbs on glass, mouse-as-right-stick, or keyboard only.
// The "stick" is a point in the unit circle: down = load, flick through the top = pop.
const K = {}; const once = new Set(), tap = new Set(), down = (c) => K[c] || tap.has(c); // `tap` keeps a key that came and went between two frames
export class Input {
  constructor(el, touch) {
    this.el = el; this.touch = touch; this.pad = null; this.mx = 0; this.my = 0; this.drag = false; this.hist = []; this.flick = null; this.loaded = false; this.stick = [0, 0]; this.device = 'keys'; this.pads = {}; this.enabled = true; this.moves = []; this.kept = null;
    addEventListener('keydown', (e) => { if (!this.enabled && !['KeyH'].includes(e.code)) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (!e.repeat) { once.add(e.code); this.device = 'keys'; tap.add(e.code); } K[e.code] = true; });
    addEventListener('keyup', (e) => { K[e.code] = false; }); addEventListener('blur', () => { for (const k in K) K[k] = false; tap.clear(); this.moves = []; this.kept = null; this.drag = false; });
    const S = touch ? 62 : 95;
    el.addEventListener('pointerdown', (e) => { if (e.button !== 0 || !this.enabled) return; el.setPointerCapture(e.pointerId); this.device = e.pointerType === 'touch' ? 'touch' : 'mouse';
      if (this.device === 'touch' && e.clientX < innerWidth * 0.46) { if (!this.pad) this.pad = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }; return; } // left thumb: steer, push, brake
      if (this.drag) return; this.drag = true; this.id = e.pointerId; this.ox = this.sx = e.clientX; this.oy = this.sy = e.clientY; this.mx = this.my = 0; this.hist = []; this.moves = []; });
    el.addEventListener('pointermove', (e) => { const p = this.pad; if (p && p.id === e.pointerId) { let x = (e.clientX - p.ox) / 46, y = (e.clientY - p.oy) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } p.x = x; p.y = y; return; }
      if (!this.drag || e.pointerId !== this.id) return; const all = e.getCoalescedEvents?.() || []; for (const c of all.length ? all : [e]) { let x = (c.clientX - this.ox) / S, y = (c.clientY - this.oy) / S; const l = Math.hypot(x, y); if (l > 1) { this.ox += (x - x / l) * S; this.oy += (y - y / l) * S; x /= l; y /= l; } this.mx = x; this.my = y; this.moves.push([c.timeStamp / 1000, x, y]); } if (this.moves.length > 120) this.moves.splice(0, 60); });
    const up = (e) => { if (this.pad?.id === e.pointerId) { this.pad = null; return; } if (e.pointerId !== this.id) return; this.drag = false; this.mx = this.my = 0; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); addEventListener('blur', () => { this.pad = null; });
  }
  hit(c) { const h = once.has(c); once.delete(c); return h; }
  flush() { once.clear(); }
  /** the simulation has seen this reading */
  used() { tap.clear(); if (this.wait) this.wait = false; else this.kept = null; this.seen = this.bent; }
  press(c) { once.add(c); }

  /** one gesture recogniser for the mouse and the right stick */
  gesture(x, y, now, out) {
    this.stick = [x, y]; const l = Math.hypot(x, y); this.hist.push([now, x, y]); while (this.hist.length && now - this.hist[0][0] > 0.16) this.hist.shift();
    if (this.flick) { if (l < 0.35 || now - this.flick.t > 1.2) this.flick = null; else { out.flipX = this.flick.x; out.flipY = this.flick.y; out.scoop = this.flick.s; out.power = this.flick.p; if (now - this.flick.t < 0.02 || this.flick.x || this.flick.y) return; } }
    // a manual is a stick held part-way; passing through on the way down to load a pop is not one
    const zone = this.loaded || this.flick || Math.abs(x) > 0.5 ? 0 : y > 0.22 && y <= 0.72 ? 1 : y < -0.22 && y > -0.75 ? -1 : 0; if (zone !== this.zone) { this.zone = zone; this.zoneT = now; } const held = zone && now - this.zoneT > 0.13;
    if (y > 0.72 && !this.flick) { this.loaded = true; this.loadX = x; }
    else if (held && zone > 0) { out.manual = 1; out.trim = (0.46 - y) * 3.2; }
    else if (held && zone < 0) { out.manual = -1; out.trim = (0.46 + y) * 3.2; }
    if (this.loaded) {
      out.crouch = true;
      if (y < 0.3 && l > 0.62 || y < -0.35) { // left the bottom: read the exit angle
        const a = Math.atan2(x, -y) * 57.3, h = this.hist[0], sp = h ? Math.hypot(x - h[1], y - h[2]) / Math.max(0.016, now - h[0]) : 8, p = Math.min(1.14, Math.max(0.9, 0.82 + sp * 0.022)); let fx = 0, fy = 0, s = 0;
        if (Math.abs(a) < 20) { /* straight up: ollie */ } else if (Math.abs(a) < 66) fx = Math.sign(a); else fy = Math.sign(a);
        const off = this.loadX; if (fx && Math.abs(off) > 0.3) { if (Math.sign(off) !== fx) { s = 1; fy = fx; } else fy = fx; }   // scooped load: varial / 360
        this.loaded = false; out.crouch = false; this.flick = { x: fx, y: fy, s, p, t: now }; out.flipX = fx; out.flipY = fy; out.scoop = s; out.power = p;
      } else if (l < 0.3) { this.loaded = false; out.crouch = false; }
    }
  }

  read(now) {
    const o = { steer: 0, push: false, brake: false, crouch: false, flipX: 0, flipY: 0, power: 1, manual: 0, trim: 0, scoop: 0 };
    o.steer = (down('KeyA') ? 1 : 0) - (down('KeyD') ? 1 : 0); o.push = !!down('KeyW'); o.brake = !!down('KeyS'); o.crouch = !!down('Space');
    o.flipX = (down('ArrowRight') ? 1 : 0) - (down('ArrowLeft') ? 1 : 0); o.flipY = (down('ArrowUp') ? 1 : 0) - (down('ArrowDown') ? 1 : 0);
    if (K.ShiftLeft || K.ShiftRight || K.KeyE) o.manual = 1; if (K.KeyQ) o.manual = -1; o.trim = (down('KeyW') ? 1 : 0) - (down('KeyS') ? 1 : 0);
    if (this.pad) { const { x, y } = this.pad, dz = (v, d) => (Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d)); o.steer = -dz(x, 0.22); if (y < -0.38) o.push = true; if (y > 0.6) o.brake = true; if (!o.trim) o.trim = -dz(y, 0.35); }
    let gx = this.mx, gy = this.my, active = this.drag;
    const gp = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected && p.axes.length >= 4); this.cam = 0;
    if (gp) { const dz = (v) => (Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86), B = (i) => gp.buttons[i]?.pressed; const lx = dz(gp.axes[0]), ly = dz(gp.axes[1]); if (lx || ly || gp.buttons.some(b => b.pressed) || Math.hypot(gp.axes[2], gp.axes[3]) > 0.25) this.device = 'pad';
      if (Math.abs(lx) > Math.abs(o.steer)) o.steer = -lx; if (B(0)) o.push = true; if (B(1) || gp.buttons[6]?.value > 0.4) o.brake = true; if (Math.abs(ly) > 0.4 && !o.trim) o.trim = -ly;
      if (Math.hypot(gp.axes[2], gp.axes[3]) > 0.16 || (!this.drag && (this.loaded || this.flick))) { gx = gp.axes[2]; gy = gp.axes[3]; active = true; }
      const edge = (i, c) => { if (B(i) && !this.pads[i]) once.add(c); this.pads[i] = B(i); }; edge(12, 'KeyT'); edge(13, 'KeyG'); edge(8, 'KeyR'); edge(9, 'Escape'); edge(3, 'KeyC'); edge(5, 'KeyV'); }
    // a flick of the wrist is 30 ms: every point of the path counts, not only the one the frame happened to catch
    const path = this.moves; this.moves = []; for (const [t, x, y] of path) { const f = this.flick, l = this.loaded; this.gesture(x, y, Math.min(t, now), {}); if (this.flick && this.flick !== f) this.kept = this.flick; else if (l && !this.loaded && !this.flick) this.kept = { x: 0, y: 0, s: 0, p: 1 }; } // back through the middle lets go of the load
    if (active || this.loaded || this.flick) this.gesture(gx, gy, now, o); else this.stick = [0, 0];
    const f = this.kept; this.wait = !!f && !this.seen && !o.manual; if (this.wait) o.crouch = true; // pulled and flicked inside one frame: first the load, the flick on the next reading
    else if (f) { o.crouch = down('Space'); o.flipX = f.x; o.flipY = f.y; o.scoop = f.s; o.power = f.p; }
    this.bent = o.crouch; return o;
  }
}
