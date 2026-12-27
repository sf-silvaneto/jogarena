// O piloto que joga nos testes, nas fotos e no video: mira no rival mais perto, atira quando esta alinhado e desvia do chao.
import { forwardOf } from './batalha/shared/flight.js';
export function criarPiloto(g: any, mundo: any) {
  let alvo: any = null, troca = 0, giro = 0;
  const nada = { aimDx: 0, aimDy: 0, roll: 0, throttleUp: false, throttleDown: false, boost: false, fire: false, breath: false, seeker: false, dodge: 0, ability: false, freeLook: false, scoreboard: false, mapToggle: false, escape: false, stickX: 0, stickY: 0 };
  return (dt = 1 / 30) => {
    const c = { ...nada }, me = g.me, p = g.fs.p; if (!me.alive) return c;
    troca -= dt; giro -= dt;
    if (!alvo?.alive || troca <= 0) { troca = 4; let m = 1e9; for (const e of g.ents.values()) { if (e === me || !e.alive || g.isAlly(e)) continue; const d = e.pos.distanceTo(me.pos); if (d < m) { m = d; alvo = e; } } }
    let d = [0, .1, -1], longe = 1e9;
    if (alvo) { longe = alvo.pos.distanceTo(me.pos); const t = longe / 520; d = [alvo.pos.x + alvo.vel.x * t - p[0], alvo.pos.y + alvo.vel.y * t - p[1], alvo.pos.z + alvo.vel.z * t - p[2]]; }
    const n = Math.hypot(...d) || 1; d = d.map(x => x / n); const f = forwardOf(g.fs.q) as number[]; let sobe = 0;
    for (const x of [40, 90, 150, 230, 330]) { const q = [p[0] + f[0]! * x, p[1] + f[1]! * x, p[2] + f[2]! * x]; if (mundo.solidAt(q, 25)) { sobe = 1.2 - x / 500; break; } }
    let yaw = Math.atan2(-d[0]!, -d[2]!), pitch = Math.asin(Math.max(-1, Math.min(1, d[1]!))); if (sobe) pitch = Math.max(pitch, sobe);
    if (Math.hypot(p[0], p[2]) > 2600) yaw = Math.atan2(p[0], p[2]);
    const dy = Math.atan2(Math.sin(yaw - g.aimYaw), Math.cos(yaw - g.aimYaw)), v = 2.6 * dt;
    c.aimDx = -Math.max(-v, Math.min(v, dy)); c.aimDy = -Math.max(-v, Math.min(v, pitch - g.aimPitch));
    const certo = f[0]! * d[0]! + f[1]! * d[1]! + f[2]! * d[2]!;
    c.fire = !sobe && longe < 620 && certo > .992 && g.heat < 85; c.breath = longe < 90 && certo > .9; c.seeker = g.lock.locked && g.seekerCd <= 0; c.ability = longe < 220 && g.abilCd <= 0;
    c.boost = longe > 700; c.throttleUp = longe > 350; if (g.threats?.six && giro <= 0) { giro = 3; c.dodge = 1; }
    return c;
  };
}
