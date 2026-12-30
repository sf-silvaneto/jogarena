// O jeito de pintar do Fairway Golf Simulator, de Dustin Oberloh (MIT): luz em oito degraus com a sombra tingida, a curva de tom, o brilho de borda das copas
// e as nuvens de desenho. As contas sao dele, refeitas aqui em tamanho de celular.
import * as T from 'three';
import { sortear } from './partida.ts';

T.ShaderChunk.gradientmap_pars_fragment = T.ShaderChunk.gradientmap_pars_fragment.replace('vec3( texture2D( gradientMap, coord ).r )', 'texture2D( gradientMap, coord ).rgb');
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { color = ACESFilmicToneMapping( color ); float cinza = dot( color, vec3( .2126, .7152, .0722 ) ); return max( mix( vec3( cinza ), color, 1.12 ), 0. ); }');

const DEGRAUS = [70, 84, 100, 122, 150, 184, 218, 250], PUXA = [.9, .85, .7, .5, .3, .15, .05, 0];
/** Uma rampa so, de todos os materiais: trocar de paisagem e trocar a cor da sombra dela. */
export const rampa = new T.DataTexture(new Uint8Array(32).fill(255), 8, 1); rampa.minFilter = rampa.magFilter = T.LinearFilter;
export function tingirSombra(hex: string) {
  const c = new T.Color(hex), l = .2126 * c.r + .7152 * c.g + .0722 * c.b, d = rampa.image.data as Uint8Array;
  DEGRAUS.forEach((g, i) => { [c.r, c.g, c.b].forEach((v, k) => { d[i * 4 + k] = Math.round(Math.min(255, g * (1 + (v / l - 1) * PUXA[i]!))); }); d[i * 4 + 3] = 255; }); rampa.needsUpdate = true;
}
export const desenho = (o: T.MeshToonMaterialParameters = {}) => new T.MeshToonMaterial({ gradientMap: rampa, ...o });

/** As nuvens: bolas juntas em fileiras. R guarda a forma, G a grossura e B os riscos altos. */
export function nuvens(semente: number, cobre = .3) {
  const W = 384, N = W * W, r = sortear(semente), forma = new Float32Array(N), soma = new Float32Array(N), risco = new Float32Array(N), cela = .13 * W / 6; let feitas = 0;
  const bola = (em: Float32Array, cx: number, cy: number, raio: number, conta: boolean) => {
    raio = Math.max(1.5, raio); const vai = raio * Math.SQRT2, inv = 1 / (raio * raio);
    for (let y = Math.floor(cy - vai); y <= cy + vai; y++) { const l = ((y % W) + W) % W * W, dy = y - cy; for (let x = Math.floor(cx - vai); x <= cx + vai; x++) { const dx = x - cx, d = (dx * dx + dy * dy) * inv; if (d >= 2) continue; const i = l + ((x % W) + W) % W, v = 1 - .5 * d; if (v > em[i]!) { if (conta && em[i]! < .5 && v >= .5) feitas++; em[i] = v; } if (conta && d < 1) soma[i]! += 1 - d; } }
  };
  const tufo = (cx: number, cy: number, raio: number) => { bola(forma, cx, cy, raio, true); const n = 4 + Math.floor(r() * 4), g = r() * 6.28; for (let k = 0; k < n; k++) { const a = g + (k + r() * .6) / n * 6.28, d = raio * (.55 + .3 * r()); bola(forma, cx + Math.cos(a) * d, cy + Math.sin(a) * d, raio * (.34 + .26 * r()), true); } };
  const eixo = r() * Math.PI;
  for (let v = 0; feitas < cobre * N && v < 3000; v++) { const n = 2 + Math.floor(r() * 5), a = eixo + (r() - .5) * .7; let x = r() * W, y = r() * W; for (let i = 0; i < n; i++) { const raio = cela * (.7 + .55 * Math.sin(Math.PI * (i + .5) / n)) * (.75 + .5 * r()); tufo(x, y, raio); x += Math.cos(a) * raio * 1.3; y += Math.sin(a) * raio * 1.3; } }
  const alto = r() * Math.PI; for (let j = 0; j < 6; j++) { const a = alto + (r() - .5) * .35, l = (110 + 190 * r()) * W / 512, larg = (2 + 2 * r()) * W / 512, dobra = (r() - .5) * .7, x = r() * W, y = r() * W; for (let s = 0; s < l; s += 1.2) { const t = s / l, o = dobra * l * Math.sin(Math.PI * t); bola(risco, x + Math.cos(a) * s - Math.sin(a) * o, y + Math.sin(a) * s + Math.cos(a) * o, larg * Math.sin(Math.PI * t) ** .6, false); } }
  const d = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { d[i * 4] = Math.min(1, forma[i]!) * 255; d[i * 4 + 1] = (1 - Math.exp(-.6 * soma[i]!)) * 255; d[i * 4 + 2] = Math.min(1, risco[i]!) * 255; d[i * 4 + 3] = 255; }
  const t = new T.DataTexture(d, W, W); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

/** Os quatro desenhos de grama do original, que vem lado a lado em uma imagem so. Cada um fica com a media no meio, para so clarear e escurecer. */
export async function lerGrama(cru: Uint8Array<ArrayBuffer>) {
  const im = await createImageBitmap(new Blob([cru], { type: 'image/webp' })), n = im.height, c = document.createElement('canvas'); c.width = n * 4; c.height = n; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0); im.close(); const o = x.getImageData(0, 0, n * 4, n).data, d = new Uint8Array(n * n * 4);
  for (let q = 0; q < 4; q++) { let s = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) s += o[(j * n * 4 + q * n + i) * 4]!; const meio = s / (n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[(j * n + i) * 4 + q] = Math.max(0, Math.min(255, 128 + o[(j * n * 4 + q * n + i) * 4]! - meio)); }
  return { lado: n, dados: d };
}
export type Grama = Awaited<ReturnType<typeof lerGrama>>;
export function texturaDaGrama() { const t = new T.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }
