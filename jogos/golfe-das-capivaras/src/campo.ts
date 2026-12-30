// Le um campo gravado por ferramentas/campos-de-golfe.mjs e responde o que a bola e o desenho perguntam: altura, tipo de chao, agua e arvores.
export const PASSO = 2, CHAO = .5, LONGE = 25, RAIO = 750;
export interface Planta { especie: number; x: number; y: number; z: number; h: number; r: number; tom: number }
export interface Solido { x: number; y: number; z: number; h: number; raio: number; tipo: 'tronco' | 'pedra' | 'capivara' | 'haste'; copa?: { y: number; raio: number; achata: number; dentro?: unknown } }
export interface Especie { tronco: boolean; rasteira: boolean; raio: number; modelos: { perto: [number, number]; longe: [number, number] }[] }
interface Cabecalho { par: number; comprimento: number; tee: [number, number]; green: [number, number, number]; bandeiras: [number, number][]; linha: number[]; base: number; nx: number; nz: number; cx: number; cz: number; m: number; x0: number; z0: number; centro: number; chaos: string[]; lagos: [number, number, number, number][]; mar: number | null; plantas: number; pedras: number[][] }

/** Alguns servidores ja abrem o gzip sozinhos. */
export async function abrirGzip(cru: Uint8Array<ArrayBuffer>) { return cru[0] === 31 && cru[1] === 139 ? new Uint8Array(await new Response(new Blob([cru]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : cru; }
/** O cabecalho em JSON e um leitor do que vem depois. */
export function partes<T>(b: Uint8Array) {
  const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))) as T; let em = 4 + n;
  return { cab, bytes: (q: number) => b.subarray(em, em += q) };
}
const juntar16 = (u: Uint8Array) => { const n = u.length / 2, v = new Int16Array(n); for (let i = 0; i < n; i++) v[i] = u[i]! | u[n + i]! << 8; return v; };
/** Desfaz a diferenca para os vizinhos. */
const somar = (v: Int16Array, larg: number) => { for (let i = 0; i < v.length; i++) { const a = i % larg ? v[i - 1]! : 0, b = i >= larg ? v[i - larg]! : 0, c = i % larg && i >= larg ? v[i - larg - 1]! : 0; v[i] = v[i]! + a + b - c; } return v; };

export class Campo {
  readonly dados: Cabecalho; readonly alturas: Int16Array; readonly chaos: Uint8Array; readonly longe: Int16Array; readonly longeChao: Uint8Array; readonly plantas: Planta[] = []; readonly pedras: Solido[] = [];
  bandeira = { x: 0, z: 0 };
  private celas = new Map<number, Solido[]>();
  constructor(b: Uint8Array, especies: Especie[]) {
    const { cab, bytes } = partes<Cabecalho>(b); this.dados = cab; const { nx, nz, cx, cz, m, plantas: n } = cab;
    this.alturas = somar(juntar16(bytes(nx * nz * 2)), nx); this.chaos = bytes(cx * cz); this.longe = somar(juntar16(bytes(m * m * 2)), m); this.longeChao = bytes(m * m);
    const e = bytes(n), x = juntar16(bytes(n * 2)), z = juntar16(bytes(n * 2)), h = bytes(n), r = bytes(n), tom = bytes(n);
    for (let i = 0; i < n; i++) {
      const p = { especie: e[i]!, x: x[i]! / 20, y: 0, z: z[i]! / 20, h: h[i]! / 4, r: r[i]! / 10, tom: tom[i]! / 255 }, esp = especies[p.especie]!; p.y = this.terreno(p.x, p.z); this.plantas.push(p);
      if (esp.tronco && p.h >= 2) this.por({ x: p.x, y: p.y, z: p.z, h: p.h, raio: Math.max(.14, Math.min(1.4, p.h * .027)), tipo: 'tronco', copa: { y: p.y + p.h * .66, raio: Math.min(p.h * .36, Math.max(1, esp.raio * p.h * .8)), achata: 1 } });
    }
    for (const [px, pz, , , , alcance, topo] of cab.pedras) { const y = this.terreno(px!, pz!), s: Solido = { x: px!, y, z: pz!, h: Math.max(.2, topo! - y), raio: Math.min(4, alcance!), tipo: 'pedra' }; this.pedras.push(s); this.por(s); }
    this.usarBandeira(0);
  }
  usarBandeira(i: number) { const [x, z] = this.dados.bandeiras[i % this.dados.bandeiras.length]!; this.bandeira = { x, z }; }
  private chave(x: number, z: number) { return Math.floor(x / 12) * 4096 + Math.floor(z / 12); }
  private por(s: Solido) { const alcance = Math.max(s.raio, s.copa?.raio ?? 0) + 1; for (let i = Math.floor((s.x - alcance) / 12); i <= Math.floor((s.x + alcance) / 12); i++) for (let j = Math.floor((s.z - alcance) / 12); j <= Math.floor((s.z + alcance) / 12); j++) { const k = i * 4096 + j, l = this.celas.get(k); if (l) l.push(s); else this.celas.set(k, [s]); } }
  private static NADA: Solido[] = [];
  solidosPerto(x: number, z: number): Solido[] { return this.celas.get(this.chave(x, z)) ?? Campo.NADA; }

  get comprimento() { return this.dados.comprimento; }
  get par() { return this.dados.par; }
  /** A linha do meio do buraco. */
  meio(z: number) { const l = this.dados.linha, k = Math.max(0, Math.min(l.length - 1.001, z / 10)), i = Math.floor(k); return l[i]! + (l[i + 1]! - l[i]!) * (k - i); }
  dentro(x: number, z: number) { const { x0, z0, nx, nz } = this.dados; return x > x0 + 3 && z > z0 + 3 && x < x0 + (nx - 1) * PASSO - 3 && z < z0 + (nz - 1) * PASSO - 3; }
  chao(x: number, z: number) {
    const { x0, z0, cx, cz, chaos, m, centro } = this.dados, i = Math.floor((x - x0) / CHAO), j = Math.floor((z - z0) / CHAO);
    if (i >= 0 && j >= 0 && i < cx && j < cz) return chaos[this.chaos[j * cx + i]!]!;
    const a = Math.round((x + RAIO) / LONGE), b = Math.round((z - centro + RAIO) / LONGE); return a >= 0 && b >= 0 && a < m && b < m ? chaos[this.longeChao[b * m + a]!]! : 'rough';
  }
  /** O chao, com curva suave entre os pontos gravados. */
  terreno(x: number, z: number) {
    const { x0, z0, nx, nz } = this.dados, u = (x - x0) / PASSO, w = (z - z0) / PASSO;
    if (u < 0 || w < 0 || u > nx - 1 || w > nz - 1) return this.aoLonge(x, z);
    const i = Math.min(nx - 2, Math.floor(u)), j = Math.min(nz - 2, Math.floor(w)), a = u - i, b = w - j, g = this.alturas;
    const linha = (jj: number) => { const q = Math.max(0, Math.min(nz - 1, jj)) * nx, p1 = g[q + i]!, p2 = g[q + i + 1]!, p0 = i ? g[q + i - 1]! : 2 * p1 - p2, p3 = i < nx - 2 ? g[q + i + 2]! : 2 * p2 - p1; return p1 + .5 * a * (p2 - p0 + a * (2 * p0 - 5 * p1 + 4 * p2 - p3 + a * (3 * (p1 - p2) + p3 - p0))); };
    const p0 = linha(j - 1), p1 = linha(j), p2 = linha(j + 1), p3 = linha(j + 2); return (p1 + .5 * b * (p2 - p0 + b * (2 * p0 - 5 * p1 + 4 * p2 - p3 + b * (3 * (p1 - p2) + p3 - p0)))) / 100;
  }
  aoLonge(x: number, z: number) {
    const { m, centro } = this.dados, u = Math.max(0, Math.min(m - 1.001, (x + RAIO) / LONGE)), w = Math.max(0, Math.min(m - 1.001, (z - centro + RAIO) / LONGE)), i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, g = this.longe, q = j * m + i;
    return ((g[q]! * (1 - a) + g[q + 1]! * a) * (1 - b) + (g[q + m]! * (1 - a) + g[q + m + 1]! * a) * b) / 20;
  }
  /** O nivel da agua que cobre este ponto. */
  agua(x: number, z: number) { let melhor = 1.6, nivel = this.dados.mar ?? this.terreno(x, z); for (const [lx, lz, n, r] of this.dados.lagos) { const d = Math.hypot(x - lx, z - lz) / r; if (d < melhor) { melhor = d; nivel = n; } } return nivel; }
  /** Onde a bola encosta: o chao, ou a agua por cima dele. */
  altura(x: number, z: number) { const t = this.terreno(x, z); return this.chao(x, z) === 'water' ? Math.max(t, this.agua(x, z)) : t; }
}
