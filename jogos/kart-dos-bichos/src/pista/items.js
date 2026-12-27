// Items: item boxes, roulette, projectiles & hazards. See ARCHITECTURE.md §3.
import * as THREE from 'three';
import { PHYSICS, ITEMS } from './config.js';
import { bus } from './events.js';
import { acaso } from './acaso.js';
import { createItemModel } from './models.js';

// ---------------------------------------------------------------------------------------------
// Tuning
// ---------------------------------------------------------------------------------------------
const BOX_RESPAWN = 2.0;
const BOX_SCALE_IN = 0.4;
const BOX_PICK_RADIUS = 1.2;
const ROULETTE_PLAYER = 1.6;
const ROULETTE_AI_MIN = 0.45;
const ROULETTE_AI_MAX = 0.9;
const USE_COOLDOWN = 0.28;
const OWNER_GRACE = 0.4;

const SHELL_RADIUS = 0.75;
const SHELL_HOVER = 0.05;          // extra clearance of shell bottom above ground
const GREEN_SPEED = 62;
const GREEN_LIFE = 8;
const GREEN_BOUNCES = 5;
const RED_SPEED = 58;
const RED_LIFE = 11;
const RED_TURN = 6.5;              // rad/s steering
const RED_DIRECT_DIST = 28;
const JACA_RADIUS = 0.75;
const MAX_JACAS = 24;
const MAX_SHELLS = 24;

// Weighted distribution by place (1..8). Columns follow ITEMS order:
// mushroom, cana3, jaca, coco, piao, confete, chuva
const WEIGHTS = [
  /*1*/ [10, 0, 48, 42, 0, 0, 0],
  /*2*/ [24, 4, 24, 26, 20, 2, 0],
  /*3*/ [26, 10, 14, 20, 26, 4, 0],
  /*4*/ [24, 18, 10, 14, 27, 7, 0],
  /*5*/ [22, 26, 6, 10, 25, 11, 0],
  /*6*/ [20, 30, 4, 6, 22, 15, 3],
  /*7*/ [14, 34, 0, 4, 20, 22, 6],
  /*8*/ [10, 36, 0, 0, 18, 28, 8],
];
const ITEM_ORDER = ITEMS;
const ROULETTE_CYCLE = ITEMS;

// Model normalization targets (max dimension in meters)
const MODEL_SIZE = { item_box: 1.7, jaca: 1.0, coco: 1.1, piao: 1.1 };

// scratch
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _box = new THREE.Box3();

function finite(n, d = 0) { return Number.isFinite(n) ? n : d; }
function wrap01(t) { t %= 1; return t < 0 ? t + 1 : t; }
function kartForward(kart, out) {
  const h = finite(kart.heading, kart.object3D?.rotation?.y ?? 0);
  return out.set(Math.sin(h), 0, Math.cos(h));
}
function kartRadius(kart) { return finite(kart.radius, PHYSICS.kartRadius); }

// Wraps a model in a holder whose origin is the model's bottom-centre (or centre for boxes),
// normalized to a sensible size.
function buildItemVisual(type) {
  const model = createItemModel(type);
  const holder = new THREE.Group();
  const inner = new THREE.Group();
  inner.add(model);
  holder.add(inner);
  try {
    model.updateMatrixWorld(true);
    _box.setFromObject(model);
    if (!_box.isEmpty()) {
      _box.getSize(_v1);
      const maxDim = Math.max(_v1.x, _v1.y, _v1.z);
      const target = MODEL_SIZE[type] || 1;
      let s = 1;
      if (maxDim > 0 && (maxDim > target * 1.8 || maxDim < target * 0.45)) s = target / maxDim;
      inner.scale.setScalar(s);
      _box.getCenter(_v2);
      if (type === 'item_box') model.position.sub(_v2);
      else model.position.set(model.position.x - _v2.x, model.position.y - _box.min.y, model.position.z - _v2.z);
    }
  } catch (_) { /* ignore */ }
  holder.userData.type = type;
  holder.userData.inner = inner;
  return holder;
}

// ---------------------------------------------------------------------------------------------
// ItemSystem
// ---------------------------------------------------------------------------------------------
export class ItemSystem {
  constructor({ scene, track, karts }) {
    this.scene = scene;
    this.track = track;
    this.karts = karts || [];
    this.group = new THREE.Group();
    this.group.name = 'ItemSystem';
    scene?.add(this.group);
    this.time = 0;

    this.boxes = [];
    this.entities = [];   // active projectiles/hazards
    this.pools = new Map(); // type -> holder[]
    this.roulettes = new Map(); // kart -> { timer, duration, display, cycleTimer, final }
    this.kartState = new Map(); // kart -> { prevItem, cooldown }
    this._hazards = [];
    this._rouletteOut = { spinning: false, displayItem: null };

    const positions = track?.itemBoxPositions || [];
    for (let i = 0; i < positions.length; i++) {
      const p = positions[i];
      if (!p) continue;
      const base = new THREE.Vector3(finite(p.x), finite(p.y), finite(p.z));
      try {
        const info = track.getSurfaceInfo?.(base);
        if (info && Number.isFinite(info.height) && base.y < info.height + 1.1) base.y = info.height + 1.3;
      } catch (_) { /* ignore */ }
      const holder = buildItemVisual('item_box');
      holder.position.copy(base);
      this.group.add(holder);
      this.boxes.push({ base, holder, active: true, timer: 0, scaleT: 1, phase: i * 0.7 });
    }
  }

  // ------------------------------------------------------------------ public API
  update(dt, time) {
    if (!(dt > 0)) return;
    dt = Math.min(dt, 0.1);
    this.time = Number.isFinite(time) ? time : this.time + dt;
    try { this._updateBoxes(dt); } catch (err) { console.error('[items] boxes', err); }
    try { this._updateRoulettes(dt); } catch (err) { console.error('[items] roulette', err); }
    try { this._updateUse(dt); } catch (err) { console.error('[items] use', err); }
    try { this._updateEntities(dt); } catch (err) { console.error('[items] entities', err); }
  }

  getHazards() {
    const out = this._hazards;
    out.length = 0;
    for (const e of this.entities) {
      if (e.dead || !e.hazard) continue;
      if (e.type === 'jaca' && e.flying) continue;
      out.push(e.hazard);
    }
    return out;
  }

  rouletteState(kart) {
    const o = this._rouletteOut;
    const r = kart ? this.roulettes.get(kart) : null;
    if (r) { o.spinning = true; o.displayItem = r.display; }
    else { o.spinning = false; o.displayItem = kart?.item ?? null; }
    o.count = kart?.itemCount ?? 0;
    return o;
  }

  dispose() {
    for (const e of this.entities) this._release(e.holder);
    this.entities.length = 0;
    this.roulettes.clear();
    this.kartState.clear();
    this.scene?.remove(this.group);
    this.boxes.length = 0;
    this.pools.clear();
  }

  // ------------------------------------------------------------------ boxes
  _updateBoxes(dt) {
    const t = this.time;
    for (const b of this.boxes) {
      const h = b.holder;
      if (!b.active) {
        b.timer -= dt;
        if (b.timer <= 0) { b.active = true; b.scaleT = 0; h.visible = true; }
        else continue;
      }
      if (b.scaleT < 1) b.scaleT = Math.min(1, b.scaleT + dt / BOX_SCALE_IN);
      // easeOutBack
      const x = b.scaleT, c1 = 1.9, c3 = c1 + 1;
      const s = x >= 1 ? 1 : Math.max(0.001, 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2));
      h.scale.setScalar(s);
      h.position.set(b.base.x, b.base.y + Math.sin(t * 2.4 + b.phase) * 0.22, b.base.z);
      h.rotation.set(Math.sin(t * 1.3 + b.phase) * 0.35, t * 1.6 + b.phase, Math.cos(t * 1.1 + b.phase) * 0.25);

      if (b.scaleT < 0.5) continue;
      for (const k of this.karts) {
        if (!k || !k.position) continue;
        const r = kartRadius(k) + BOX_PICK_RADIUS;
        const dx = k.position.x - b.base.x, dz = k.position.z - b.base.z;
        const dy = (k.position.y + 0.6) - b.base.y;
        if (dx * dx + dz * dz < r * r && Math.abs(dy) < 2.6) {
          this._pickupBox(b, k);
          break;
        }
      }
    }
  }

  _pickupBox(b, kart) {
    b.active = false;
    b.timer = BOX_RESPAWN;
    b.holder.visible = false;
    bus.emit('item:pickup', { kart, position: b.base });
    if (kart.item == null && !this.roulettes.has(kart) && !kart.finished) {
      const final = this._rollItem(kart);
      const dur = kart.isPlayer ? ROULETTE_PLAYER : ROULETTE_AI_MIN + acaso() * (ROULETTE_AI_MAX - ROULETTE_AI_MIN);
      this.roulettes.set(kart, { timer: 0, duration: dur, final, display: ROULETTE_CYCLE[(acaso() * ROULETTE_CYCLE.length) | 0], cycleTimer: 0 });
      bus.emit('item:roulette', { kart });
    }
  }

  _rollItem(kart) {
    const n = Math.max(1, this.karts.length);
    let place = finite(kart.place, Math.ceil(n / 2));
    place = Math.min(Math.max(place, 1), n);
    // map place onto the 8-row table
    const row = n <= 1 ? 3 : Math.round(((place - 1) / (n - 1)) * 7);
    const weights = WEIGHTS[Math.min(7, Math.max(0, row))];
        let total = 0;
    for (let i = 0; i < ITEM_ORDER.length; i++) {
      total += weights[i];
    }
    let r = acaso() * total;
    for (let i = 0; i < ITEM_ORDER.length; i++) {
      r -= weights[i];
      if (r <= 0) return ITEM_ORDER[i];
    }
    return 'jaca';
  }

  _updateRoulettes(dt) {
    for (const [kart, r] of this.roulettes) {
      r.timer += dt;
      r.cycleTimer -= dt;
      const remaining = r.duration - r.timer;
      if (r.cycleTimer <= 0) {
        // slow down near the end
        r.cycleTimer = remaining < 0.4 ? 0.14 : 0.07;
        let idx = ROULETTE_CYCLE.indexOf(r.display);
        idx = (idx + 1 + ((acaso() * 2) | 0)) % ROULETTE_CYCLE.length;
        r.display = ROULETTE_CYCLE[idx];
      }
      if (r.timer >= r.duration) {
        this.roulettes.delete(kart);
        kart.item = r.final;
        kart.itemCount = r.final === 'cana3' ? 3 : 1;
        this._getState(kart).cooldown = 0.2; // avoid instant-fire if the button is still being tapped
        bus.emit('item:got', { kart, item: r.final });
      }
    }
  }

  _getState(kart) {
    let s = this.kartState.get(kart);
    if (!s) { s = { prevItem: false, cooldown: 0 }; this.kartState.set(kart, s); }
    return s;
  }

  // ------------------------------------------------------------------ using items
  _updateUse(dt) {
    for (const kart of this.karts) {
      if (!kart) continue;
      const s = this._getState(kart);
      s.cooldown = Math.max(0, s.cooldown - dt);
      const pressed = !!kart.input?.item;
      const edge = pressed && !s.prevItem;
      s.prevItem = pressed;
      if (!edge || s.cooldown > 0) continue;
      if (kart.item == null || this.roulettes.has(kart)) continue;
      if (kart.controlsLocked && !kart.finished) continue;
      s.cooldown = USE_COOLDOWN;
      this._useItem(kart);
    }
  }

  _useItem(kart) {
    const item = kart.item;
    let consumed = true;
    try {
      switch (item) {
        case 'cana':
        case 'cana3':
          kart.applyBoost?.(PHYSICS.canaTempo, 1);
          break;
        case 'jaca': this._spawnJaca(kart); break;
        case 'coco': this._spawnShell(kart, 'coco'); break;
        case 'piao': this._spawnShell(kart, 'piao'); break;
        case 'confete': kart.startStar?.(PHYSICS.starTime); break;
        case 'chuva': this._lightning(kart); break;
        default: consumed = true;
      }
    } catch (err) {
      console.error('[items] use failed', item, err);
    }
    bus.emit('item:use', { kart, item: item === 'cana3' ? 'cana' : item });
    if (consumed) {
      const count = finite(kart.itemCount, 1) - 1;
      if (item === 'cana3' && count > 0) {
        kart.itemCount = count;
      } else {
        kart.item = null;
        kart.itemCount = 0;
      }
    }
  }

  _lightning(by) {
    bus.emit('item:chuva', { by });
    for (const k of this.karts) {
      if (!k || k === by) continue;
      if (finite(k.starTimer) > 0) continue;
      k.applyHit?.('chuva');
      // lose held item (and roulette)
      if (k.item != null || this.roulettes.has(k)) {
        k.item = null; k.itemCount = 0; this.roulettes.delete(k);
      }
      bus.emit('item:hit', { kart: k, item: 'chuva', by });
    }
  }

  // ------------------------------------------------------------------ pools
  _acquire(type) {
    const list = this.pools.get(type);
    let h = list && list.length ? list.pop() : null;
    if (!h) h = buildItemVisual(type);
    h.visible = true;
    h.scale.setScalar(1);
    h.rotation.set(0, 0, 0);
    this.group.add(h);
    return h;
  }

  _release(holder) {
    if (!holder) return;
    this.group.remove(holder);
    const type = holder.userData.type;
    if (!this.pools.has(type)) this.pools.set(type, []);
    this.pools.get(type).push(holder);
  }

  _groundHeight(pos, e) {
    const tr = this.track;
    if (!tr?.getSurfaceInfo) return pos.y;
    try {
      const info = tr.getSurfaceInfo(pos, e ? e.t : undefined);
      if (info) {
        if (e && Number.isFinite(info.t)) e.t = info.t;
        if (Number.isFinite(info.height)) return info.height;
      }
    } catch (_) { /* ignore */ }
    return pos.y;
  }

  _makeEntity(type, owner, pos) {
    const e = {
      type, owner, dead: false, age: 0,
      pos: pos.clone(), vel: new THREE.Vector3(),
      t: finite(owner?.trackT, undefined),
      bounces: 0, life: 0, flying: false,
      holder: this._acquire(type),
      target: null, phase: 'travel', hoverTimer: 0, spin: acaso() * 6,
      radius: type === 'jaca' ? JACA_RADIUS : SHELL_RADIUS,
    };
    e.hazard = { position: e.pos, radius: e.radius, type, velocity: e.vel, owner };
    e.holder.position.copy(e.pos);
    this.entities.push(e);
    this._enforceCaps(type);
    return e;
  }

  _enforceCaps(type) {
    const cap = type === 'jaca' ? MAX_JACAS : MAX_SHELLS;
    let count = 0;
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      if (e.dead) continue;
      const isJaca = e.type === 'jaca';
      if ((type === 'jaca') !== isJaca) continue;
      count++;
      if (count > cap) this._kill(e, true);
    }
  }

  _spawnJaca(kart) {
    const fwd = kartForward(kart, _v1);
    const throwForward = !!kart.input?.throwForward;
    const r = kartRadius(kart);
    if (throwForward) {
      _v2.copy(kart.position).addScaledVector(fwd, r + 1.2);
      _v2.y += 1.2;
      const e = this._makeEntity('jaca', kart, _v2);
      e.flying = true;
      e.vel.copy(fwd).multiplyScalar(Math.max(0, finite(kart.speed)) + 24);
      e.vel.y = 11;
    } else {
      _v2.copy(kart.position).addScaledVector(fwd, -(r + 1.1));
      const e = this._makeEntity('jaca', kart, _v2);
      e.pos.y = this._groundHeight(e.pos, e);
      e.holder.rotation.y = acaso() * Math.PI * 2;
    }
  }

  _spawnShell(kart, type) {
    const fwd = kartForward(kart, _v1);
    const back = !!kart.input?.lookBack;
    const dir = back ? -1 : 1;
    const r = kartRadius(kart);
    _v2.copy(kart.position).addScaledVector(fwd, dir * (r + SHELL_RADIUS + 0.6));
    const e = this._makeEntity(type, kart, _v2);
    e.pos.y = this._groundHeight(e.pos, e) + SHELL_HOVER;
    const base = Math.max(0, finite(kart.speed) * (back ? 0 : 1));
    const speed = (type === 'piao' ? RED_SPEED : GREEN_SPEED) + base * 0.35;
    e.vel.copy(fwd).multiplyScalar(dir * speed);
    e.speed = speed;
    if (type === 'piao') {
      e.target = back ? null : this._kartAhead(kart);
      e.homing = !back;
    }
  }

  _leader() {
    let best = null, bestScore = -Infinity;
    for (const k of this.karts) {
      if (!k) continue;
      let score;
      if (Number.isFinite(k.place)) score = -k.place * 1000;
      else if (Number.isFinite(k.raceProgress)) score = k.raceProgress;
      else score = finite(k.trackT);
      if (score > bestScore) { bestScore = score; best = k; }
    }
    return best;
  }

  _kartAhead(kart) {
    if (Number.isFinite(kart.place) && kart.place > 1) {
      for (const k of this.karts) if (k && k !== kart && k.place === kart.place - 1) return k;
    }
    if (Number.isFinite(kart.place) && kart.place === 1) return null;
    // fallback: nearest kart in front
    const fwd = kartForward(kart, _v3);
    let best = null, bestD = Infinity;
    for (const k of this.karts) {
      if (!k || k === kart || !k.position) continue;
      _v2.subVectors(k.position, kart.position);
      if (_v2.dot(fwd) <= 0) continue;
      const d = _v2.lengthSq();
      if (d < bestD) { bestD = d; best = k; }
    }
    return best;
  }

  // ------------------------------------------------------------------ simulation
  _updateEntities(dt) {
    const ents = this.entities;
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (e.dead) continue;
      e.age += dt;
      switch (e.type) {
        case 'jaca': this._simJaca(e, dt); break;
        case 'coco': this._simShell(e, dt, false); break;
        case 'piao': this._simShell(e, dt, true); break;
        default: break;
      }
    }
    this._collide();
    // compact
    let w = 0;
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (e.dead) this._release(e.holder);
      else ents[w++] = e;
    }
    ents.length = w;
  }

  _simJaca(e, dt) {
    if (e.flying) {
      e.vel.y -= PHYSICS.gravity * 0.8 * dt;
      e.pos.addScaledVector(e.vel, dt);
      const wall = this._wall(e.pos, e.radius);
      if (wall) {
        _v1.copy(wall.normal); _v1.y = 0; _v1.normalize();
        e.pos.addScaledVector(_v1, wall.depth);
        const vn = e.vel.dot(_v1);
        if (vn < 0) e.vel.addScaledVector(_v1, -1.6 * vn);
      }
      const g = this._groundHeight(e.pos, e);
      if (e.pos.y <= g && e.vel.y < 0) { e.pos.y = g; e.flying = false; e.vel.set(0, 0, 0); }
      e.holder.rotation.x += dt * 9;
    } else {
      e.holder.rotation.x *= Math.max(0, 1 - dt * 12);
      // settle wobble right after dropping
      if (e.age < 0.6) e.holder.scale.setScalar(1 + Math.sin(e.age * 18) * 0.15 * (1 - e.age / 0.6));
      else e.holder.scale.setScalar(1);
    }
    e.holder.position.copy(e.pos);
  }

  _wall(pos, r) {
    const tr = this.track;
    if (!tr?.resolveWall) return null;
    try {
      const w = tr.resolveWall(pos, r);
      if (w && w.normal && Number.isFinite(w.depth)) return w;
    } catch (_) { /* ignore */ }
    return null;
  }

  _simShell(e, dt, isRed) {
    e.life += dt;
    const maxLife = isRed ? RED_LIFE : GREEN_LIFE;
    if (e.life > maxLife) { this._kill(e, true); return; }

    if (isRed && e.homing && e.age > 0.18) this._steerRed(e, dt);

    const steps = Math.max(1, Math.ceil((e.vel.length() * dt) / 1.2));
    const sdt = dt / steps;
    for (let s = 0; s < steps; s++) {
      e.pos.x += e.vel.x * sdt;
      e.pos.z += e.vel.z * sdt;
      const wall = this._wall(e.pos, e.radius);
      if (wall) {
        _v1.copy(wall.normal); _v1.y = 0;
        if (_v1.lengthSq() < 1e-6) continue;
        _v1.normalize();
        e.pos.addScaledVector(_v1, wall.depth + 0.02);
        const vn = e.vel.x * _v1.x + e.vel.z * _v1.z;
        if (vn < 0) {
          e.vel.x -= 2 * vn * _v1.x;
          e.vel.z -= 2 * vn * _v1.z;
          e.bounces++;
          if (!isRed && e.bounces > GREEN_BOUNCES) { this._kill(e, true); return; }
          if (isRed && !e.homing) { this._kill(e, true); return; }
        }
      }
    }
    const g = this._groundHeight(e.pos, e) + SHELL_HOVER;
    // follow the ground but allow short falls off ramps
    if (e.pos.y > g + 0.05) { e.vel.y -= PHYSICS.gravity * dt; e.pos.y += e.vel.y * dt; if (e.pos.y < g) { e.pos.y = g; e.vel.y = 0; } }
    else { e.pos.y = g; e.vel.y = 0; }
    e.spin += dt * 16;
    const h = e.holder;
    h.position.copy(e.pos);
    h.rotation.set(0, e.spin, 0);
  }

  _steerRed(e, dt) {
    const tr = this.track;
    let tgt = e.target;
    if (tgt && (tgt.finished && tgt.place == null)) tgt = null;
    const desired = _v1;
    let direct = false;
    if (tgt && tgt.position) {
      _v2.subVectors(tgt.position, e.pos); _v2.y = 0;
      const d = _v2.length();
      if (d < RED_DIRECT_DIST) { desired.copy(_v2); direct = true; }
    }
    if (!direct) {
      if (tr?.getPointAt && Number.isFinite(e.t) && Number.isFinite(tr.length) && tr.length > 0) {
        const la = 14 / tr.length;
        try {
          const p = tr.getPointAt(wrap01(e.t + la));
          if (p) desired.set(p.x - e.pos.x, 0, p.z - e.pos.z);
          else desired.copy(e.vel);
        } catch (_) { desired.copy(e.vel); }
      } else if (tgt && tgt.position) {
        desired.subVectors(tgt.position, e.pos); desired.y = 0;
      } else desired.copy(e.vel);
    }
    desired.y = 0;
    if (desired.lengthSq() < 1e-6) return;
    const cur = Math.atan2(e.vel.x, e.vel.z);
    const want = Math.atan2(desired.x, desired.z);
    let diff = want - cur;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const turn = (direct ? RED_TURN * 1.6 : RED_TURN) * dt;
    const na = cur + Math.max(-turn, Math.min(turn, diff));
    const sp = e.speed || RED_SPEED;
    e.vel.x = Math.sin(na) * sp;
    e.vel.z = Math.cos(na) * sp;
  }

  _hitKart(kart, kind, item, by) {
    if (finite(kart.starTimer) > 0 || finite(kart.invulnTimer) > 0) return false;
    kart.applyHit?.(kind);
    bus.emit('item:hit', { kart, item, by });
    return true;
  }

  _kill(e, fx) {
    if (e.dead) return;
    e.dead = true;
    if (fx && e.type !== 'jaca') bus.emit('item:explode', { position: e.pos.clone(), radius: 1.6, kind: 'small' });
  }

  _collide() {
    const ents = this.entities;
    const karts = this.karts;
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      if (e.dead) continue;
      if (e.type === 'jaca' && e.flying && e.vel.y > 0) continue;
      // vs karts
      for (const k of karts) {
        if (!k || !k.position) continue;
        if (k === e.owner && e.age < OWNER_GRACE) continue;
        const r = kartRadius(k) + e.radius;
        const dx = k.position.x - e.pos.x, dz = k.position.z - e.pos.z;
        const dy = (k.position.y + 0.4) - e.pos.y;
        if (dx * dx + dz * dz > r * r || Math.abs(dy) > 1.9) continue;
        if (finite(k.starTimer) > 0) {
          // starred karts smash items
          e.dead = true;
          bus.emit('item:explode', { position: e.pos.clone(), radius: 1.4, kind: 'small' });
          break;
        }
        if (e.type === 'jaca') {
          if (this._hitKart(k, 'spin', 'jaca', e.owner) || finite(k.invulnTimer) <= 0) e.dead = true;
          else continue; // invulnerable karts pass over jacas
        } else {
          this._hitKart(k, 'tumble', e.type, e.owner);
          this._kill(e, true);
        }
        break;
      }
      if (e.dead) continue;
      // shells vs other items
      if (e.type === 'jaca') continue;
      for (let j = 0; j < ents.length; j++) {
        if (j === i) continue;
        const o = ents[j];
        if (o.dead) continue;
        if (o.type === 'jaca' && o.flying) continue;
        if (e.age < 0.1 && o.owner === e.owner && o.type !== 'jaca') continue;
        const r = e.radius + o.radius;
        const dx = o.pos.x - e.pos.x, dz = o.pos.z - e.pos.z, dy = o.pos.y - e.pos.y;
        if (dx * dx + dz * dz < r * r && Math.abs(dy) < 1.5) {
          this._kill(e, true);
          o.dead = true;
          break;
        }
      }
    }
  }
}
