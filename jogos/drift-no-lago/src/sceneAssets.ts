/// <reference types="vite/client" />

// Keep compressed blobs only until Play takes them. Cache Storage survives a
// reload even when the scene is larger than the browser's regular HTTP cache.
const CACHE = 'jogarena-lago-v1'
const downloads = new Map<string, Promise<Blob>>()
async function openCache() {
  try {
    // O que ficou de uma versao antiga so ocuparia espaco.
    void caches.keys().then(nomes => nomes.forEach(n => { if (n !== CACHE) void caches.delete(n) })).catch(() => {})
    return await caches.open(CACHE)
  } catch {
    // Private browsing and some embedded contexts can disable storage.
    return undefined
  }
}
const storage = openCache()

async function download(url: URL, priority: RequestPriority) {
  const cache = await storage
  const saved = await cache?.match(url).catch(() => undefined)
  // Vite fingerprints production URLs. Development paths stay constant, so
  // validate those against the local server without transferring the body.
  if (saved && import.meta.env?.PROD) return saved.blob()
  const etag = saved?.headers.get('ETag')
  const response = await fetch(url, {
    priority,
    headers: etag ? { 'If-None-Match': etag } : undefined,
    cache: cache ? 'no-store' : 'default'
  })
  if (saved && response.status === 304) return saved.blob()
  if (!response.ok || response.headers.get('Content-Type')?.startsWith('text/html'))
    throw Error(`Could not load ${url.pathname} (${response.status})`)
  // A full disk must never block playing with the bytes we just fetched.
  void cache?.put(url, response.clone()).catch(() => {})
  return response.blob()
}

export const models = {
  car: new URL('../assets/carro/carro.glb', import.meta.url),
  driver: new URL('../assets/carro/piloto.glb', import.meta.url),
  boats: new URL('../assets/boats/skiffs.glb', import.meta.url),
  mountains: new URL('../assets/world/massif.bin', import.meta.url)
}
export const finishes = {
  spray: new URL('../assets/carro/spray.webp', import.meta.url),
  lacquer: new URL('../assets/carro/lacquer.webp', import.meta.url),
  metallic: new URL('../assets/carro/metallic.webp', import.meta.url),
  prisms: new URL('../assets/carro/prisms.webp', import.meta.url),
  twill: new URL('../assets/carro/twill.webp', import.meta.url),
  tread: new URL('../assets/carro/tread.webp', import.meta.url)
}

export async function preloadAssets(urls: URL[], signal: AbortSignal, progresso?: (fracao: number) => void) {
  // Todos entram na lista ja: quem pedir um arquivo antes da vez dele espera a fila, em vez de baixar de novo.
  const fila = urls.filter(url => !downloads.has(url.href)).map(url => {
    let pronto!: (b: Blob) => void, falhou!: (e: unknown) => void
    const pending = new Promise<Blob>((ok, erro) => { pronto = ok; falhou = erro })
    pending.catch(() => {})
    downloads.set(url.href, pending)
    return { url, pronto, falhou }
  })
  const current = new Set(urls.map(url => url.href))
  const cache = await storage
  if (cache) {
    const keys = await cache.keys().catch(() => [])
    for (const key of keys) {
      if (!current.has(key.url)) void cache.delete(key).catch(() => {})
    }
  }
  let prontos = 0
  const queue = fila.values()
  async function next() {
    while (!signal.aborted) {
      const item = queue.next()
      if (item.done) return
      const { url, pronto, falhou } = item.value
      try {
        pronto(await download(url, 'low'))
        progresso?.(++prontos / fila.length)
      } catch (erro) {
        downloads.delete(url.href)
        falhou(erro)
      }
    }
    for (const { falhou } of queue) falhou(signal.reason)
  }
  await Promise.all(Array.from({ length: 4 }, next))
}

export async function assetBlob(url: URL) {
  const pending = downloads.get(url.href)
  if (pending) {
    downloads.delete(url.href)
    // A speculative request may have failed just as Play was pressed.
    return abrirGzip(await pending.catch(() => download(url, 'auto')))
  }
  return abrirGzip(await download(url, 'auto'))
}

// construir-drift-no-lago.mjs manda os modelos em gzip, porque a Cloudflare nao comprime .glb nem .bin.
async function abrirGzip(blob: Blob) {
  const [a, b] = new Uint8Array(await blob.slice(0, 2).arrayBuffer())
  return a === 0x1f && b === 0x8b ? new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).blob() : blob
}

export async function loadAsset<T>(url: URL, loader: { loadAsync(url: string): Promise<T> }) {
  const source = URL.createObjectURL(await assetBlob(url))
  try {
    return await loader.loadAsync(source)
  } finally {
    URL.revokeObjectURL(source)
  }
}
