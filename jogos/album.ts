// Desafios do dia, cartas e conquistas. O site, os jogos e os testes usam este mesmo arquivo; por isso ele nao importa nada
// (o Brasa recebe uma copia sem os tipos, na montagem). Fica tudo no aparelho.
// Nada e sorteado: a carta do dia aparece antes de jogar e volta a cada oito dias, para ninguem perder por faltar.
export type Jogo = 'brasa' | 'poeira' | 'cerejeira' | 'mar-bravo'
export interface Guardado { cartas: Record<string, number>; dias: number[]; vencidos: number; hoje: { dia: number; jogos: string[] } }
export interface Resultado { novas: string[]; meta: number; venceu: boolean }

/** Dia no horario de Brasilia. A mesma conta existe em servidor/ranking.ts e no Brasa. */
export const diaDeHoje = (agora = Date.now()): number => Math.floor((agora - 3 * 3600000) / 86400000)

export const BICHOS = [
  { id: 'capivara', nome: 'Capivara' }, { id: 'onca', nome: 'Onça-pintada' }, { id: 'tucano', nome: 'Tucano' }, { id: 'tatu', nome: 'Tatu-bola' },
  { id: 'boto', nome: 'Boto-cor-de-rosa' }, { id: 'jabuti', nome: 'Jabuti' }, { id: 'arara', nome: 'Arara-azul' }, { id: 'coruja', nome: 'Corujinha-do-mato' },
]
export const CONQUISTAS: { id: string; nome: string; como: string; jogo?: Jogo; valor?: number }[] = [
  { id: 'brasa-5', nome: 'Fogo aceso', como: 'Chegue à onda 5 em Brasa', jogo: 'brasa', valor: 5 },
  { id: 'brasa-10', nome: 'Guarda da brasa', como: 'Chegue à onda 10 em Brasa', jogo: 'brasa', valor: 10 },
  { id: 'brasa-20', nome: 'Fogo que não apaga', como: 'Chegue à onda 20 em Brasa', jogo: 'brasa', valor: 20 },
  { id: 'poeira-bronze', nome: 'Bronze na serra', como: 'Faça 4 mil pontos em Poeira', jogo: 'poeira', valor: 4000 },
  { id: 'poeira-prata', nome: 'Prata na serra', como: 'Faça 10 mil pontos em Poeira', jogo: 'poeira', valor: 10000 },
  { id: 'poeira-ouro', nome: 'Ouro na serra', como: 'Faça 18 mil pontos em Poeira', jogo: 'poeira', valor: 18000 },
  { id: 'cerejeira-bronze', nome: 'Bronze no lago', como: 'Faça 4 mil pontos em Cerejeira Drift', jogo: 'cerejeira', valor: 4000 },
  { id: 'cerejeira-prata', nome: 'Prata no lago', como: 'Faça 10 mil pontos em Cerejeira Drift', jogo: 'cerejeira', valor: 10000 },
  { id: 'cerejeira-ouro', nome: 'Ouro no lago', como: 'Faça 18 mil pontos em Cerejeira Drift', jogo: 'cerejeira', valor: 18000 },
  { id: 'mar-bronze', nome: 'Primeiro farol', como: 'Resgate 5 pescadores em Mar Bravo', jogo: 'mar-bravo', valor: 5 },
  { id: 'mar-prata', nome: 'Porto seguro', como: 'Resgate 10 pescadores em Mar Bravo', jogo: 'mar-bravo', valor: 10 },
  { id: 'mar-ouro', nome: 'Dono do temporal', como: 'Resgate 16 pescadores em Mar Bravo', jogo: 'mar-bravo', valor: 16 },
  { id: 'desafio-1', nome: 'Topei', como: 'Vença um desafio do dia' },
  { id: 'desafio-10', nome: 'Já virou costume', como: 'Vença dez desafios do dia' },
  { id: 'dupla', nome: 'Dose dupla', como: 'Vença dois desafios no mesmo dia' },
  { id: 'dias-3', nome: 'Três seguidos', como: 'Vença desafios em três dias seguidos' },
  { id: 'dias-7', nome: 'Semana cheia', como: 'Vença desafios em sete dias seguidos' },
]

export const cartaDoDia = (dia: number) => BICHOS[dia % BICHOS.length]!
/** Quantos dias faltam para a carta voltar; zero e hoje. */
export const voltaEm = (indice: number, dia: number): number => (indice - (dia % BICHOS.length) + BICHOS.length) % BICHOS.length

const METAS: Record<Jogo, number[]> = { brasa: [5, 6, 7, 6], poeira: [3000, 4000, 5000, 6000], cerejeira: [2500, 3000, 3500, 4500], 'mar-bravo': [4, 5, 6, 7] }
/** A meta do dia e, nas corridas, de que parte da volta o carro larga (0 a 1). */
export function desafioDe(jogo: Jogo, dia: number): { meta: number; largada: number } {
  const passo = { brasa: 0, poeira: 1, cerejeira: 3, 'mar-bravo': 2 }[jogo]
  return { meta: METAS[jogo][(dia + passo) % 4]!, largada: jogo === 'brasa' || jogo === 'mar-bravo' ? 0 : ((dia * 5 + passo) % 7) / 7 }
}
export const lerValor = (jogo: Jogo, n: number): string => jogo === 'brasa' ? `onda ${n}` : jogo === 'mar-bravo' ? `${n} ${n === 1 ? 'pescador' : 'pescadores'}` : `${n.toLocaleString('pt-BR')} pontos`
/** No convite de um amigo para o desafio de hoje: a meta que da a carta, que nao e a marca do amigo. Vazio em outro dia. */
export function cartaNoConvite(jogo: Jogo, dia: number): string {
  if (!dia || dia !== diaDeHoje()) return ''
  const alvo = lerValor(jogo, desafioDe(jogo, dia).meta)
  return ` ${jogo === 'brasa' ? `Chegando à ${alvo}` : `Com ${alvo}`}, você também ganha a carta de hoje, ${cartaDoDia(dia).nome}.`
}
/** Convite das corridas. O do Brasa fica em 63-partida.js e site/src/desafio.ts. */
export function conviteDaCorrida(jogo: 'poeira' | 'cerejeira', pontos: number, dia: number | null): string {
  const nome = jogo === 'poeira' ? 'no Poeira' : 'no Cerejeira Drift', onde = jogo === 'cerejeira' ? 'Abra no computador: ' : ''
  return `https://wa.me/?text=${encodeURIComponent(`Fiz ${pontos.toLocaleString('pt-BR')} pontos derrapando ${nome}. Duvido você passar! ${onde}https://jogarena.pages.dev/jogar/${jogo}/#meta=${pontos}${dia ? `&dia=${dia}` : ''}`)}`
}

/** Convite do Mar Bravo. Com o dia, quem recebe encontra os mesmos botes no comeco. */
export const conviteDoMar = (salvos: number, dia: number | null): string =>
  `https://wa.me/?text=${encodeURIComponent(`Resgatei ${lerValor('mar-bravo', salvos)} no Mar Bravo. Duvido você passar! https://jogarena.pages.dev/jogar/mar-bravo/#meta=${salvos}${dia ? `&dia=${dia}` : ''}`)}`

let memoria = '' // aba anonima: vale enquanto a pagina estiver aberta
const ler = (chave: string): string => { try { return localStorage.getItem(chave) ?? '' } catch { return '' } }
const gravar = (chave: string, valor: string): void => { try { localStorage.setItem(chave, valor) } catch { /* idem */ } }
/** Aceita qualquer coisa que esteja guardada: o que nao fizer sentido volta ao comeco. */
export function abrirGuardado(texto: string): Guardado {
  let g: Partial<Guardado> = {}
  try { const v: unknown = JSON.parse(texto || '{}'); if (v && typeof v === 'object') g = v as Partial<Guardado> } catch { /* estragado */ }
  const numeros = (v: unknown): number[] => Array.isArray(v) ? v.filter(n => Number.isInteger(n)) : []
  return {
    cartas: g.cartas && typeof g.cartas === 'object' && !Array.isArray(g.cartas) ? g.cartas : {}, dias: numeros(g.dias), vencidos: Number(g.vencidos) || 0,
    hoje: g.hoje && Array.isArray(g.hoje.jogos) ? g.hoje : { dia: 0, jogos: [] },
  }
}
const carregar = () => abrirGuardado(ler('jogarena.album') || memoria)
function salvar(g: Guardado) { memoria = JSON.stringify(g); gravar('jogarena.album', memoria) }

/** Dias seguidos vencendo desafios. O de hoje ainda pode faltar. */
export function diasSeguidos(dias: number[], hoje: number): number {
  let d = dias.includes(hoje) ? hoje : hoje - 1, n = 0
  while (dias.includes(d)) { n++; d-- }
  return n
}
function conquistar(g: Guardado, hoje: number, valores: Partial<Record<Jogo, number>>): string[] {
  const seguidos = diasSeguidos(g.dias, hoje), novas: string[] = []
  const regras: Record<string, boolean> = { 'desafio-1': g.vencidos >= 1, 'desafio-10': g.vencidos >= 10, dupla: g.hoje.jogos.length >= 2, 'dias-3': seguidos >= 3, 'dias-7': seguidos >= 7 }
  for (const c of CONQUISTAS) {
    if (g.cartas[c.id] || !(c.jogo ? (valores[c.jogo] ?? 0) >= c.valor! : regras[c.id])) continue
    g.cartas[c.id] = hoje
    novas.push(c.nome)
  }
  return novas
}
/** Fim da partida (ou de uma onda). dia: o do desafio, ou null em partida livre. Devolve o que a pessoa acabou de ganhar. */
export function registrar(jogo: Jogo, valor: number, dia: number | null): Resultado {
  const g = carregar(), novas: string[] = [], meta = dia ? desafioDe(jogo, dia).meta : 0, venceu = meta > 0 && valor >= meta
  if (dia) {
    const [d, melhor] = ler(`${jogo}.desafio`).split(':').map(Number)
    if (d !== dia || !(melhor! >= valor)) gravar(`${jogo}.desafio`, `${dia}:${valor}`)
    if (venceu) {
      if (g.hoje.dia !== dia) g.hoje = { dia, jogos: [] }
      if (!g.hoje.jogos.includes(jogo)) { g.hoje.jogos.push(jogo); g.vencidos++ }
      if (!g.dias.includes(dia)) g.dias = [...g.dias, dia].slice(-60)
      const carta = cartaDoDia(dia)
      if (!g.cartas[carta.id]) { g.cartas[carta.id] = dia; novas.push(carta.nome) }
    }
  }
  novas.push(...conquistar(g, dia ?? diaDeHoje(), { [jogo]: valor }))
  if (novas.length || venceu) salvar(g)
  return { novas, meta, venceu }
}
/** Para quem ja tinha recorde antes das cartas. Devolve verdadeiro se algo mudou. */
export function conferirRecordes(): boolean {
  const g = carregar(), novas = conquistar(g, diaDeHoje(), { brasa: Number(ler('brasa.recorde')), poeira: Number(ler('poeira.recorde')), cerejeira: Number(ler('cerejeira.recorde')), 'mar-bravo': Number(ler('mar-bravo.recorde')) })
  if (novas.length) salvar(g)
  return novas.length > 0
}
/** Para o "Continue jogando" da pagina inicial. */
export const comecou = (jogo: Jogo): void => gravar('jogarena.ultimo', jogo)

/** O que dizer no resultado; vazio quando nao ha novidade. */
export function fraseDoResultado(jogo: Jogo, r: Resultado): string {
  const partes: string[] = []
  if (r.meta) partes.push(r.venceu ? 'Você venceu o desafio de hoje!' : `Para vencer o desafio de hoje, ${jogo === 'brasa' ? `chegue à onda ${r.meta}` : jogo === 'mar-bravo' ? `resgate ${lerValor(jogo, r.meta)}` : `faça ${lerValor(jogo, r.meta)}`}.`)
  if (r.novas.length) partes.push(`${r.novas.length > 1 ? 'Cartas novas' : 'Carta nova'}: ${r.novas.join(', ')}.`)
  return partes.join(' ')
}
