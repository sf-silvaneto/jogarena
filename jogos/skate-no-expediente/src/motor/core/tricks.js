// Names tricks after the fact and keeps the line. Feed it the skater's events.
const N = ['', '', 'Double ', 'Triple ', 'Quad '];

export function flipName(rolls, yaws, body = 0) {
  // rolls > 0 kickflip side, < 0 heelflip. yaws < 0 backside, > 0 frontside (regular)
  const r = Math.abs(rolls), y = Math.abs(yaws), kick = rolls > 0, bs = yaws < 0, mult = N[Math.min(r, 4)];
  if (!r && !y) return null;
  if (!r) {
    if (y === 1) return `${bs ? 'BS' : 'FS'} Pop Shove-it`;
    if (y === 2 && body && Math.sign(body) === Math.sign(yaws)) return `${bs ? '' : 'FS '}Bigspin`;
    return `${bs ? 'BS' : 'FS'} ${y * 180} Shove-it`;
  }
  if (!y) return `${mult}${kick ? 'Kickflip' : 'Heelflip'}`;
  if (kick) {
    if (bs) return mult + (y === 1 ? 'Varial Kickflip' : y === 2 ? '360 Flip' : `${y * 180} Flip`);
    return mult + (y === 1 ? 'Hardflip' : `${y * 180} Hardflip`);
  }
  if (!bs) return mult + (y === 1 ? 'Varial Heelflip' : y === 2 ? 'Laser Flip' : `${y * 180} Heelflip`);
  return mult + (y === 1 ? 'Inward Heelflip' : `${y * 180} Inward Heel`);
}
const flipPts = (r, y) => Math.round(120 * Math.abs(r) ** 1.35 + 70 * Math.abs(y) ** 1.2 + (r && y ? 60 : 0));
const GP = { '50-50': 100, '5-0': 150, Nosegrind: 170, 'Crooked Grind': 220, Overcrook: 230, Feeble: 200, 'Smith Grind': 230, Boardslide: 130, Lipslide: 180, Noseslide: 150, Tailslide: 190 };

export class TrickLine {
  constructor(emit) { this.emit = emit; this.total = 0; this.best = 0; this.clear(); this.state = {}; }
  clear() { this.items = []; this.pts = 0; this.idle = 0; this.air = null; }
  get active() { return this.items.length > 0; }
  add(name, pts, kind) {
    const rep = this.items.filter(i => i.name === name).length, p = Math.round(pts * [1, 0.6, 0.35, 0.2][Math.min(3, rep)]);
    const it = { name, pts: p, kind }; this.items.push(it); this.pts += p; this.idle = 0; this.emit('trick', it); return it;
  }
  get mult() { return 1 + (this.items.length - 1) * 0.25; }
  bank() { if (!this.items.length) return; const score = Math.round(this.pts * this.mult); this.total += score; this.best = Math.max(this.best, score); const items = this.items; this.clear(); this.emit('banked', { score, items }); }

  update(dt, sk) {
    if (sk.state === 'ground' && !sk.manual && this.items.length) { this.idle += dt; if (this.idle > 1.5) this.bank(); }
    if (sk.state === 'grind' && this.cur) { const add = 130 * dt; this.cur.pts += add; this.pts += add; this.idle = 0; }
    if (sk.manual && this.items.length) this.idle = 0;
  }

  handle(ev, sk) {
    switch (ev.type) {
      case 'pop': this.air = { rolls: 0, yaws: 0, popped: true, fakie: sk.fakie, grind: ev.grind }; if (this.items.length) this.idle = 0; break;
      case 'leave': this.air = { rolls: 0, yaws: 0, popped: false, fakie: sk.fakie }; break;
      case 'catch': if (this.air) { this.air.rolls += ev.rolls; this.air.yaws += ev.yaws; } break;
      case 'grind': { this.flush(ev.spin, true); this.cur = this.add(`${ev.side} ${ev.name}`, GP[ev.name] || 100, 'grind'); break; }
      case 'grindSwitch': { if (!this.cur) break; const nm = `${ev.side} ${ev.name}`; if (nm !== this.cur.name) this.cur = this.add(nm, (GP[ev.name] || 100) * 0.5, 'grind'); break; }
      case 'grindEnd': this.cur = null; this.air = ev.roll ? null : { rolls: 0, yaws: 0, popped: ev.pop, grind: true, fakie: sk.fakie }; break;
      case 'land': this.flush(ev.spin, false, ev); if (this.items.length) { const last = this.items[this.items.length - 1]; last.sketchy = ev.sketchy > 0.4; if (last.sketchy) { this.pts -= last.pts * 0.35; } } break;
      case 'manual': this.manNose = ev.nose; break;
      case 'manualEnd': if (ev.dist > 1.6) this.add(`${this.manNose ? 'Nose Manual' : 'Manual'} ${ev.dist.toFixed(1)} m`, 45 * ev.dist, 'manual'); break;
      case 'bail': { const lost = this.items.length ? Math.round(this.pts * this.mult) : 0; this.clear(); this.cur = null; this.emit('lost', { lost, reason: ev.reason }); break; }
    }
  }

  flush(spin, intoGrind, ev) {
    const a = this.air; this.air = null; if (!a) return;
    let base = flipName(a.rolls, a.yaws, spin); const s = Math.abs(spin || 0) * 180;
    if (!base && !s) { if (a.popped && !intoGrind && !a.grind && ev && ev.air > 0.5) this.add('Ollie', 40, 'air'); return; }
    let pts = flipPts(a.rolls, a.yaws);
    if (s && !(base || '').includes('Bigspin')) { base = `${spin < 0 ? 'BS' : 'FS'} ${s}${base ? ' ' + base : ''}`; pts += 90 * Math.abs(spin) ** 1.3; }
    if (a.fakie && !a.grind) { base = 'Fakie ' + base; pts *= 1.2; }
    if (ev && ev.drop > 0.6) pts *= 1.35;
    this.add(base, pts, 'air');
  }
}
