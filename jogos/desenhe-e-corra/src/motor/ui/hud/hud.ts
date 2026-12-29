import type { CarRace, CarView, PathSample, RaceEvent, RacePhase, Track } from '../../contracts';
import { CueIcon, h, loadFonts } from './dom';
import { fitLine, worldFit, type Fit } from './drawing';
import { fmtGap, fmtLap, safeColour } from './format';
import { Coach, MessageQueue, type Msg, type Tone } from './messages';
import { INK } from './pencil';

/** What the HUD reads each frame. `Race` from src/race satisfies it as it is. */
export interface HudSource { phase: RacePhase; time: number; state: readonly CarRace[]; views: readonly CarView[] }
export type HudMode = 'full' | 'minimal' | 'off';
export interface Challenge { ms: number; path?: readonly Pick<PathSample, 't' | 's' | 'x' | 'z'>[] }
export interface HudOptions {
  track: Track; laps: number; playerId: number;
  challenge?: Challenge | null;                       // lap from an incoming link; adds a "To beat" row
  device?: () => 'keys' | 'pad' | 'touch';            // wording of the "return to the track" hint
  shiftRpm?: number;                                  // last three rev segments turn red here
  /** A meta da partida, ja escrita, e os pontos ate agora. */
  meta?: string; pontos?: () => number;
}
export interface Hud {
  readonly root: HTMLElement; readonly mode: HudMode;
  update(src: HudSource, dt: number): void;           // every rendered frame, after race.step
  event(e: RaceEvent): void;                          // every race event, once
  message(text: string, tone?: Tone): void;
  setMode(m: HudMode): void; cycle(): HudMode;        // H key
  setVisible(on: boolean): void;                      // slides the slips in or out; starts hidden
  dispose(): void;
}

const ROW = 32, INTS = Array.from({ length: 500 }, (_, i) => String(i));
const STEERED = 'desenhe-e-corra.virou', knowsSteering = () => { try { return localStorage.getItem(STEERED) === '1'; } catch { return false; } };   // asked once per visitor, not once per race

/** Writes textContent only when the string changes. */
class Text { private v = ''; constructor(readonly el: HTMLElement) {} set(s: string) { if (s !== this.v) this.el.textContent = this.v = s; } }

interface Row { el: HTMLElement; pos: Text; gap: Text; idx: number; shown: boolean }

export function createHud(parent: HTMLElement, opts: HudOptions): Hud {
  const { track, laps, playerId } = opts, shiftRpm = opts.shiftRpm ?? 11600;
  const root = h('div', 'pph over-3d is-hidden'); root.dataset.mode = 'full';
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const compactMq = matchMedia('(max-height: 479px), (max-width: 899px), (pointer: coarse)');
  let compact = compactMq.matches, mode: HudMode = 'full', shown = false;

  // ---- running order: your place first, then who is just ahead and just behind
  const posBig = new Text(h('b', 'pph-place')), posOf = new Text(h('span', 'pph-k')), lapText = new Text(h('span', 'pph-lapno')), list = h('div', 'pph-rows');
  const order = h('section', 'pph-order slip', h('header', '', posBig.el, h('div', '', lapText.el, posOf.el)), list); order.setAttribute('aria-label', 'Classificação');
  const rows = new Map<number, Row>(); let sorted: CarRace[] = [];
  const makeRow = (c: CarRace): Row => {
    const bar = h('i', 'pph-bar'); if (!c.isPlayer) bar.style.background = safeColour(c.colour);
    const pos = new Text(h('b', 'pph-pos')), gap = new Text(h('span', 'pph-gap'));
    const el = h('div', 'pph-row' + (c.isPlayer ? ' is-you' : ''), pos.el, bar, h('span', 'pph-code', c.code), gap.el);
    list.append(el); const r: Row = { el, pos, gap, idx: -1, shown: true }; rows.set(c.id, r); return r;
  };
  // ---- lap slip
  const cur = new Text(h('div', 'pph-cur')), best = new Text(h('span', '')), delta = new Text(h('span', 'pph-delta')), pts = new Text(h('span', ''));
  const line = (k: string, ...v: HTMLElement[]) => h('div', 'pph-line', h('span', 'pph-k', k), ...v);
  const bestRow = line('Melhor', delta.el, best.el), ptsRow = line('Pontos', pts.el), beatRow = line('Meta', h('span', '', opts.meta ?? '')); bestRow.hidden = true; ptsRow.hidden = !opts.pontos; beatRow.hidden = !opts.meta; ptsRow.classList.add('pph-pts'); beatRow.classList.add('pph-goal');
  const lapSlip = h('section', 'pph-lap slip', cur.el, ptsRow, beatRow, bestRow);
  lapSlip.setAttribute('aria-label', 'Tempos de volta');
  // time at distance on the challenge lap, every 10 m
  const ref = refTable(opts.challenge, track.length);

  // ---- map
  const mapBase = h('canvas'), mapDots = h('canvas'), map = h('section', 'pph-map slip', mapBase, mapDots);
  map.setAttribute('aria-label', 'Mapa da pista'); let mapFit: Fit = { k: 1, ox: 0, oy: 0 }, mg: CanvasRenderingContext2D, mu = 1;
  function layoutMap() {
    const long = compact ? 92 : 168, pad = compact ? 8 : 12, xs = track.sheetLine.map(p => p[0]), ys = track.sheetLine.map(p => p[1]);
    const w0 = Math.max(...xs) - Math.min(...xs), h0 = Math.max(...ys) - Math.min(...ys), k = (long - 2 * pad) / Math.max(w0, h0);
    // never a sliver: the short side keeps at least 40% of the long one
    const W = Math.round(Math.max(long * .4, w0 * k + 2 * pad)), H = Math.round(Math.max(long * .4, h0 * k + 2 * pad));
    for (const c of [mapBase, mapDots]) { c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px'; }
    map.style.width = W + 'px'; map.style.height = H + 'px';
    const g = mapBase.getContext('2d')!;
    const f = fitLine(track.sheetLine, { x: pad * dpr, y: pad * dpr, w: (W - 2 * pad) * dpr, h: (H - 2 * pad) * dpr });
    // a light line with a dark edge: reads over sky, grass and asphalt without a panel behind it
    g.lineJoin = g.lineCap = 'round'; g.beginPath(); track.sheetLine.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * f.k + f.ox, y * f.k + f.oy)); g.closePath();
    for (const [w, c] of [[6, 'rgb(14 16 20 / .55)'], [3, '#fff']] as const) { g.lineWidth = w * dpr; g.strokeStyle = c; g.stroke(); }
    mapFit = worldFit(track.sheet, f);
    const x = track.x[0] * mapFit.k + mapFit.ox, y = track.z[0] * mapFit.k + mapFit.oy, L = 7 * dpr;
    g.strokeStyle = '#fff'; g.lineWidth = 2 * dpr; g.beginPath(); g.moveTo(x + track.tz[0] * L, y - track.tx[0] * L); g.lineTo(x - track.tz[0] * L, y + track.tx[0] * L); g.stroke();
    mg = mapDots.getContext('2d')!; mu = dpr;
  }
  const TAU = Math.PI * 2;
  let colours: string[] = [];
  function drawDots(src: HudSource) {
    const g = mg, v = src.views; g.clearRect(0, 0, mapDots.width, mapDots.height);
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < v.length; i++) {
      const c = v[i]; if (c.isPlayer !== (pass === 1)) continue;
      const x = c.pos.x * mapFit.k + mapFit.ox, y = c.pos.z * mapFit.k + mapFit.oy, r = (pass ? 5.5 : 3) * mu * (compact ? .8 : 1);
      g.fillStyle = pass ? '#fff' : 'rgb(14 16 20 / .8)'; g.beginPath(); g.arc(x, y, r + 1.5 * mu, 0, TAU); g.fill();
      g.fillStyle = pass ? INK.red : colours[c.id] ?? INK.graphite2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
  }

  // ---- speed: numbers are text, the rev strip is one small canvas
  const speed = new Text(h('b', 'pph-kmh')), gear = new Text(h('b', 'pph-gear')), dial = h('canvas', 'pph-dial');
  const speedSlip = h('section', 'pph-speed slip', dial, h('div', 'pph-nums', gear.el, speed.el, h('span', 'pph-k', 'km/h')));
  speedSlip.setAttribute('aria-label', 'Velocidade');
  let dg: CanvasRenderingContext2D, dw = 0, lit = -1;
  function layoutDial() {
    dw = (compact ? 120 : 176) * dpr; dial.width = dw; dial.height = 6 * dpr; dg = dial.getContext('2d')!; lit = -1;
  }
  function drawDial(v: CarView) {
    const red = v.rpm >= shiftRpm ? 1 : 0, n = Math.max(0, Math.min(9, Math.floor((v.rpm - 6500) / (shiftRpm - 6500) * 9.999))), l = red ? 12 : n;
    if (l !== lit) {
      lit = l; const g = dg, gap = 2 * dpr, w = (dw - 11 * gap) / 12; g.clearRect(0, 0, dw, 6 * dpr);
      for (let i = 0; i < 12; i++) { g.globalAlpha = i < l ? 1 : .28; g.fillStyle = red ? '#ff5148' : '#fff'; g.fillRect(i * (w + gap), 0, w, 6 * dpr); }
      g.globalAlpha = 1;
    }
  }

  // ---- messages, announcements, portrait prompt
  const mq = new MessageQueue(), msgText = h('span', ''), msgIcon = new CueIcon(18), msg = h('div', 'pph-msg slip', msgIcon.el, msgText); let onMsg: Msg | null = null;
  msg.dataset.tone = 'plain';
  const live = h('div', 'sr-only'); live.setAttribute('aria-live', 'polite'); let say = '', sayT = 0;

  const clip = h('div', 'pph-slips', order, map, lapSlip, speedSlip);
  root.append(clip, msg, live); parent.append(root);
  layoutMap(); layoutDial(); loadFonts();

  const onCompact = () => { compact = compactMq.matches; root.classList.toggle('is-compact', compact); layoutMap(); layoutDial(); tText = 1; };
  compactMq.addEventListener('change', onCompact);
  root.classList.toggle('is-compact', compact);

  let tText = 1, tSpeed = 1, tDelta = 1, lastPos = 0; const coach = new Coach(knowsSteering());
  const byPos = (a: CarRace, b: CarRace) => a.pos - b.pos;

  function updateTiming(src: HudSource) {
    const st = src.state;
    if (sorted.length !== st.length) { sorted = st.slice(); colours = []; for (const c of st) { colours[c.id] = c.isPlayer ? INK.red : safeColour(c.colour); if (!rows.has(c.id)) makeRow(c); } }
    sorted.sort(byPos);
    const running = src.phase === 'racing' || src.phase === 'finished', n = sorted.length;
    let me = 0; for (let i = 0; i < n; i++) if (sorted[i].id === playerId) me = i;
    const p = sorted[me]; if (!p) return;
    const visible = Math.min(3, n), first = Math.max(0, Math.min(me - 1, n - visible));
    for (let i = 0; i < n; i++) {
      const c = sorted[i], r = rows.get(c.id)!, slot = i - first, on = slot >= 0 && slot < visible;
      if (r.idx !== slot) { r.el.style.transform = `translateY(${Math.max(-1, Math.min(visible, slot)) * ROW}px)`; r.idx = slot; }
      if (r.shown !== on) { r.el.style.opacity = on ? '' : '0'; r.shown = on; }
      r.pos.set(INTS[i + 1]);
      r.gap.set(!running || i === me ? '' : fmtGap(c.gap - p.gap, 1));
    }
    list.style.height !== visible * ROW + 'px' && (list.style.height = visible * ROW + 'px');
    lapText.set(`Volta ${Math.max(1, Math.min(laps, p.lap))}/${laps}`);
    posBig.set((me + 1) + 'º'); posOf.set('de ' + n);
    cur.set(running && !p.finished ? fmtLap(Math.max(.001, p.lapTime)) : p.finished ? fmtLap(p.lastLap) : '0:00,000');
    bestRow.hidden = !(p.bestLap > 0 && isFinite(p.bestLap)); if (!bestRow.hidden) best.set(fmtLap(p.bestLap));
    if (running && src.time > 3 && me + 1 !== lastPos && lastPos) say = `Você está em ${me + 1}º lugar.`;
    lastPos = me + 1; if (opts.pontos) pts.set(opts.pontos().toLocaleString('pt-BR'));
  }

  const api: Hud = {
    root, get mode() { return mode; },
    update(src, dt) {
      const v = src.views[playerId] ?? src.views[0]; tText += dt; tSpeed += dt; tDelta += dt;
      if (mode !== 'off' && shown) {
        if (tText >= .1) { tText = 0; updateTiming(src); }
        if (v) {
          if (tSpeed >= .05) { tSpeed = 0; speed.set(INTS[Math.min(499, Math.round(Math.abs(v.speed) * 3.6))]); gear.set(v.gear < 0 ? 'R' : v.gear === 0 ? 'N' : INTS[v.gear]); }
          drawDial(v);
        }
        if (mode === 'full') drawDots(src);
      }
      const me = src.state[playerId]?.id === playerId ? src.state[playerId] : src.state.find(c => c.id === playerId);
      if (me && ref && tDelta >= .25) {
        tDelta = 0; const d = src.phase === 'racing' && me.lapTime > 2 && !me.finished ? me.lapTime - ref[Math.max(0, Math.min(ref.length - 1, Math.round(me.s / 10)))] : NaN;
        delta.set(isFinite(d) ? fmtGap(d, 1) : ''); delta.el.dataset.cue = d < 0 ? 'personal' : 'slower';
      }
      // standing hints
      if (me && v) { const knew = coach.steered, text = coach.step(dt, src.phase, src.time, v, me, opts.device?.() ?? 'keys'); mq.hint(text, text === 'Contramão' ? 'flag' : 'plain'); if (!knew && coach.steered) try { localStorage.setItem(STEERED, '1'); } catch { /* private mode: asked again next time */ } }
      const m = shown ? mq.step(dt) : null;
      if (m !== onMsg) {
        onMsg = m;
        if (m) { msgText.textContent = m.text; msg.dataset.tone = m.tone; msgIcon.set(m.tone === 'best' ? 'best' : ''); msg.classList.add('is-on'); } else msg.classList.remove('is-on');
      }
      if ((sayT -= dt) <= 0 && say) { live.textContent = say; say = ''; sayT = 3; }
    },
    event(e) {
      switch (e.t) {
        case 'lap': {
          if (e.car === playerId) {
            cur.el.classList.remove('is-void'); tText = 1; say = e.valid ? `Tempo da volta: ${fmtLap(e.time)}.` : 'Volta anulada.';
            if (e.valid && e.cue === 'best') mq.push('Melhor volta da corrida', 'best');
          } return;
        }
        case 'lastlap': mq.push('Última volta'); return;
        case 'limits': if (e.car === playerId) { cur.el.classList.add('is-void'); mq.push('Saiu da pista: volta anulada', 'loss'); } return;
        case 'jump': if (e.car === playerId) mq.push('Queimou a largada: mais 5 segundos', 'loss'); return;
        case 'finish': if (e.car === playerId) { mq.push(`Você chegou em ${e.pos}º`); say = `Você chegou em ${e.pos}º lugar.`; } return;
        case 'reset': if (e.car === playerId) coach.reset(); return;
      }
    },
    message(text, tone = 'plain') { mq.push(text, tone); },
    setMode(m) { mode = m; root.dataset.mode = m; tText = tSpeed = 1; },
    cycle() {
      api.setMode(mode === 'full' ? 'minimal' : mode === 'minimal' ? 'off' : 'full');
      mq.clear(); mq.push(mode === 'full' ? 'Placar completo' : mode === 'minimal' ? 'Placar pequeno' : 'Placar escondido. Aperte de novo para mostrar.', 'placar'); return mode;
    },
    setVisible(on) { shown = on; tText = tSpeed = 1; root.classList.toggle('is-hidden', !on); if (!on) { mq.clear(); onMsg = null; msg.classList.remove('is-on'); } },
    dispose() { compactMq.removeEventListener('change', onCompact); root.remove(); },
  };
  return api;
}

function refTable(c: Challenge | null | undefined, length: number): Float32Array | null {
  const p = c?.path; if (!p || p.length < 8) return null;
  const n = Math.floor(length / 10) + 1, out = new Float32Array(n), t0 = p[0].t; let j = 0;
  // path s may start just before the line and wrap once
  const base = p[0].s > length * .5 ? length : 0;
  const S = (i: number) => { let s = p[i].s - base; if (i > p.length / 2 && s < length * .25) s += length; return s; };
  for (let i = 0; i < n; i++) {
    const s = i * 10; while (j < p.length - 2 && S(j + 1) < s) j++;
    const a = S(j), b = S(j + 1), u = b > a ? Math.max(0, Math.min(1, (s - a) / (b - a))) : 0;
    out[i] = p[j].t + (p[j + 1].t - p[j].t) * u - t0;
  }
  return out;
}
