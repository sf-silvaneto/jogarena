// A ilha de Vida na Ilha e a vida de pescador de Pesca em Alto-Mar em um arquivo, para levar a outro aparelho.
// Vai por arquivo, e não por código ou conta: são grandes e têm nomes escritos pela pessoa, que assim não passam pelo servidor.
export type Mundo = 'vida-na-ilha' | 'pesca-em-alto-mar'
export const CHAVE_DO_MUNDO: Record<Mundo, string> = { 'vida-na-ilha': 'vida-na-ilha.ilha', 'pesca-em-alto-mar': 'pesca-em-alto-mar.ilha' }
export const MAIOR_ARQUIVO = 3_000_000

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
    const especies = objeto(d.log) ? Object.keys(d.log).length : 0, curto = (v: unknown, n: number) => String(v ?? '').slice(0, n)
    return { mundo, texto: JSON.stringify(d), nome: mundo === 'vida-na-ilha' ? `a ilha ${curto(d.island, 14)}, de ${curto(d.name, 12)}` : `a vida de pescador com ${Math.floor(Number(d.money)).toLocaleString('pt-BR')} moedas e ${especies} ${especies === 1 ? 'espécie' : 'espécies'} no caderno` }
  } catch { return null }
}
