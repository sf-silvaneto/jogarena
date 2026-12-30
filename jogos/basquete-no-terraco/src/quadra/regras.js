// As regras de Sunset Hoops (GPTGames), Copyright (c) 2023 Tobias Müller, licenca MIT: a fisica da bola, os tres arremessos, os lugares, o vento e os pontos.
// E a conta do original, sem mudanca. A mesma semente da os mesmos arremessos: mudar aqui muda a partida de todos.
export const Hoops = (() => {
  const R = 0.119,
    rim = 0.235,
    step = 1 / 240,
    G = 9.81,
    T = 1.24;
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  function random(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function rack(seed) {
    const next = random(seed);
    return (n, round) => {
      const x =
        n === 0 ? 1.62 : (next() > 0.5 ? 1 : -1) * (0.58 + next() * 1.92);
      const depth = n === 0 ? 4 : 3.6 + next() * (1.15 + 0.42 * round);
      const wind = round
        ? (next() > 0.5 ? 1 : -1) * (0.16 + next() * 0.22) * round
        : 0;
      return {
        x,
        depth,
        wind,
        round,
        center: 0.48 + (depth - 3.6) * 0.17,
      };
    };
  }
  // Project the starting ball and rim through the resting WebGL camera.
  // Screen distances use viewport height so mouse and touch have the same gain.
  function view(s) {
    const ratio = s.x / s.depth,
      d = 1.19 / Math.hypot(1, ratio);
    const eye = [s.x + ratio * d - 0.109 * s.x, 2.45, s.depth + d];
    const target = [0.28 * s.x, 2.45, 0];
    const yaw = Math.atan2(eye[0] - target[0], eye[2]);
    const cos = Math.cos(yaw),
      sin = Math.sin(yaw);
    function project(x, y, z) {
      const dx = x - eye[0],
        dz = z - eye[2];
      const scale = 0.84 / (-dx * sin - dz * cos);
      return {
        x: (dx * cos - dz * sin) * scale,
        y: (eye[1] - y) * scale,
        scale,
      };
    }
    return {
      eye,
      target,
      ball: project(s.x, 2.05, s.depth),
      rim: project(0, 3.05, 0),
      glass: project(0, 3.32, -0.4),
      sin,
      cos,
    };
  }
  // Invert the resting camera projection on the plane through the ball.
  function held(s, dx, dy) {
    const { ball, cos, sin } = view(s);
    return [
      s.x + (dx * cos) / ball.scale,
      2.05 - dy / ball.scale,
      s.depth - (dx * sin) / ball.scale,
    ];
  }
  // A: use travel per second and the direction of the stroke, not its endpoint.
  // Ignore the initial wait before motion. Cap outliers from coalesced events.
  function flick(s, dx, up, seconds, position, bend = 0) {
    const { rim, ball } = view(s);
    const slope = (rim.x - ball.x) / (ball.y - rim.y);
    const speed = up / Math.max(0.038, seconds);
    const target = 1.38 * Math.sqrt(s.depth / 4);
    const boost = clamp(
      0.19 * Math.log(Math.max(0.01, speed) / target),
      -0.38,
      0.34,
    );
    const aim = -s.x + clamp((dx / up - slope) * 1.12, -2, 2);
    const b = launch(
      s,
      aim,
      s.center + boost,
      Math.sign(bend) * clamp((Math.abs(bend) - 0.018) * 4, 0, 0.32),
    );
    // Keep the release point continuous. Compensate for the displaced hand
    // over one nominal flight, leaving speed, direction and wind in play.
    b.vx += (b.x - position[0]) / T;
    b.vy += (b.y - position[1]) / T;
    b.vz += (b.z - position[2]) / T;
    [b.x, b.y, b.z] = position;
    return b;
  }
  // B: the pull vector controls spring tension. Simulate a separate probe to
  // show the descending arc and its crossing of the hoop plane, including wind.
  function sling(s, dx, down) {
    const aim = -s.x * 0.66 - clamp(dx * 7, -2, 2);
    const force = clamp(
      (down - 0.105) * 2.65 - 0.035 * (s.depth - 4),
      -0.34,
      0.38,
    );
    const b = launch(s, aim, s.center + force);
    const x = clamp(dx, -0.2, 0.2) * 0.44,
      drop = Math.min(0.12, down) * 0.85;
    b.x += x;
    b.y -= drop;
    b.vx -= x / T;
    b.vy += drop / T;
    return b;
  }
  // C: a single jump, with lift transferred to the release. The aiming assist
  // accounts for the sideways drift. Release before or after the apex to miss.
  function apex(s) {
    return 0.51 + (s.depth - 4) * 0.085;
  }
  function rise(t) {
    return 0.43 * Math.sin((Math.PI / 2) * clamp(t, 0, 2)) ** 2;
  }
  function jump(s, t) {
    const error = t - 1;
    const b = launch(s, -s.x - (s.wind * T ** 2) / 2, s.center);
    const lift = rise(t);
    b.y += lift;
    b.vy += -lift / T - error * 1.14;
    b.vz += error * 0.5;
    return b;
  }
  // Metres. The hoop is centred at (0,3.05,0), positive z faces the player.
  function launch(spot, aim, power, side = 0) {
    const { x, depth, wind, center } = spot;
    const boost = power - center;
    return {
      x,
      y: 2.05,
      z: depth,
      vx: aim / T,
      vy: 1 / T + (G * T) / 2 + boost * 2.35,
      vz: -depth / T - boost * 1.55,
      wind,
      side,
      spin: 11,
      board: 0,
      iron: 0,
      made: false,
      time: 0,
    };
  }
  function tick(b) {
    const previous = b.y;
    b.time += step;
    b.vx += (b.wind + b.side) * step;
    b.vy -= G * step;
    b.x += b.vx * step;
    b.y += b.vy * step;
    b.z += b.vz * step;
    let sound = "";
    if (
      b.z < -0.4 + R &&
      b.vz < 0 &&
      Math.abs(b.x) < 0.9 &&
      b.y > 2.89 &&
      b.y < 3.99 &&
      b.z > -0.4
    ) {
      b.impact = -b.vz;
      b.z = -0.4 + R;
      b.vz *= -0.71;
      b.vy = b.vy * 0.94 - b.spin * 0.038;
      b.vx *= 0.93;
      b.spin *= 0.52;
      b.side *= 0.52;
      b.board++;
      sound = "board";
    }
    // Contact normal to the nearest point of the circular tube.
    const radial = Math.hypot(b.x, b.z);
    const gap = radial - rim,
      h = b.y - 3.05,
      len = Math.hypot(gap, h);
    if (len < R + 0.011 && len > 1e-8 && radial > 0) {
      const nx = ((gap / len) * b.x) / radial,
        nz = ((gap / len) * b.z) / radial,
        ny = h / len;
      const inward = b.vx * nx + b.vy * ny + b.vz * nz;
      const correction = R + 0.011 - len;
      b.x += nx * correction;
      b.y += ny * correction;
      b.z += nz * correction;
      if (inward < 0) {
        const impulse = -1.63 * inward;
        b.vx += impulse * nx;
        b.vy += impulse * ny;
        b.vz += impulse * nz;
        const friction = clamp(
          (b.vz * ny - b.vy * nz + b.spin * R) * 0.13,
          -impulse * 0.16,
          impulse * 0.16,
        );
        b.vz -= ny * friction;
        b.vy += nz * friction;
        b.spin -= (friction * 2) / R;
        if (inward < -0.08) {
          b.impact = -inward;
          b.iron++;
          sound = "iron";
        }
      }
    }
    if (
      !b.made &&
      previous >= 3.05 &&
      b.y < 3.05 &&
      Math.hypot(b.x, b.z) < rim - R
    ) {
      b.made = true;
      b.kind = b.board ? "Bank" : b.iron ? "Rim in" : "Swish";
      sound = "net";
    }
    if (b.made && b.y > 2.52 && b.y < 3.05) {
      b.vx -= step * (b.x * 145 + 18 * b.vx);
      b.vz -= step * (b.z * 145 + 18 * b.vz);
      b.vy *= Math.exp(-5 * step);
    }
    if (b.y < R) {
      b.impact = -b.vy;
      b.y = R;
      b.vy = Math.abs(b.vy) * 0.66;
      b.vx *= 0.8;
      b.vz *= 0.8;
      b.ground = true;
      sound = "floor";
    }
    return sound;
  }
  function reward(kind, run, round) {
    return (
      (kind === "Bank" ? 4 : kind === "Swish" ? 3 : 2) +
      (run >= 3 ? 1 : 0) +
      (round === 2 ? 1 : 0)
    );
  }
  return {
    launch,
    view,
    held,
    flick,
    sling,
    jump,
    apex,
    rise,
    tick,
    step,
    random,
    rack,
    reward,
    clamp,
    T,
    R,
  };
})();
