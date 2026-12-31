// Para onde a camera olha: atras da bola, atras da bola no ar, de cima, ou voando pelo buraco.
import type { PerspectiveCamera } from 'three';
import type { Campo } from './campo.ts';
interface Ponto { x: number; y: number; z: number }
const junto = (a: number, b: number, k: number) => a + (b - a) * k, suave = (k: number) => k * k * (3 - 2 * k);
export type Camera = ReturnType<typeof criarCamera>;
export function criarCamera(cam: PerspectiveCamera) {
  const olho = { x: 0, y: 5, z: -10 }, alvo = { x: 0, y: 0, z: 0 }; let rumo = 0, soco = 0;
  const por = (o: Ponto, a: Ponto, k: number, ka = k) => { olho.x = junto(olho.x, o.x, k); olho.y = junto(olho.y, o.y, k); olho.z = junto(olho.z, o.z, k); alvo.x = junto(alvo.x, a.x, ka); alvo.y = junto(alvo.y, a.y, ka); alvo.z = junto(alvo.z, a.z, ka); };
  const aplicar = () => { const z = 1 + soco * soco * .075; if (cam.zoom !== z) { cam.zoom = z; cam.updateProjectionMatrix(); } cam.up.set(0, 1, 0); cam.position.set(olho.x, olho.y, olho.z); cam.lookAt(alvo.x, alvo.y, alvo.z); };
  return {
    /** Na batida a imagem chega perto por um instante e volta sozinha. forca: de 0 a 1. */
    impacto(forca: number) { soco = forca; }, passar(dt: number) { soco = Math.max(0, soco - dt * 3.2); },
    /** Atras da bola, com ela embaixo e a bandeira em cima. `ja`: sem deslizar ate la. `fundo`: em que parte da altura da tela comecam os botoes; a bola fica acima deles. */
    mirar(c: Campo, b: Ponto, mira: number, putt: boolean, dt: number, ja: boolean, fundo = .8) {
      const meiaTela = Math.tan(cam.fov * Math.PI / 360), chaoDaTela = Math.atan((fundo - .55) * 2 * meiaTela), f = c.bandeira, dist = Math.hypot(f.x - b.x, f.z - b.z), sx = Math.sin(mira), sz = Math.cos(mira), pe = cam.aspect < 1, d = putt ? (pe ? 2.9 : 2.4) + Math.min(4.3, dist * .2) : pe ? 5.6 : 5, h = putt ? 1.25 + Math.min(1.7, dist * .085) : Math.max(1.35, Math.min(pe ? 2.7 : 2.4, d * Math.tan(chaoDaTela + Math.atan(.52 * meiaTela)))); rumo = mira;
      const o = { x: b.x - sx * d, y: 0, z: b.z - sz * d }; o.y = Math.max(b.y + h, c.altura(o.x, o.z) + (putt ? .7 : 1.1));
      const longe = Math.max(3, Math.min(dist, 160)), desce = Math.atan2(o.y - b.y, d), sobe = Math.atan2(c.terreno(b.x + sx * longe, b.z + sz * longe) + (putt ? 0 : 2) - o.y, longe + d), meio = Math.min((sobe - desce) / 2 - (pe ? putt ? .05 : .085 : 0), chaoDaTela - desce), k = ja ? 1 : 1 - Math.exp(-dt * 7);
      por(o, { x: o.x + sx * 20, y: o.y + Math.tan(meio) * 20, z: o.z + sz * 20 }, k); aplicar();
    },
    /** Acompanha a bola. `parada`: quem prefere menos movimento ve do lugar, com um corte quando a bola chega. */
    seguir(c: Campo, b: Ponto, v: Ponto, putt: boolean, dt: number, parada: boolean) {
      const l = Math.hypot(v.x, v.z); if (l > .5) { const n = Math.atan2(v.x, v.z), d = Math.atan2(Math.sin(n - rumo), Math.cos(n - rumo)); rumo += d * Math.min(1, dt * 2.5); }
      const d = putt ? 2.6 : 8, h = putt ? 1.5 : 3.4, o = { x: b.x - Math.sin(rumo) * d, y: 0, z: b.z - Math.cos(rumo) * d }; o.y = Math.max(b.y + h, c.altura(o.x, o.z) + (putt ? 1 : 1.8));
      const corta = parada && Math.hypot(b.x - olho.x, b.z - olho.z) > 90 && l < 12; por(o, b, corta ? 1 : parada ? 0 : 1 - Math.exp(-dt * (putt ? 3 : 2.1)), corta ? 1 : 1 - Math.exp(-dt * 9)); const chao = c.altura(olho.x, olho.z) + .6; if (olho.y < chao) olho.y = chao; aplicar();
    },
    /** O buraco visto de cima, com a bandeira para o alto da tela. */
    deCima(c: Campo, b: Ponto) {
      const f = c.bandeira, dx = f.x - b.x, dz = f.z - b.z, l = Math.hypot(dx, dz) || 1, t = Math.tan(cam.fov * Math.PI / 360), pe = cam.aspect < 1, V = Math.max(22, l * (pe ? 2.6 : 1.8)), alto = V / (2 * t), f2 = Math.min(1.2, V * (pe ? .14 : .22) / l), x = b.x + dx * f2, z = b.z + dz * f2; cam.up.set(dx / l, 0, dz / l); cam.position.set(x, c.terreno(x, z) + alto, z); cam.lookAt(x, 0, z);
    },
    /** Do tee ate o green, pelo meio do buraco. k: de 0 a 1. */
    sobrevoar(c: Campo, k: number, alto = 1) {
      const f = c.bandeira, L = c.comprimento, onde = (q: number) => { const z = junto(-14, L - 30, q); return { x: junto(c.meio(z), f.x, Math.max(0, q - .6) * 1.6), z }; }, a = suave(k), p = onde(a), y = c.terreno(p.x, p.z);
      const o = { x: p.x, y: Math.max(y + 3 + Math.sin(Math.min(1, a * 1.15) * Math.PI) * 21 * alto + a * 7, c.terreno(p.x, p.z + 12) + 4), z: p.z }, q = onde(Math.min(1.25, a + .3)), g = Math.min(1, a * 1.1); olho.x = o.x; olho.y = o.y; olho.z = o.z; alvo.x = junto(q.x, f.x, g); alvo.y = junto(c.terreno(q.x, q.z), c.terreno(f.x, f.z), g); alvo.z = junto(q.z, f.z, g); aplicar();
    },
  };
}
