// De onde se ve a quadra, a cada instante: parada antes do arremesso, atras da bola no voo, e andando ate o lugar novo. A conta e a do original.
import { Hoops } from './quadra/regras.js';
import { VOLTA, type Partida } from './partida.ts';

const macio = (t: number) => t * t * (3 - 2 * t), { clamp } = Hoops;
const meio = (a: readonly number[], b: readonly number[], t: number) => a.map((v, i) => v + (b[i]! - v) * t);
export interface Quadro { olho: number[]; alvo: number[]; bola: number[]; giro: number; puxa: number; balanco: number }

/** naMao: onde a mao segura a bola. redeEm: o instante do voo em que a bola passou na rede. segue: a camera acompanha a bola. */
export function criarCamera() {
  let ultima = { olho: [0, 0, 0], alvo: [0, 0, 0] };
  return (p: Partida, naMao: readonly number[], redeEm: number, segue: boolean): Quadro => {
    const vista = Hoops.view(p.lugar); let olho = vista.eye, alvo = vista.target, bola = [...naMao], giro = p.giro, puxa = 0, balanco = 0;
    if (p.fase === 'voo' && p.bola) {
      const b = p.bola, t = b.time, arco = Math.sin(Math.PI * clamp(t / 1.26, 0, 1)) ** 2, perto = segue ? macio(clamp((t - .52) / .74, 0, 1)) : 0, anda = segue ? 1 - .32 * perto + .23 * arco : 1;
      bola = [b.x, b.y, b.z]; olho = [olho[0]! * anda, 2.45 + .1 * perto, olho[2]! * anda]; alvo = [alvo[0]! * (1 - macio(clamp(t / .72, 0, 1))), alvo[1]!, alvo[2]!];
      const longe = Math.hypot(olho[0]!, olho[2]!), sobe = Math.atan2(b.y - olho[1]!, Math.hypot(b.x - olho[0]!, b.z - olho[2]!)), inclina = .5 * (sobe - .23 + Math.hypot(sobe - .23, .095));
      alvo[1]! += longe * Math.tan(inclina) * macio(clamp(t / .14, 0, 1)) * (1 - macio(clamp((t - .92) / .43, 0, 1))) - .43 * macio(clamp((t - 1.25) / .54, 0, 1));
      const u = (t - redeEm) / .49; if (u >= 0 && u < 1 && segue) { puxa = u < .57 ? Math.sin(u / .57 * Math.PI) ** 2 : -.23 * Math.sin((u - .57) / .43 * Math.PI) ** 2; balanco = puxa * (b.vx * .028 + .039); }
      ultima = { olho, alvo };
    } else if (p.fase === 'volta') {
      const t = macio(clamp(p.volta / VOLTA, 0, 1)); bola = meio(p.de.bola, p.mao(), t); if (segue) bola[1]! += .78 * Math.sin(clamp(p.volta / VOLTA, 0, 1) * Math.PI);
      giro = p.de.giro - 3.2 * t; olho = meio(ultima.olho, olho, t); alvo = meio(ultima.alvo, alvo, t);
    }
    return { olho, alvo, bola, giro, puxa, balanco };
  };
}
