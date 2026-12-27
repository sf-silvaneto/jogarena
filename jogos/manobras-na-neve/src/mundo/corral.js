import { FINISH } from './terrain.js';

// Footprint of the padded rails, arch, spectators and buildings. Coordinates
// match the corral in venue.js. The sign points back toward unoccupied snow.
export function barrierSide(x, d) {
  const q = d - FINISH, a = Math.abs(x);
  if (q < -24.9 || q > 41 || a > 31) return 0;
  const side = x < 0 ? -1 : 1;
  if (q < -24) {
    // Round off the first pole. A traverse into the arch can graze the
    // corner of the bounding box while still clearing the pole itself.
    if ((a - 27.5) ** 2 + (q + 24) ** 2 > .9 ** 2) return 0;
    return a < 27.5 ? -side : side;
  }
  let inner, outer;
  if (q < 0) {
    inner = Math.max(12.85, Math.min(14.43 - .503 * q, 12 - .8 * q));
    outer = Math.min(28.4 + (q + 24), Math.max(18.7, 17.7 - .5 * q));
  } else {
    // Allow for the camera operator inside the left rail and the officials
    // at the back. The far side fans out past the tents and judges' steps.
    inner = Math.min(Math.max(8.55, 12.85 - .25 * q), Math.max(0, 4.2 + 1.5 * (34 - q)));
    outer = Math.max(18.7, Math.min(23.4, 5.1 + .9 * q));
  }
  if (a < inner || a > outer) return 0;
  return a < (inner + outer) * .5 ? -side : side;
}

function stoppingPath(s, beyond) {
  // Approximate the last metres of a hockey stop. Before the finish only
  // look up to the line itself, so a central approach stays in play.
  const coast = Math.min(.89, .095 + s.speed / 43);
  const t = beyond ? coast : Math.min(coast, Math.max(0, FINISH - s.d) / Math.max(.01, s.vd));
  // A fast skier can cross the entire rail in this distance. Use the
  // first contact so the stop always turns back toward the approach.
  const steps = Math.ceil(t * s.speed);
  for (let i = 1; i <= steps; i++) {
    const at = t * i / steps;
    const side = barrierSide(s.x + at * s.vx, s.d + at * s.vd);
    if (side) return side;
  }
  return 0;
}

// Contact with the padding absorbs horizontal momentum without snapping
// position or yaw. A jump into it must still come down under gravity.
export function checkCorral(s, input, dt) {
  if (s.d < FINISH - 32 || s.d > FINISH + 41) return 0;
  const side = barrierSide(s.x, s.d);
  if (side && (s.height <= 2.1 || Math.abs(s.d - FINISH) <= 2)) {
    if (s.speed > 4) {
      s.spray = 1;
      s.compression = Math.max(.4, s.compression);
    }
    // Limit penetration at high speed without correcting position.
    const keep = 1 - Math.min(.72, Math.max(45, 2 * s.speed) * dt);
    s.vx *= keep;
    s.vd *= keep;
    if (s.grounded) s.vy *= keep;
    s.speed = Math.hypot(s.vx, s.vd, s.vy);
    s._probeGap = 0;
  }
  // The padding also catches a tumbling rider after a failed landing.
  // A tumble can never award a finish while it comes to rest.
  if (s.crashed || !s.grounded) return 0;
  if (side || input.steer || input.brake || input.jump ||
      Math.abs(s.edge) > .1 || s.brake > .1 || s.crouch > .1) return side;
  return stoppingPath(s, false);
}

// Called only after judging ends. The turn is recorded as ordinary input.
export function brakeSide(s) {
  return barrierSide(s.x, s.d) || stoppingPath(s, true);
}
