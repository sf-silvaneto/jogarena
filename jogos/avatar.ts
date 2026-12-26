// O avatar: um bicho ganho, com fundo, enfeite e moldura liberados pelas conquistas. Nada se compra nem é sorteado.
// O site e o servidor usam este arquivo. Guardado como texto: "onca.mar.coroa.ouro".
import { BICHOS, CONQUISTAS } from './album.ts'

/** Sem "carta", é de todo mundo desde o começo. */
export interface Peca { id: string; nome: string; carta?: string }
export const PARTES = {
  bicho: [{ id: 'caramelo', nome: 'Caramelo' }, ...BICHOS.map(b => ({ ...b, carta: b.id }))] as Peca[],
  fundo: [
    { id: 'uva', nome: 'Uva' }, { id: 'goiaba', nome: 'Goiaba' }, { id: 'ceu', nome: 'Céu' }, { id: 'folha', nome: 'Folha' },
    { id: 'fogueira', nome: 'Fogueira', carta: 'brasa-5' }, { id: 'serra', nome: 'Serra', carta: 'poeira-bronze' }, { id: 'mar', nome: 'Mar', carta: 'mar-bronze' },
    { id: 'petalas', nome: 'Pétalas', carta: 'cerejeira-bronze' }, { id: 'noite', nome: 'Noite estrelada', carta: 'desafio-10' }, { id: 'mata', nome: 'Mata', carta: 'mes-10' }, { id: 'confete', nome: 'Confete', carta: 'desafio-50' }, { id: 'pista', nome: 'Pista', carta: 'poeira-metros' },
  ] as Peca[],
  enfeite: [
    { id: 'nada', nome: 'Sem enfeite' }, { id: 'bone', nome: 'Boné', carta: 'desafio-1' }, { id: 'festa', nome: 'Chapéu de festa', carta: 'dupla' }, { id: 'palha', nome: 'Chapéu de palha', carta: 'dias-3' },
    { id: 'chama', nome: 'Chama', carta: 'brasa-10' }, { id: 'oculos', nome: 'Óculos escuros', carta: 'poeira-prata' }, { id: 'marinheiro', nome: 'Boné de marinheiro', carta: 'mar-prata' },
    { id: 'flor', nome: 'Flor de cerejeira', carta: 'cerejeira-prata' }, { id: 'faixa', nome: 'Faixa de ninja', carta: 'dias-7' }, { id: 'coroa', nome: 'Coroa', carta: 'mes-20' },
    { id: 'elmo', nome: 'Elmo', carta: 'brasa-30' }, { id: 'capacete', nome: 'Capacete de piloto', carta: 'poeira-mestre' }, { id: 'quepe', nome: 'Quepe de capitão', carta: 'mar-lenda' },
  ] as Peca[],
  moldura: [
    { id: 'papel', nome: 'Papel' }, { id: 'tracos', nome: 'Costura', carta: 'tripla' }, { id: 'brasas', nome: 'Brasas', carta: 'brasa-20' }, { id: 'ouro', nome: 'Ouro', carta: 'poeira-ouro' },
    { id: 'ondas', nome: 'Ondas', carta: 'mar-ouro' }, { id: 'rosa', nome: 'Cerejeira', carta: 'cerejeira-ouro' }, { id: 'arco', nome: 'Arco-íris', carta: 'mes-cheio' },
    { id: 'jardim', nome: 'Jardim', carta: 'cerejeira-mestre' }, { id: 'estrelas', nome: 'Estrelas', carta: 'dono' },
  ] as Peca[],
}
export type Parte = keyof typeof PARTES
export type Avatar = Record<Parte, string>
const ORDEM: Parte[] = ['bicho', 'fundo', 'enfeite', 'moldura']

/** Aceita qualquer coisa: o que não existe vira a peça inicial. */
export function abrirAvatar(v: unknown): Avatar {
  const t = typeof v === 'string' && v.length < 80 ? v.split('.') : []
  return Object.fromEntries(ORDEM.map((p, i) => [p, (PARTES[p].find(x => x.id === t[i]) ?? PARTES[p][0]!).id])) as Avatar
}
export const fecharAvatar = (a: Avatar): string => ORDEM.map(p => a[p]).join('.')
export const limparAvatar = (v: unknown): string => fecharAvatar(abrirAvatar(v))
export const liberada = (p: Peca, cartas: Record<string, number>): boolean => !p.carta || !!cartas[p.carta]
export const comoLiberar = (p: Peca): string => CONQUISTAS.find(c => c.id === p.carta)?.como ?? 'Vença o desafio do dia deste bicho'
/** O que uma carta de conquista libera, para mostrar junto dela. */
export function premioDe(carta: string): string {
  for (const p of ['fundo', 'enfeite', 'moldura'] as const) { const x = PARTES[p].find(y => y.carta === carta); if (x) return p === 'enfeite' ? x.nome : `${p === 'fundo' ? 'Fundo' : 'Moldura'} ${x.nome}` }
  return ''
}
