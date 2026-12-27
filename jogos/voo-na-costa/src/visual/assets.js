// Baixa o cenario uma vez e cada aviao so quando alguem escolhe. Os modelos vao comprimidos, porque a Cloudflare nao comprime modelo.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { decodeHeight } from '../motor/elevation.js'

const enderecos = import.meta.glob('../../assets/*', { eager: true, query: '?url', import: 'default' })
const url = (nome) => enderecos['../../assets/' + nome]
const gltf = new GLTFLoader()
const texturas = new T.TextureLoader()

/** Abre um arquivo comprimido. `chegou` recebe quantos bytes vieram, para a barra andar de verdade. */
async function abrir(nome, chegou = () => {}) {
  const resposta = await fetch(url(nome))
  if (!resposta.ok) throw new Error('Não deu para baixar ' + nome)
  const conta = new TransformStream({
    transform(parte, c) {
      chegou(parte.byteLength)
      c.enqueue(parte)
    },
  })
  return new Response(resposta.body.pipeThrough(conta).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
/** O corpo de um aviao, pronto para airframe.add(). */
export const baixarAviao = async (id, chegou) => (await gltf.parseAsync(await abrir(id + '.bin', chegou), '')).scene

/** O peso de cada arquivo grande, em KB. */
export const PESOS = { islands: 3625, coast: 4184, kestrel: 573, moth: 581, finch: 401, marlin: 658, vector: 806 }

export async function loadAssets(aviao, progresso) {
  const total = (PESOS.islands + PESOS.coast + PESOS[aviao]) * 1024 + 2.4e6
  let veio = 0
  const chegou = (n) => progresso(Math.min(1, (veio += n) / total))
  const textures = {}
  const [map, coast, corpo] = await Promise.all([
    abrir('islands.bin', chegou).then((raw) => decodeHeight(new Uint8Array(raw))),
    abrir('coast.bin', chegou).then(async (raw) => {
      const { scene } = await gltf.parseAsync(raw, '')
      return Object.fromEntries(scene.children.map((o) => [o.name, o.geometry]))
    }),
    baixarAviao(aviao, chegou),
    ...['cumulus', 'sun', 'mineral', 'swell', 'woodland'].map(async (nome) => {
      const t = await texturas.loadAsync(url(nome + '.webp'))
      t.flipY = false
      if (nome !== 'sun') t.wrapS = T.RepeatWrapping
      if (nome === 'mineral' || nome === 'swell') t.wrapT = T.RepeatWrapping
      textures[nome] = t
      chegou(4.8e5)
    }),
  ])
  return { map, textures, coast, corpo }
}
