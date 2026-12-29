// Pecas simples pintadas por vertice, para tudo usar um material so.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function pintar(g: T.BufferGeometry, cor: T.ColorRepresentation, variar = 0): T.BufferGeometry {
  const s = g.index ? g.toNonIndexed() : g, n = s.getAttribute('position').count, c = new T.Color(cor), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const f = Math.floor(i / 3), k = 1 + variar * (Math.abs(Math.sin(f * 12.9898) * 43758.5453 % 1) - .5);
    a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k;
  }
  for (const nome of Object.keys(s.attributes)) if (nome !== 'position') s.deleteAttribute(nome);
  s.setAttribute('color', new T.BufferAttribute(a, 3)); s.computeVertexNormals();
  return s;
}
export const juntar = (gs: T.BufferGeometry[]): T.BufferGeometry => mergeGeometries(gs)!;
export const caixa = (l: number, a: number, p: number, x: number, y: number, z: number, cor: T.ColorRepresentation) => pintar(new T.BoxGeometry(l, a, p).translate(x, y, z), cor);
/** Escurece embaixo e clareia em cima, na propria cor dos pontos: da volume sem custar nada na hora de desenhar. */
export function sombrear(g: T.BufferGeometry, embaixo: number, emCima = 1): T.BufferGeometry {
  g.computeBoundingBox(); const { min, max } = g.boundingBox!, p = g.getAttribute('position'), c = g.getAttribute('color');
  for (let i = 0; i < p.count; i++) { const k = embaixo + (emCima - embaixo) * (p.getY(i) - min.y) / (max.y - min.y || 1); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
  return g;
}
/** Bola irregular de poucas faces: copa, moita, nuvem. */
export function torrao(r: number, x: number, y: number, z: number, cor: T.ColorRepresentation, achatar = 1, detalhe = 1) {
  const g = new T.IcosahedronGeometry(r, detalhe), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const k = 1 + .13 * Math.sin(p.getX(i) * 5.1 / r + x) * Math.cos(p.getZ(i) * 4.3 / r + y);
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * achatar, p.getZ(i) * k);
  }
  return sombrear(pintar(g.translate(x, y, z), cor, .16), .72, 1.34);
}
export function sorteador(semente: number) {
  let t = semente >>> 0;
  return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}
export function tela(l: number, a: number, desenhar: (c: CanvasRenderingContext2D) => void): T.CanvasTexture {
  const c = document.createElement('canvas'); c.width = l; c.height = a; desenhar(c.getContext('2d')!);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
