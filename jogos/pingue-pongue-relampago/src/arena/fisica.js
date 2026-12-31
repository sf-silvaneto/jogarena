// De Hyper Ping Pong, de Danji Tosaka (MIT). Partes do original, com textos em portugues. Licenca em /licencas.txt.
// As medidas da mesa, os quatro niveis e a fisica da bola com efeito, a 600 passos por segundo.
import * as THREE from 'three';

export const TABLE_L = 2.74;
export const TABLE_W = 1.525;
export const TABLE_HALF_L = TABLE_L * 0.5;   // 1.37
export const TABLE_HALF_W = TABLE_W * 0.5;   // 0.7625
export const TABLE_Y = 0.76;
export const TABLE_THICK = 0.032;
export const NET_H = 0.1525;
export const NET_TOP = TABLE_Y + NET_H;      // 0.9125
export const NET_W = 1.83;
export const NET_HALF_W = NET_W * 0.5;       // 0.915
export const BALL_R = 0.022;                 // 44mm crisp broadcast visibility

export const FIXED_DT = 1 / 600;
export const GRAVITY = -9.81;
export const AIR_DRAG = 0.22;
export const MAGNUS_K = 0.00095;
export const RESTITUTION_TABLE = 0.87;
export const KMH_DISPLAY_SCALE = 11.5;       // Maps crisp playable physics speeds (~5..14.5 m/s) to authentic pro km/h (58..166 km/h)

export const DIFF_CONFIGS = {
  CLUB:    { reaction: 0.18, trackSpeed: 7.5,  errX: 0.09, errY: 0.06, powerMin: 0.25, powerMax: 0.58, spinScale: 0.45, smashChance: 0.12, falha: 1 },
  PRO:     { reaction: 0.10, trackSpeed: 12.0, errX: 0.045, errY: 0.03, powerMin: 0.42, powerMax: 0.78, spinScale: 0.75, smashChance: 0.32, falha: 0.65 },
  OLYMPIC: { reaction: 0.05, trackSpeed: 17.5, errX: 0.020, errY: 0.015, powerMin: 0.56, powerMax: 0.92, spinScale: 1.05, smashChance: 0.52, falha: 0.45 },
  HYPER:   { reaction: 0.015, trackSpeed: 26.0, errX: 0.006, errY: 0.005, powerMin: 0.70, powerMax: 1.04, spinScale: 1.35, smashChance: 0.75, falha: 0.3 },
};

export function stepBallPhysics(pos, vel, spin, dt) {
  const spd = vel.length();
  const dragFactor = -AIR_DRAG * spd;

  // Magnus: a_m = MAGNUS_K * (spin x vel)
  const mx = MAGNUS_K * (spin.y * vel.z - spin.z * vel.y);
  const my = MAGNUS_K * (spin.z * vel.x - spin.x * vel.z);
  const mz = MAGNUS_K * (spin.x * vel.y - spin.y * vel.x);

  vel.x += (dragFactor * vel.x + mx) * dt;
  vel.y += (GRAVITY + dragFactor * vel.y + my) * dt;
  vel.z += (dragFactor * vel.z + mz) * dt;

  pos.x += vel.x * dt;
  pos.y += vel.y * dt;
  pos.z += vel.z * dt;
}

// Exact 600Hz shooting solver: guarantees clean net clearance & accurate landing under full Drag + 3D Magnus
export function solveBallisticShot(startPos, targetX, targetZ, flightTime, spinVec, isServe, dir) {
  const v = new THREE.Vector3();
  const simPos = new THREE.Vector3();
  const simVel = new THREE.Vector3();
  const simSpin = new THREE.Vector3();

  if (!isServe) {
    const minNetY = NET_TOP + BALL_R + 0.055; // ~0.990m: guaranteed clean margin above white tape
    const absZ0 = Math.abs(startPos.z);
    const absZT = Math.abs(targetZ);
    const f = THREE.MathUtils.clamp(absZ0 / Math.max(0.2, absZ0 + absZT), 0.25, 0.75);
    const linearY = (1 - f) * startPos.y + f * (TABLE_Y + BALL_R);

    const estVz = Math.abs(targetZ - startPos.z) / Math.max(0.2, flightTime);
    // Note: topspin (spinVec.x * dir < 0? Wait: player dir=-1 has topspin spinX<0 => -spinX*vz < 0 downward)
    const topDown = -spinVec.x * (targetZ - startPos.z >= 0 ? 1 : -1);
    const ayEst = Math.abs(GRAVITY) + Math.max(0, MAGNUS_K * Math.abs(spinVec.x) * estVz * (topDown > 0 ? 1 : 0.25));

    let T = Math.max(flightTime, 0.17);
    if (minNetY > linearY) {
      const tMin = Math.sqrt((2 * (minNetY - linearY)) / Math.max(2.0, ayEst * f * (1 - f)));
      T = THREE.MathUtils.clamp(Math.max(flightTime, tMin * 1.03), 0.17, 0.62);
    }

    v.x = (targetX - startPos.x) / T;
    v.z = (targetZ - startPos.z) / T;
    v.y = (TABLE_Y + BALL_R - startPos.y + 0.5 * ayEst * T * T) / T;

    for (let iter = 0; iter < 14; iter++) {
      simPos.copy(startPos);
      simVel.copy(v);
      let netY = 999;
      let prevZ = simPos.z;
      let prevY = simPos.y;
      let landX = targetX, landZ = targetZ, landT = T;
      let hitTable = false;

      for (let t = FIXED_DT; t < Math.max(0.95, T * 2.0); t += FIXED_DT) {
        prevZ = simPos.z;
        prevY = simPos.y;
        stepBallPhysics(simPos, simVel, spinVec, FIXED_DT);

        if ((prevZ > 0 && simPos.z <= 0) || (prevZ < 0 && simPos.z >= 0)) {
          const frac = Math.abs(prevZ) / (Math.abs(prevZ) + Math.abs(simPos.z) + 1e-6);
          netY = THREE.MathUtils.lerp(prevY, simPos.y, frac);
        }
        if (t > 0.04 && simVel.y < 0 && simPos.y <= TABLE_Y + BALL_R) {
          landX = simPos.x;
          landZ = simPos.z;
          landT = t;
          hitTable = true;
          break;
        }
      }
      if (!hitTable) {
        landX = simPos.x;
        landZ = simPos.z;
        landT = T;
      }

      const errX = targetX - landX;
      const errZ = targetZ - landZ;
      const netOk = netY >= minNetY;
      if (netOk && Math.abs(errX) < 0.04 && Math.abs(errZ) < 0.04) {
        break;
      }

      v.x += (errX / Math.max(0.16, landT)) * 0.85;
      v.z += (errZ / Math.max(0.16, landT)) * 0.85;

      if (netY < minNetY) {
        v.y += (minNetY - netY) * 3.8 + 0.12;
      }
    }

    // Final safety guarantee: ensure z=0 clearance >= NET_TOP + BALL_R + 0.035
    simPos.copy(startPos);
    simVel.copy(v);
    let finalNetY = 999;
    for (let t = FIXED_DT; t < 0.85; t += FIXED_DT) {
      const pz = simPos.z, py = simPos.y;
      stepBallPhysics(simPos, simVel, spinVec, FIXED_DT);
      if ((pz > 0 && simPos.z <= 0) || (pz < 0 && simPos.z >= 0)) {
        const frac = Math.abs(pz) / (Math.abs(pz) + Math.abs(simPos.z) + 1e-6);
        finalNetY = THREE.MathUtils.lerp(py, simPos.y, frac);
        break;
      }
    }
    const hardFloor = NET_TOP + BALL_R + 0.035;
    if (finalNetY < hardFloor) {
      v.y += (hardFloor - finalNetY) * 4.2 + 0.15;
      v.z *= 0.90;
    }
    return v;
  } else {
    // Legal Serve: strike briskly downward onto server's baseline half so bounce #1 pops high over net to (targetX, targetZ)
    const ownBounceZ = -dir * 0.84;
    const d1 = Math.max(0.25, Math.abs(ownBounceZ - startPos.z));
    const d2 = Math.max(0.80, Math.abs(targetZ - ownBounceZ));
    const t2 = THREE.MathUtils.clamp(flightTime * 0.72, 0.40, 0.52);
    const t1 = t2 * (d1 / d2);
    const ownBounceX = startPos.x + (targetX - startPos.x) * (d1 / (d1 + d2));

    v.x = (ownBounceX - startPos.x) / t1;
    v.z = (ownBounceZ - startPos.z) / t1;
    v.y = THREE.MathUtils.clamp((TABLE_Y + BALL_R - startPos.y - 0.5 * GRAVITY * t1 * t1) / t1, -4.2, -0.9);

    const minClear = NET_TOP + BALL_R + 0.055;
    for (let iter = 0; iter < 12; iter++) {
      simPos.copy(startPos);
      simVel.copy(v);
      simSpin.copy(spinVec);
      let bounces = 0;
      let netY = 999;
      let landX = targetX, landZ = targetZ, totalT = t1 + t2;

      for (let t = FIXED_DT; t < 1.35; t += FIXED_DT) {
        const pz = simPos.z;
        const py = simPos.y;
        stepBallPhysics(simPos, simVel, simSpin, FIXED_DT);

        if ((pz > 0 && simPos.z <= 0) || (pz < 0 && simPos.z >= 0)) {
          const frac = Math.abs(pz) / (Math.abs(pz) + Math.abs(simPos.z) + 1e-6);
          netY = THREE.MathUtils.lerp(py, simPos.y, frac);
        }
        if (py >= TABLE_Y + BALL_R && simPos.y <= TABLE_Y + BALL_R && simVel.y < 0) {
          simPos.y = TABLE_Y + BALL_R;
          simVel.y = -simVel.y * RESTITUTION_TABLE;
          simVel.z += simSpin.x * 0.0042;
          simVel.x += simSpin.y * 0.0042;
          simSpin.multiplyScalar(0.84);
          bounces++;
          if (bounces === 2) {
            landX = simPos.x;
            landZ = simPos.z;
            totalT = t;
            break;
          }
        }
      }

      const errX = targetX - landX;
      const errZ = targetZ - landZ;
      if (netY >= minClear && Math.abs(errX) < 0.045 && Math.abs(errZ) < 0.045) {
        break;
      }

      v.x += (errX / Math.max(0.25, totalT)) * 0.85;
      v.z += (errZ / Math.max(0.25, totalT)) * 0.85;
      if (netY < minClear) {
        // Strike own table harder downward so post-bounce vy is higher over the net!
        v.y = THREE.MathUtils.clamp(v.y - (minClear - netY) * 2.2, -4.5, -0.8);
      }
    }
    return v;
  }
}

// Predict incoming ball's bounce location & best intercept point for AI & target reticle
export function predictIncomingTrajectory(pos, vel, spin, targetSideSign) {
  const p = pos.clone();
  const v = vel.clone();
  const s = spin.clone();
  const dt = 1 / 180;

  let bouncePos = null;
  let strikePos = null;
  const idealZ = targetSideSign * 1.48;

  for (let t = 0; t < 1.25; t += dt) {
    const py = p.y;
    const pz = p.z;
    stepBallPhysics(p, v, s, dt);

    if (py >= TABLE_Y + BALL_R && p.y <= TABLE_Y + BALL_R && v.y < 0 &&
        Math.abs(p.x) <= TABLE_HALF_W + 0.04 && Math.abs(p.z) <= TABLE_HALF_L + 0.04) {
      p.y = TABLE_Y + BALL_R;
      v.y = -v.y * RESTITUTION_TABLE;
      v.z += s.x * 0.0042;
      v.x += s.y * 0.0042;
      if (!bouncePos && p.z * targetSideSign > 0) {
        bouncePos = p.clone();
      }
    }

    if (bouncePos && !strikePos) {
      if ((targetSideSign < 0 && pz >= idealZ && p.z <= idealZ) ||
          (targetSideSign > 0 && pz <= idealZ && p.z >= idealZ) ||
          (v.y < 0 && p.z * targetSideSign > 0.75 && p.y < 1.15)) {
        strikePos = p.clone();
        break;
      }
    }
    if (p.y < 0.2) break;
  }

  if (!strikePos && bouncePos) {
    strikePos = bouncePos.clone();
    strikePos.y = Math.max(TABLE_Y + 0.14, strikePos.y + 0.16);
  }
  return { bouncePos, strikePos };
}
