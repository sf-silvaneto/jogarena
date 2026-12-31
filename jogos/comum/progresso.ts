// O progresso de uma pessoa: ler do aparelho, juntar dois sem perder nada e virar código. O site e o servidor usam este arquivo.
// O limite de tempo e o tempo jogado ficam de fora de propósito: são um combinado de cada perfil neste aparelho.
import { abrirGuardado, APOSENTADAS, BICHOS, CONQUISTAS, diaDeHoje } from './album.ts'
import { CHAVE_DO_MUNDO } from './mundos.ts'
import { limparAvatar } from './avatar.ts'
import { IDS, REGRAS } from '../cadastro.ts'

export interface Progresso {
  recordes: Record<string, number>; cartas: Record<string, number>; dias: number[]; vencidos: number
  hoje: { dia: number; jogos: string[] }; desafios: Record<string, { dia: number; valor: number }>
  favoritos: string[]; favoritosEm: number; meses: Record<string, number>; /** Vazio enquanto a pessoa não montar um. */ avatar: string; avatarEm: number
  /** As fases vencidas de Trinca do Totó: um algarismo por fase, de 1 a 3 patinhas. */ fases?: string
}
const CHAVE_DAS_FASES = 'trinca-do-toto.fases', FASES = 1036
/** Até quanto um recorde faz sentido, em cada jogo. */
export const TETOS: Record<string, number> = Object.fromEntries(IDS.map(j => [j, REGRAS[j].teto]))
const JOGOS: string[] = IDS, CARTAS = [...BICHOS.map(b => b.id), ...CONQUISTAS.map(c => c.id), ...APOSENTADAS], PRIMEIRO_DIA = 20000

const objeto = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {}
const inteiro = (v: unknown, de: number, ate: number): number => typeof v === 'number' && Number.isInteger(v) && v >= de && v <= ate ? v : 0
const lista = (v: unknown, aceitos: string[]): string[] => Array.isArray(v) ? aceitos.filter(a => v.includes(a)) : []

/** Só deixa passar o que existe e faz sentido. Vale para código colado, resposta do servidor e envio recebido. */
export function limpar(v: unknown, hoje = diaDeHoje()): Progresso {
  const o = objeto(v), r = objeto(o.recordes), c = objeto(o.cartas), d = objeto(o.desafios), h = objeto(o.hoje), dia = (x: unknown) => inteiro(x, PRIMEIRO_DIA, hoje + 1)
  const p: Progresso = { recordes: {}, cartas: {}, dias: [], vencidos: inteiro(o.vencidos, 0, 99999), hoje: { dia: dia(h.dia), jogos: lista(h.jogos, JOGOS) }, desafios: {}, favoritos: [], favoritosEm: inteiro(o.favoritosEm, 0, (hoje + 2) * 86400), meses: {}, avatar: o.avatar && typeof o.avatar === 'string' ? limparAvatar(o.avatar) : '', avatarEm: inteiro(o.avatarEm, 0, (hoje + 2) * 86400) }
  for (const j of JOGOS) {
    const n = inteiro(r[j], 1, TETOS[j]!), x = objeto(d[j]), quando = dia(x.dia), valor = inteiro(x.valor, 1, TETOS[j]!)
    if (n) p.recordes[j] = n
    if (quando && valor) p.desafios[j] = { dia: quando, valor }
  }
  for (const id of CARTAS) { const quando = dia(c[id]); if (quando) p.cartas[id] = quando }
  p.meses = Object.fromEntries(Object.entries(abrirGuardado(JSON.stringify({ meses: objeto(o.meses), cartas: p.cartas })).meses).sort(([a], [b]) => Number(a) - Number(b)).slice(-120))
  p.dias = [...new Set(Array.isArray(o.dias) ? o.dias.map(dia).filter(Boolean) : [])].sort((a, b) => a - b).slice(-60)
  if (Array.isArray(o.favoritos)) p.favoritos = [...new Set(o.favoritos.filter((f): f is string => JOGOS.includes(f as string)))]
  if (!p.hoje.dia) p.hoje.jogos = []
  const fases = typeof o.fases === 'string' ? /^[1-3]*/.exec(o.fases)![0].slice(0, FASES) : ''; if (fases) p.fases = fases
  return p
}

/** Fica com o melhor de cada lado. Juntar de novo o mesmo progresso não muda nada. */
export function juntar(a: Progresso, b: Progresso): Progresso {
  const p: Progresso = { ...a, recordes: { ...a.recordes }, cartas: { ...a.cartas }, desafios: { ...a.desafios }, meses: { ...a.meses } }
  for (const [j, n] of Object.entries(b.recordes)) p.recordes[j] = Math.max(p.recordes[j] ?? 0, n)
  for (const [c, dia] of Object.entries(b.cartas)) p.cartas[c] = Math.min(p.cartas[c] ?? dia, dia)
  for (const [j, d] of Object.entries(b.desafios)) { const x = p.desafios[j]; if (!x || d.dia > x.dia || (d.dia === x.dia && d.valor > x.valor)) p.desafios[j] = d }
  for (const [m, n] of Object.entries(b.meses)) p.meses[m] = (p.meses[m] ?? 0) | n
  if (b.avatarEm > a.avatarEm || !a.avatar) [p.avatar, p.avatarEm] = b.avatar ? [b.avatar, b.avatarEm] : [a.avatar, a.avatarEm]
  p.dias = [...new Set([...a.dias, ...b.dias])].sort((x, y) => x - y).slice(-60)
  p.hoje = a.hoje.dia === b.hoje.dia ? { dia: a.hoje.dia, jogos: JOGOS.filter(j => a.hoje.jogos.includes(j) || b.hoje.jogos.includes(j)) } : a.hoje.dia > b.hoje.dia ? a.hoje : b.hoje
  p.vencidos = Math.max(a.vencidos, b.vencidos)
  const x = a.fases ?? '', y = b.fases ?? ''; if (x || y) p.fases = [...(x.length > y.length ? x : y)].map((_, i) => Math.max(Number(x[i] ?? 0), Number(y[i] ?? 0))).join('')
  // Favorito também se tira: vale a lista mexida por último. Sem data dos dois lados, soma.
  if (a.favoritosEm === b.favoritosEm) p.favoritos = [...new Set([...a.favoritos, ...b.favoritos])]
  else [p.favoritos, p.favoritosEm] = a.favoritosEm > b.favoritosEm ? [a.favoritos, a.favoritosEm] : [b.favoritos, b.favoritosEm]
  return p
}
export const vazio = (p: Progresso): boolean => !Object.keys(p.recordes).length && !Object.keys(p.cartas).length && !p.dias.length && !p.favoritos.length

const ler = (chave: string): string => { try { return localStorage.getItem(chave) ?? '' } catch { return '' } }
export function lerDoAparelho(): Progresso {
  const g = abrirGuardado(ler('jogarena.album')), par = (j: string) => { const [dia, valor] = ler(`${j}.desafio`).split(':').map(Number); return { dia, valor } }
  return limpar({
    ...g, recordes: Object.fromEntries(JOGOS.map(j => [j, Math.floor(Number(ler(`${j}.recorde`)))])), desafios: Object.fromEntries(JOGOS.map(j => [j, par(j)])),
    favoritos: ler('jogarena.favoritos').split(','), favoritosEm: Number(ler('jogarena.favoritos-em')), avatar: ler('jogarena.avatar'), avatarEm: Number(ler('jogarena.avatar-em')), fases: ler(CHAVE_DAS_FASES),
  })
}
/** Devolve falso se o navegador não deixou guardar. */
export function gravarNoAparelho(p: Progresso): boolean {
  try {
    for (const [j, n] of Object.entries(p.recordes)) localStorage.setItem(`${j}.recorde`, String(n))
    for (const [j, d] of Object.entries(p.desafios)) localStorage.setItem(`${j}.desafio`, `${d.dia}:${d.valor}`)
    localStorage.setItem('jogarena.album', JSON.stringify({ cartas: p.cartas, dias: p.dias, vencidos: p.vencidos, hoje: p.hoje, meses: p.meses }))
    if (p.avatar) { localStorage.setItem('jogarena.avatar', p.avatar); localStorage.setItem('jogarena.avatar-em', String(p.avatarEm)) }
    localStorage.setItem('jogarena.favoritos', p.favoritos.join(','))
    if (p.favoritosEm) localStorage.setItem('jogarena.favoritos-em', String(p.favoritosEm))
    if (p.fases) localStorage.setItem(CHAVE_DAS_FASES, p.fases)
    return true
  } catch { return false }
}
export function apagarDoAparelho(): void {
  try { for (const c of ['jogarena.album', 'jogarena.favoritos', 'jogarena.favoritos-em', 'jogarena.avatar', 'jogarena.avatar-em', 'jogarena.ultimo', 'jogarena.mundos', CHAVE_DAS_FASES, ...Object.values(CHAVE_DO_MUNDO).flatMap(c => [c, `${c}.bak`]), ...JOGOS.flatMap(j => [`${j}.recorde`, `${j}.desafio`])]) localStorage.removeItem(c) } catch { /* nada guardado */ }
}

/** Se a chave é nossa. Os quatro últimos são códigos usados até 26/12/2026, que ainda podem estar no navegador de alguém. */
export const daJogarena = (chave: string): boolean => ['jogarena', ...JOGOS, 'brasa', 'poeira', 'cerejeira', 'mar-bravo'].includes(chave.split('.')[0]!)

/** Apaga tudo o que é de quem está jogando. Ficam o limite e o tempo de hoje, que são um combinado, e os outros perfis (site/src/outros-perfis.ts). `poupar` mantém outras chaves. */
export function limparAparelho(poupar: string[] = []): boolean {
  try {
    const nossas = Object.keys(localStorage).filter(c => daJogarena(c) && !['jogarena.limite', 'jogarena.tempo', 'jogarena.senha', 'jogarena.perfis', ...poupar].includes(c))
    for (const c of nossas) localStorage.removeItem(c)
    return true
  } catch { return false }
}

// O código é o próprio progresso, curto e sem símbolo que o WhatsApp corte. As quatro últimas letras acusam cópia incompleta.
const n36 = (n: number) => n.toString(36), de36 = (s: string | undefined) => parseInt(s || '0', 36) || 0
function prova(s: string): string { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36).padStart(7, '0').slice(-4) }
export function paraCodigo(p: Progresso): string {
  const t = [
    1, Object.entries(p.recordes).map(([j, n]) => `${j}.${n36(n)}`), Object.entries(p.cartas).map(([c, d]) => `${c}.${n36(d)}`), p.dias.map(n36), n36(p.vencidos),
    [n36(p.hoje.dia), ...p.hoje.jogos], Object.entries(p.desafios).map(([j, d]) => `${j}.${n36(d.dia)}.${n36(d.valor)}`), p.favoritos, n36(p.favoritosEm),
    Object.entries(p.meses).map(([m, n]) => `${m}.${n36(n)}`), p.avatar, n36(p.avatarEm), p.fases ?? '',
  ].map(x => Array.isArray(x) ? x.join(',') : x).join('|')
  const c = btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return c + prova(c)
}
/** Aceita o código ou o link inteiro. Nulo quando está incompleto ou não é da Jogarena. */
/** O maior código ou envio de progresso aceito. Cresce com o número de cartas: com 29 jogos, o de quem tem todas já passa de 12 mil. */
export const TAMANHO_MAXIMO = 24_000
export function deCodigo(texto: string): Progresso | null {
  const s = (/codigo=([\w-]+)/.exec(texto)?.[1] ?? texto).replace(/\s+/g, ''), c = s.slice(0, -4)
  if (s.length > TAMANHO_MAXIMO || !/^[\w-]{8,}$/.test(s) || prova(c) !== s.slice(-4)) return null
  try {
    const t = atob(c.replace(/-/g, '+').replace(/_/g, '/')).split('|'), partes = (i: number) => (t[i] ?? '').split(',').filter(Boolean), pares = (i: number) => partes(i).map(x => x.split('.'))
    if (t[0] !== '1') return null
    const [dia, ...jogos] = partes(5)
    return limpar({
      recordes: Object.fromEntries(pares(1).map(([j, n]) => [j, de36(n)])), cartas: Object.fromEntries(pares(2).map(([k, d]) => [k, de36(d)])), dias: partes(3).map(de36), vencidos: de36(t[4]),
      hoje: { dia: de36(dia), jogos }, desafios: Object.fromEntries(pares(6).map(([j, d, v]) => [j, { dia: de36(d), valor: de36(v) }])), favoritos: partes(7), favoritosEm: de36(t[8]),
      // Código de antes do álbum do mês não tem estes três; os meses saem das cartas.
      meses: Object.fromEntries(pares(9).map(([m, n]) => [m, de36(n)])), avatar: t[10] ?? '', avatarEm: de36(t[11]), fases: t[12] ?? '',
    })
  } catch { return null }
}
