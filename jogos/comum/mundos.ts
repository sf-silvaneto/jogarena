// A ilha de Vida na Ilha e a vida de pescador de Pesca em Alto-Mar fora do aparelho: na conta e no código. O jogo da ilha também abre a cópia que ele mesmo guarda.
// O site, o servidor e o jogo leem por aqui, porque o texto pode vir de qualquer lugar.
export type Mundo = 'vida-na-ilha' | 'pesca-em-alto-mar'
export const CHAVE_DO_MUNDO: Record<Mundo, string> = { 'vida-na-ilha': 'vida-na-ilha.ilha', 'pesca-em-alto-mar': 'pesca-em-alto-mar.ilha' }
export const MUNDOS = Object.keys(CHAVE_DO_MUNDO) as Mundo[]
export const ehMundo = (v: unknown): v is Mundo => MUNDOS.includes(v as Mundo)
/** Uma ilha nova tem uns 20 mil caracteres. */
export const MAIOR_ARQUIVO = 3_000_000, MAIOR_NO_SERVIDOR = 400_000
/** Moedas acima disto ninguém junta jogando. */
const MAIS_MOEDAS = 1_000_000_000
/** Um resumo curto, só para saber se o texto mudou. */
export function marcaDe(s: string): string { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return `${s.length.toString(36)}.${(h >>> 0).toString(36)}` }

type Objeto = Record<string, unknown>
const objeto = (v: unknown): v is Objeto => !!v && typeof v === 'object' && !Array.isArray(v)
/** O arquivo pode vir de qualquer lugar: sem os sinais que viram código na tela, e sem nomes que mexem no próprio JavaScript. */
function semCodigo(v: unknown, fundo = 0): unknown {
  if (fundo > 40) throw new Error('fundo demais')
  if (typeof v === 'string') return v.replace(/"/g, '”').replace(/[<>`]/g, '')
  if (Array.isArray(v)) return v.map(x => semCodigo(x, fundo + 1))
  if (!objeto(v)) return v
  return Object.fromEntries(Object.entries(v).filter(([k]) => !/[<>"`]|^(__proto__|constructor|prototype)$/.test(k)).map(([k, x]) => [k, semCodigo(x, fundo + 1)]))
}
function qualMundo(o: unknown): Mundo | null {
  if (!objeto(o) || o.v !== 1) return null
  if (typeof o.seed === 'number' && Array.isArray(o.inv) && Array.isArray(o.vill)) return 'vida-na-ilha'
  return typeof o.money === 'number' && Array.isArray(o.inventory) && objeto(o.log) ? 'pesca-em-alto-mar' : null
}
export interface MundoLido { mundo: Mundo; /** O que vai para o aparelho. */ texto: string; /** "a ilha Lagoinha, de Ana" */ nome: string }
/** Nulo quando o texto não é de nenhum dos dois jogos. */
export function lerMundo(texto: string): MundoLido | null {
  try {
    if (texto.length > MAIOR_ARQUIVO) return null
    const o = semCodigo(JSON.parse(texto)), mundo = qualMundo(o); if (!mundo) return null
    const d = o as Objeto; delete d.gincana
    if ([d.coins, d.bank, d.money].some(n => n !== undefined && !(typeof n === 'number' && n >= 0 && n <= MAIS_MOEDAS))) return null
    const especies = objeto(d.log) ? Object.keys(d.log).length : 0, curto = (v: unknown, n: number) => String(v ?? '').slice(0, n)
    return { mundo, texto: JSON.stringify(d), nome: mundo === 'vida-na-ilha' ? `a ilha ${curto(d.island, 14)}, de ${curto(d.name, 12)}` : `a vida de pescador com ${Math.floor(Number(d.money)).toLocaleString('pt-BR')} moedas e ${especies} ${especies === 1 ? 'espécie' : 'espécies'} no caderno` }
  } catch { return null }
}
