// Baixa so o que a partida usa: os tres buracos e as arvores de uma paisagem. O resto da visita aproveita o que ja veio.
import { abrirGzip, Campo } from './campo.ts';
import { lerArvores, type Arvores } from './cena.ts';
import { lerGrama, type Grama } from './pintura.ts';
import { roteiro } from './partida.ts';

const enderecos = import.meta.glob<string>('../assets/*', { eager: true, query: '?url', import: 'default' });
const prontos = new Map<string, Promise<unknown>>();
async function baixar(nome: string) {
  const url = enderecos[`../assets/${nome}`]; if (!url) throw new Error(`falta ${nome}`);
  for (let vez = 0; ; vez++) try { const r = await fetch(url); if (!r.ok) throw new Error(`${nome}: ${r.status}`); return new Uint8Array(await r.arrayBuffer()); } catch (e) { if (vez > 1) throw e; await new Promise(ok => setTimeout(ok, 500 * (vez + 1))); }
}
/** Guarda a promessa, e esquece a que falhou, para a proxima tentativa baixar de novo. */
function uma<T>(nome: string, fazer: () => Promise<T>) { let p = prontos.get(nome) as Promise<T> | undefined; if (!p) { p = fazer(); prontos.set(nome, p); p.catch(() => prontos.delete(nome)); } return p; }
export interface Material { campos: Campo[]; arvores: Arvores; grama: Grama; paisagem: string }
export async function carregar(semente: number, dia: number): Promise<Material> {
  const { paisagem, buracos } = roteiro(semente, dia), cruas = buracos.map(b => uma(`${paisagem}-${b.n}`, () => baixar(`${paisagem}-${b.n}.campo`).then(abrirGzip)));
  const grama = uma('grama', () => baixar('grama.webp').then(lerGrama)); grama.catch(() => {});
  const arvores = await uma(paisagem, () => baixar(`${paisagem}.arvores`).then(lerArvores)); return { paisagem, arvores, grama: await grama, campos: (await Promise.all(cruas)).map(b => new Campo(b, arvores.especies)) };
}
