// Braking help. It works the real pedals, early enough for the corner ahead. It never adds grip, steers, or changes the car.
import type { DriverInput } from '../sim/car';
import type { Loc, Track } from '../contracts';

/** lead: seconds of warning. margin: share of the ideal line's speed. soft: m/s over the target for a full pedal. ease: m/s below it where the throttle starts to close. */
export const HELP = { lead: 0.15, margin: 0.97, soft: 6, ease: 1 };
/** No ritmo Calmo, a ajuda freia mais cedo: quem nunca jogou nao faz a curva pela linha perfeita. */
export const MARGEM_CALMO = 0.9;
/** Edits `input` in place. Returns the pedal it added, 0..1. The player can always brake harder than the help does. */
export function brakeHelp(track: Track, loc: Loc, speed: number, yaw: number, input: DriverInput, margem = HELP.margin): number {
  if (speed < 12 || Math.abs(loc.n) > track.halfW[loc.i] + 2 || Math.cos(yaw - loc.heading) < 0.3) return 0;
  const v = track.lines[0].v, n = track.n, a = loc.s / track.ds, b = a + speed * HELP.lead / track.ds;
  const at = (x: number) => { const i = Math.floor(x), f = x - i; return v[i % n] * (1 - f) + v[(i + 1) % n] * f; };
  const target = Math.min(at(a), at(b)) * margem; if (!(target > 5)) return 0;   // lines not prepared
  const over = speed - target;
  if (over > -HELP.ease) input.throttle = Math.min(input.throttle, Math.max(0, -over / HELP.ease));
  const pedal = Math.min(1, Math.max(0, over / HELP.soft)); if (pedal > input.brake) input.brake = pedal;
  return pedal;
}

/** Ajuda para virar, da Jogarena, so no ritmo Calmo: soma um pouco de volante na direcao da linha boa, e mais perto da beira da pista. Nao dirige sozinha: sem ninguem virando, o carro ainda sai nas curvas fechadas. */
export const GUIA = { perto: .28, beira: .5 };
export function guiar(track: Track, loc: Loc, x: number, z: number, speed: number, yaw: number, input: DriverInput): void {
  if (speed < 12 || Math.abs(loc.n) > track.halfW[loc.i] + 4 || Math.cos(yaw - loc.heading) < 0.3) return;
  const j = (loc.i + Math.round((8 + speed * .42) / track.ds)) % track.n, lado = track.lines[0].off[j] * .8, a = Math.atan2(track.x[j] - track.tz[j] * lado - x, track.z[j] + track.tx[j] * lado - z) - yaw;
  const erro = Math.atan2(Math.sin(a), Math.cos(a)), beira = Math.min(1, Math.max(0, Math.abs(loc.n) / track.halfW[loc.i] - .55) / .45), forca = GUIA.perto + (GUIA.beira - GUIA.perto) * beira;
  input.steer = Math.min(1, Math.max(-1, input.steer * (1 - forca * .5) + Math.min(1, Math.max(-1, erro * 7)) * forca));
}
