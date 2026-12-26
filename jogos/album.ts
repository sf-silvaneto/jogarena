// Desafios do dia, cartas e conquistas. O site, os jogos e os testes usam este mesmo arquivo; por isso ele nao importa nada
// (o Brasa recebe uma copia sem os tipos, na montagem). Fica tudo no aparelho.
// Album do mes: cada dia do mes tem o seu bicho, e cada bicho entra uma vez por mes. Nada e sorteado nem se perde por faltar:
// a carta aparece antes de jogar, e cada desafio a mais no mesmo dia recupera um bicho que ficou para tras.
export type Jogo = 'brasa' | 'poeira' | 'cerejeira' | 'mar-bravo'
export interface Guardado { cartas: Record<string, number>; dias: number[]; vencidos: number; hoje: { dia: number; jogos: string[]; /** Os bichos ganhos hoje, para mostrar todos. */ cartas?: string[] }; /** Por mes ("202612"), um bit para cada bicho ganho. */ meses: Record<string, number> }
export interface Resultado { novas: string[]; meta: number; venceu: boolean }

/** Dia no horario de Brasilia. A mesma conta existe em servidor/ranking.ts e no Brasa. */
export const diaDeHoje = (agora = Date.now()): number => Math.floor((agora - 3 * 3600000) / 86400000)

export const BICHOS = [
  { id: 'capivara', nome: 'Capivara' }, { id: 'onca', nome: 'Onça-pintada' }, { id: 'tucano', nome: 'Tucano' }, { id: 'tatu', nome: 'Tatu-bola' },
  { id: 'boto', nome: 'Boto-cor-de-rosa' }, { id: 'jabuti', nome: 'Jabuti' }, { id: 'arara', nome: 'Arara-azul' }, { id: 'coruja', nome: 'Corujinha-do-mato' },
  { id: 'lobo', nome: 'Lobo-guará' }, { id: 'perereca', nome: 'Perereca' }, { id: 'baleia', nome: 'Baleia-jubarte' }, { id: 'mico', nome: 'Mico-leão-dourado' },
  { id: 'tamandua', nome: 'Tamanduá-bandeira' }, { id: 'bemtevi', nome: 'Bem-te-vi' }, { id: 'jacare', nome: 'Jacaré' }, { id: 'preguica', nome: 'Bicho-preguiça' },
  { id: 'guara', nome: 'Guará' }, { id: 'quati', nome: 'Quati' }, { id: 'tartaruga', nome: 'Tartaruga-marinha' }, { id: 'jaguatirica', nome: 'Jaguatirica' },
  { id: 'borboleta', nome: 'Borboleta-azul' }, { id: 'anta', nome: 'Anta' }, { id: 'guaiamum', nome: 'Guaiamum' }, { id: 'sabia', nome: 'Sabiá-laranjeira' },
  { id: 'peixe-boi', nome: 'Peixe-boi' }, { id: 'sagui', nome: 'Sagui' }, { id: 'sucuri', nome: 'Sucuri' }, { id: 'cutia', nome: 'Cutia' },
  { id: 'harpia', nome: 'Harpia' }, { id: 'ariranha', nome: 'Ariranha' }, { id: 'urubu-rei', nome: 'Urubu-rei' },
]
export const CONQUISTAS: { id: string; nome: string; como: string; jogo?: Jogo; valor?: number }[] = [
  { id: 'brasa-5', nome: 'Fogo aceso', como: 'Chegue à onda 5 em Defenda o Fogo', jogo: 'brasa', valor: 5 },
  { id: 'brasa-10', nome: 'Guarda da brasa', como: 'Chegue à onda 10 em Defenda o Fogo', jogo: 'brasa', valor: 10 },
  { id: 'brasa-20', nome: 'Fogo que não apaga', como: 'Chegue à onda 20 em Defenda o Fogo', jogo: 'brasa', valor: 20 },
  { id: 'poeira-bronze', nome: 'Bronze na serra', como: 'Faça 4 mil pontos em Drift na Serra', jogo: 'poeira', valor: 4000 },
  { id: 'poeira-prata', nome: 'Prata na serra', como: 'Faça 10 mil pontos em Drift na Serra', jogo: 'poeira', valor: 10000 },
  { id: 'poeira-ouro', nome: 'Ouro na serra', como: 'Faça 18 mil pontos em Drift na Serra', jogo: 'poeira', valor: 18000 },
  { id: 'cerejeira-bronze', nome: 'Bronze no lago', como: 'Faça 4 mil pontos em Drift no Lago', jogo: 'cerejeira', valor: 4000 },
  { id: 'cerejeira-prata', nome: 'Prata no lago', como: 'Faça 10 mil pontos em Drift no Lago', jogo: 'cerejeira', valor: 10000 },
  { id: 'cerejeira-ouro', nome: 'Ouro no lago', como: 'Faça 18 mil pontos em Drift no Lago', jogo: 'cerejeira', valor: 18000 },
  { id: 'mar-bronze', nome: 'Primeiro farol', como: 'Leve 5 pescadores ao farol em Resgate no Temporal', jogo: 'mar-bravo', valor: 5 },
  { id: 'mar-prata', nome: 'Porto seguro', como: 'Leve 10 pescadores ao farol em Resgate no Temporal', jogo: 'mar-bravo', valor: 10 },
  { id: 'mar-ouro', nome: 'Dono do temporal', como: 'Leve 16 pescadores ao farol em Resgate no Temporal', jogo: 'mar-bravo', valor: 16 },
  { id: 'desafio-1', nome: 'Topei', como: 'Vença um desafio do dia' },
  { id: 'desafio-10', nome: 'Já virou costume', como: 'Vença dez desafios do dia' },
  { id: 'dupla', nome: 'Dose dupla', como: 'Vença dois desafios no mesmo dia' },
  { id: 'tripla', nome: 'Tarde de jogos', como: 'Vença três desafios no mesmo dia' },
  { id: 'dias-3', nome: 'Três dias', como: 'Vença desafios em três dias, seguidos ou não' },
  { id: 'dias-7', nome: 'Semana cheia', como: 'Vença desafios em sete dias, seguidos ou não' },
  { id: 'mes-10', nome: 'Bando reunido', como: 'Junte 10 bichos no mesmo mês' },
  { id: 'mes-20', nome: 'Mata viva', como: 'Junte 20 bichos no mesmo mês' },
  { id: 'mes-cheio', nome: 'Página completa', como: 'Junte todos os bichos de um mês' },
]

/** Ano, mes (1 a 12), dia do mes, tamanho do mes e a chave usada em "meses". */
export function dataDe(dia: number): { ano: number; mes: number; diaDoMes: number; tamanho: number; chave: string } {
  const d = new Date(dia * 86400000), ano = d.getUTCFullYear(), mes = d.getUTCMonth() + 1
  return { ano, mes, diaDoMes: d.getUTCDate(), tamanho: new Date(Date.UTC(ano, mes, 0)).getUTCDate(), chave: String(ano * 100 + mes) }
}
export const cartaDoDia = (dia: number) => BICHOS[dataDe(dia).diaDoMes - 1]!
/** Se o bicho (0 a 30) ja entrou no mes daquele dia. */
export const temNoMes = (g: Pick<Guardado, 'meses'>, dia: number, indice: number): boolean => ((g.meses[dataDe(dia).chave] ?? 0) >> indice & 1) === 1
export function contarMes(marcas: number, tamanho = 31): number { let n = 0; for (let i = 0; i < tamanho; i++) n += marcas >> i & 1; return n }
/** Em quantos meses o bicho foi ganho: na segunda vez a carta vira prata, na terceira ouro, na sexta lendaria. */
export const vezes = (g: Pick<Guardado, 'meses'>, indice: number): number => Object.values(g.meses).filter(m => m >> indice & 1).length
export const brilho = (n: number): '' | 'prata' | 'ouro' | 'lendária' => n >= 6 ? 'lendária' : n >= 3 ? 'ouro' : n === 2 ? 'prata' : ''
/** O bicho que o proximo desafio vencido hoje da: o do dia ou, se ele ja entrou, o ultimo que ficou para tras no mes. Nulo se nao falta nenhum. */
export function proximaCarta(g: Pick<Guardado, 'meses'>, dia: number): { id: string; nome: string; indice: number } | null {
  for (let i = dataDe(dia).diaDoMes - 1; i >= 0; i--) if (!temNoMes(g, dia, i)) return { ...BICHOS[i]!, indice: i }
  return null
}

/** Os bichos ganhos hoje, na ordem do mes. Quem ganhou antes de a lista existir, ou trouxe o progresso de outro aparelho, ve so o do dia. */
export function cartasDeHoje(g: Pick<Guardado, 'meses' | 'hoje'>, dia: number): { id: string; nome: string }[] {
  const ids: unknown = g.hoje.dia === dia ? g.hoje.cartas : null, ganhas = Array.isArray(ids) ? BICHOS.filter(b => ids.includes(b.id)) : []
  return ganhas.length ? ganhas : temNoMes(g, dia, dataDe(dia).diaDoMes - 1) ? [cartaDoDia(dia)] : []
}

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
/** A meta desta partida, para a primeira tela de cada jogo. amigo: a marca de quem desafiou, ou zero. Nulo em partida livre. */
export function metaDaPartida(jogo: Jogo, amigo: number, dia: number): { titulo: string; texto: string } | null {
  const alvo = dia ? lerValor(jogo, desafioDe(jogo, dia).meta) : '', carta = dia && dia === diaDeHoje() ? proximaCarta(carregar(), dia) : null
  if (amigo) return { titulo: jogo === 'brasa' ? `Passe da ${lerValor(jogo, amigo)}` : `${jogo === 'mar-bravo' ? 'Resgate' : 'Faça'} mais de ${lerValor(jogo, amigo)}`, texto: `Você foi desafiado!${carta ? ` ${jogo === 'brasa' ? 'Na' : 'Com'} ${alvo}, ganha a carta ${carta.nome}.` : ''}` }
  if (!dia) return null
  return { titulo: jogo === 'brasa' ? `Chegue à ${alvo}` : jogo === 'mar-bravo' ? `Resgate ${alvo}` : `Faça ${alvo} em uma volta`, texto: dia !== diaDeHoje() ? 'Desafio de outro dia: não dá mais carta.' : carta ? `Desafio de hoje. Vale a carta ${carta.nome}.` : 'Desafio de hoje.' }
}
/** Convite das corridas. O do Brasa fica em 63-partida.js e site/src/desafio.ts. */
export function conviteDaCorrida(jogo: 'poeira' | 'cerejeira', pontos: number, dia: number | null): string {
  const nome = jogo === 'poeira' ? 'Drift na Serra' : 'Drift no Lago', onde = jogo === 'cerejeira' ? 'Abra no computador: ' : ''
  return `https://wa.me/?text=${encodeURIComponent(`Fiz ${pontos.toLocaleString('pt-BR')} pontos no jogo ${nome}. Duvido você passar! ${onde}https://jogarena.pages.dev/jogar/${jogo}/#meta=${pontos}${dia ? `&dia=${dia}` : ''}`)}`
}

/** Convite do Mar Bravo. Com o dia, quem recebe encontra os mesmos botes no comeco. */
export const conviteDoMar = (salvos: number, dia: number | null): string =>
  `https://wa.me/?text=${encodeURIComponent(`Resgatei ${lerValor('mar-bravo', salvos)} no jogo Resgate no Temporal. Duvido você passar! https://jogarena.pages.dev/jogar/mar-bravo/#meta=${salvos}${dia ? `&dia=${dia}` : ''}`)}`

/** Para chamar amigos depois de entrar no ranking: o lugar de hoje e o mesmo desafio. Vale para os quatro jogos. */
export function conviteDoRanking(jogo: Jogo, posicao: number, pontos: number, dia: number): string {
  const nome = { brasa: 'Defenda o Fogo', poeira: 'Drift na Serra', cerejeira: 'Drift no Lago', 'mar-bravo': 'Resgate no Temporal' }[jogo], onde = jogo === 'cerejeira' ? 'Abra no computador: ' : ''
  const link = `https://jogarena.pages.dev/jogar/${jogo}/#${jogo === 'brasa' ? `semente=${dia}&meta=${pontos}` : `meta=${pontos}&dia=${dia}`}`
  return `https://wa.me/?text=${encodeURIComponent(`Estou em ${posicao}º lugar hoje no ranking do jogo ${nome}, com ${jogo === 'brasa' ? 'a ' : ''}${lerValor(jogo, pontos)}. Duvido você passar! ${onde}${link}`)}`
}

let memoria = '' // aba anonima: vale enquanto a pagina estiver aberta
const ler = (chave: string): string => { try { return localStorage.getItem(chave) ?? '' } catch { return '' } }
const gravar = (chave: string, valor: string): void => { try { localStorage.setItem(chave, valor) } catch { /* idem */ } }
/** Aceita qualquer coisa que esteja guardada: o que nao fizer sentido volta ao comeco. */
export function abrirGuardado(texto: string): Guardado {
  let g: Partial<Guardado> = {}
  try { const v: unknown = JSON.parse(texto || '{}'); if (v && typeof v === 'object') g = v as Partial<Guardado> } catch { /* estragado */ }
  const numeros = (v: unknown): number[] => Array.isArray(v) ? v.filter(n => Number.isInteger(n)) : []
  const cartas = g.cartas && typeof g.cartas === 'object' && !Array.isArray(g.cartas) ? g.cartas : {}, meses: Record<string, number> = {}
  if (g.meses && typeof g.meses === 'object') for (const [m, n] of Object.entries(g.meses)) if (/^20\d\d(0[1-9]|1[0-2])$/.test(m) && Number.isInteger(n) && n > 0 && n < 2 ** 31) meses[m] = n
  // Bicho ganho antes do album do mes entra no mes em que foi ganho.
  BICHOS.forEach((b, i) => { const dia = cartas[b.id]; if (Number.isInteger(dia) && dia! > 20000 && dia! < 60000) { const { chave } = dataDe(dia!); meses[chave] = (meses[chave] ?? 0) | 1 << i } })
  return {
    cartas, meses, dias: numeros(g.dias), vencidos: Number(g.vencidos) || 0,
    hoje: g.hoje && Array.isArray(g.hoje.jogos) ? g.hoje : { dia: 0, jogos: [] },
  }
}
const carregar = () => abrirGuardado(ler('jogarena.album') || memoria)
function salvar(g: Guardado) { memoria = JSON.stringify(g); gravar('jogarena.album', memoria) }

function conquistar(g: Guardado, hoje: number, valores: Partial<Record<Jogo, number>>): string[] {
  const novas: string[] = [], noMes = (n: number) => Object.values(g.meses).some(m => contarMes(m) >= n)
  const regras: Record<string, boolean> = { 'desafio-1': g.vencidos >= 1, 'desafio-10': g.vencidos >= 10, dupla: g.hoje.jogos.length >= 2, 'dias-3': g.dias.length >= 3, 'dias-7': g.dias.length >= 7, tripla: g.hoje.jogos.length >= 3,
    'mes-10': noMes(10), 'mes-20': noMes(20), 'mes-cheio': Object.entries(g.meses).some(([m, n]) => { const t = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(4)), 0)).getUTCDate(); return contarMes(n, t) >= t }) }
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
      if (!g.dias.includes(dia)) g.dias = [...g.dias, dia].slice(-60)
      if (!g.hoje.jogos.includes(jogo)) {
        g.hoje.jogos.push(jogo); g.vencidos++
        const carta = proximaCarta(g, dia)
        if (carta) {
          g.hoje.cartas = [...cartasDeHoje(g, dia).map(c => c.id), carta.id]
          const { chave } = dataDe(dia); g.meses[chave] = (g.meses[chave] ?? 0) | 1 << carta.indice; g.cartas[carta.id] ??= dia
          const b = brilho(vezes(g, carta.indice)); novas.push(b ? `${carta.nome} (${b})` : carta.nome)
        }
      }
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
