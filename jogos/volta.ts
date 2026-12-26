// O que o Drift na Serra e o Drift no Lago dizem da volta: medalhas, quanto ja foi e o tempo maximo.
const MEDALHAS: [number, string][] = [[18000, 'Ouro'], [10000, 'Prata'], [4000, 'Bronze']]
const numero = (n: number) => n.toLocaleString('pt-BR')
const pontos = (n: number) => `${numero(n)} ${n === 1 ? 'ponto' : 'pontos'}`

export const medalha = (n: number): string => MEDALHAS.find(([m]) => n >= m)?.[1] ?? 'Nenhuma'
/** Vazio para quem ja tem ouro. */
export function faltaParaMedalha(n: number): string {
  const m = [...MEDALHAS].reverse().find(([m]) => n < m)
  return m ? `${m[0] - n === 1 ? 'Falta' : 'Faltam'} ${pontos(m[0] - n)} para a medalha de ${m[1].toLowerCase()}.` : ''
}
/** So chega a 100 quando a volta termina de verdade. */
export const porcento = (parte: number, terminou = false): number => terminou ? 100 : Math.min(99, Math.max(0, Math.floor(parte * 100)))

/** A frase do resultado. A volta pela metade vale os pontos, e isso e sempre dito. */
export function fraseDaVolta(v: { pontos: number; meta: number; novo: boolean; parte: number; terminou: boolean }): string {
  const frase = v.meta ? (v.pontos > v.meta ? `Desafio vencido! Você passou os ${pontos(v.meta)}.` : `${v.meta === v.pontos ? 'Faltou' : 'Faltaram'} ${pontos(v.meta - v.pontos + 1)} para vencer o desafio. Tente de novo!`)
    : v.novo && v.pontos > 0 ? 'Novo recorde!' : v.terminou && v.pontos >= MEDALHAS[0][0] ? 'Volta de mestre!' : ''
  return [frase, v.terminou ? '' : `Você fez ${porcento(v.parte)}% da volta, e os pontos valem.`].filter(Boolean).join(' ') || 'Volta completa!'
}

/** Avisa uma vez, um minuto antes do tempo maximo. Devolve vazio no resto do tempo. */
export function criarAvisoDoTeto(teto: number): (segundos: number) => string {
  let disse = false
  return s => {
    if (s < teto - 60) { disse = false; return '' }
    if (disse) return ''
    disse = true; return 'Falta 1 minuto para esta volta acabar'
  }
}
