// Os modelos e a luz dos comodos saem comprimidos de ferramentas/modelos-do-skate.mjs.
const URLS = import.meta.glob('../../assets/*', { query: '?url', import: 'default', eager: true });
export async function baixar(nome) {
  const r = await fetch(URLS['../../assets/' + nome]); if (!r.ok) throw new Error('nao baixou ' + nome);
  const b = await r.arrayBuffer(), c = new Uint8Array(b, 0, 2);
  if (c[0] !== 0x1f || c[1] !== 0x8b) return b; // o servidor ja entregou aberto
  return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
