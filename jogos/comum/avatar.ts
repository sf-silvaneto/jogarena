// O avatar: um bicho ganho, com fundo, enfeite e moldura liberados pelas conquistas. Nada se compra nem é sorteado.
// O site e o servidor usam este arquivo. Guardado como texto: "onca.mar.coroa.ouro".
import { andamento, BICHOS, CONQUISTAS, type Conquista, type Guardado, type Jogo } from './album.ts'

/** Sem "carta", é de todo mundo desde o começo. Com "ou", tantos desafios do dia vencidos também liberam: é a saída de quem só joga no celular.
 * Cada conquista dá uma peça, e só uma, então a peça difícil é sempre a da conquista difícil. O teste confere. */
export interface Peca { id: string; nome: string; carta?: string; ou?: number }
export const PARTES = {
  bicho: [{ id: 'caramelo', nome: 'Caramelo' }, { id: 'gato', nome: 'Gato' }, { id: 'galinha', nome: 'Galinha' }, ...BICHOS.map(b => ({ ...b, carta: b.id }))] as Peca[],
  fundo: [
    { id: 'uva', nome: 'Uva' }, { id: 'goiaba', nome: 'Goiaba' }, { id: 'ceu', nome: 'Céu' }, { id: 'folha', nome: 'Folha' },
    { id: 'fogueira', nome: 'Fogueira', carta: 'defenda-o-fogo-5' }, { id: 'serra', nome: 'Serra', carta: 'drift-na-serra-bronze' }, { id: 'mar', nome: 'Mar', carta: 'resgate-no-temporal-bronze' }, { id: 'petalas', nome: 'Pétalas', carta: 'drift-no-lago-bronze', ou: 5 },
    { id: 'chegada', nome: 'Chegada', carta: 'drift-na-serra-volta' }, { id: 'lago', nome: 'Lago', carta: 'drift-no-lago-volta', ou: 3 },
    { id: 'noite', nome: 'Noite estrelada', carta: 'desafio-10' }, { id: 'mata', nome: 'Mata', carta: 'mes-10' }, { id: 'neve', nome: 'Montanha nevada', carta: 'drift-no-lago-combo', ou: 12 },
    { id: 'confete', nome: 'Confete', carta: 'desafio-50' }, { id: 'pista', nome: 'Pista', carta: 'drift-na-serra-metros' }, { id: 'castelo', nome: 'Castelo', carta: 'defenda-o-fogo-intacto' }, { id: 'farol', nome: 'Farol', carta: 'resgate-no-temporal-frota' }, { id: 'pegadas', nome: 'Pegadas', carta: 'colecao' },
    { id: 'caderno', nome: 'Caderno', carta: 'desenhe-e-corra-traco' }, { id: 'ponte', nome: 'Ponte', carta: 'desenhe-e-corra-ponte' }, { id: 'traco', nome: 'Traço de ouro', carta: 'desenhe-e-corra-craque' },
    { id: 'bambuzal', nome: 'Bambuzal', carta: 'samurai-saltador-bronze' }, { id: 'lanternas', nome: 'Lanternas', carta: 'samurai-saltador-lanterna' }, { id: 'templo', nome: 'Templo na neve', carta: 'samurai-saltador-sino' },
    { id: 'baia', nome: 'Baía', carta: 'voo-na-costa-bronze' }, { id: 'aeros', nome: 'Aros no céu', carta: 'voo-na-costa-percurso' },
    { id: 'tinta', nome: 'Rio de tinta', carta: 'axolote-na-tinta-bronze' }, { id: 'coral', nome: 'Bosque de coral', carta: 'axolote-na-tinta-mundos' },
    { id: 'casario', nome: 'Casas na ladeira', carta: 'bike-na-ladeira-bronze' }, { id: 'telhados', nome: 'Telhados ao entardecer', carta: 'bike-na-ladeira-limpa' },
    { id: 'cordilheira', nome: 'Montanha nevada', carta: 'rasante-na-montanha-bronze' }, { id: 'outono', nome: 'Mata dourada', carta: 'rasante-na-montanha-limpo' },
    { id: 'nevasca', nome: 'Neve caindo', carta: 'manobras-na-neve-bronze' }, { id: 'amanhecer', nome: 'Amanhecer na serra', carta: 'manobras-na-neve-limpo' },
  ] as Peca[],
  enfeite: [
    { id: 'nada', nome: 'Sem enfeite' }, { id: 'bone', nome: 'Boné', carta: 'desafio-1' }, { id: 'festa', nome: 'Chapéu de festa', carta: 'dupla' }, { id: 'palha', nome: 'Chapéu de palha', carta: 'dias-3' }, { id: 'pescador', nome: 'Chapéu de pescador', carta: 'resgate-no-temporal-cheio' },
    { id: 'chama', nome: 'Chama', carta: 'defenda-o-fogo-10' }, { id: 'oculos', nome: 'Óculos escuros', carta: 'drift-na-serra-prata' }, { id: 'marinheiro', nome: 'Boné de marinheiro', carta: 'resgate-no-temporal-prata' },
    { id: 'flor', nome: 'Flor do lago', carta: 'drift-no-lago-prata', ou: 20 }, { id: 'faixa', nome: 'Faixa de ninja', carta: 'dias-7' }, { id: 'arqueiro', nome: 'Chapéu de arqueiro', carta: 'defenda-o-fogo-abates' }, { id: 'laco', nome: 'Laço', carta: 'reencontro' },
    { id: 'coroa', nome: 'Coroa', carta: 'mes-20' }, { id: 'mago', nome: 'Chapéu de mago', carta: 'defenda-o-fogo-chefes' }, { id: 'floral', nome: 'Coroa de flores', carta: 'drift-no-lago-limpa', ou: 30 }, { id: 'fone', nome: 'Fone de ouvido', carta: 'dias-30' },
    { id: 'elmo', nome: 'Elmo', carta: 'defenda-o-fogo-30' }, { id: 'capacete', nome: 'Capacete de piloto', carta: 'drift-na-serra-mestre' }, { id: 'quepe', nome: 'Quepe de capitão', carta: 'resgate-no-temporal-lenda' },
    { id: 'lapis', nome: 'Lápis na orelha', carta: 'desenhe-e-corra-bronze' }, { id: 'viseira', nome: 'Viseira', carta: 'desenhe-e-corra-prata' }, { id: 'louros', nome: 'Coroa de louros', carta: 'desenhe-e-corra-venceu' },
    { id: 'coque', nome: 'Coque', carta: 'samurai-saltador-seguidos' }, { id: 'kabuto', nome: 'Elmo de samurai', carta: 'samurai-saltador-mestre' },
    { id: 'aviador', nome: 'Gorro de aviador', carta: 'voo-na-costa-limpa' }, { id: 'asas', nome: 'Boina de asas', carta: 'voo-na-costa-mestre' },
    { id: 'guelras', nome: 'Guelras de axolote', carta: 'axolote-na-tinta-prata' }, { id: 'boina', nome: 'Boina de pintor', carta: 'axolote-na-tinta-mestre' },
    { id: 'ciclista', nome: 'Capacete de ciclista', carta: 'bike-na-ladeira-prata' }, { id: 'gaivota', nome: 'Gaivota folgada', carta: 'bike-na-ladeira-mestre' },
    { id: 'visor', nome: 'Capacete de voo', carta: 'rasante-na-montanha-prata' }, { id: 'argola', nome: 'Aro na cabeça', carta: 'rasante-na-montanha-aros' },
    { id: 'gorro', nome: 'Gorro de lã', carta: 'manobras-na-neve-baloes' }, { id: 'snowboard', nome: 'Óculos de neve', carta: 'manobras-na-neve-prata' },
  ] as Peca[],
  moldura: [
    { id: 'papel', nome: 'Papel' }, { id: 'muralha', nome: 'Muralha', carta: 'defenda-o-fogo-chefe' }, { id: 'selo', nome: 'Selo', carta: 'explorador' },
    { id: 'tracos', nome: 'Costura', carta: 'tripla' }, { id: 'pneu', nome: 'Pneu', carta: 'drift-na-serra-combo' }, { id: 'boia', nome: 'Boia', carta: 'resgate-no-temporal-tarde' },
    { id: 'brasas', nome: 'Brasas', carta: 'defenda-o-fogo-20' }, { id: 'ouro', nome: 'Ouro', carta: 'drift-na-serra-ouro' }, { id: 'ondas', nome: 'Ondas', carta: 'resgate-no-temporal-ouro' }, { id: 'rosa', nome: 'Drift no Lago', carta: 'drift-no-lago-ouro', ou: 40 }, { id: 'trevos', nome: 'Trevos', carta: 'quatro' },
    { id: 'arco', nome: 'Arco-íris', carta: 'mes-cheio' }, { id: 'jardim', nome: 'Jardim', carta: 'drift-no-lago-mestre', ou: 100 }, { id: 'estrelas', nome: 'Estrelas', carta: 'dono' },
    { id: 'zebra', nome: 'Zebra', carta: 'desenhe-e-corra-limpa' }, { id: 'regua', nome: 'Régua', carta: 'desenhe-e-corra-ouro' },
    { id: 'bambu', nome: 'Bambu', carta: 'samurai-saltador-prata' }, { id: 'corte', nome: 'Corte', carta: 'samurai-saltador-fio' }, { id: 'folhas', nome: 'Folhas douradas', carta: 'samurai-saltador-ouro' },
    { id: 'alvo', nome: 'Alvo', carta: 'voo-na-costa-centro' }, { id: 'helice', nome: 'Hélices', carta: 'voo-na-costa-prata' }, { id: 'nuvens', nome: 'Nuvens', carta: 'voo-na-costa-ouro' }, { id: 'penas', nome: 'Penas de harpia', carta: 'voo-na-costa-mira' },
    { id: 'cristais', nome: 'Cristais', carta: 'axolote-na-tinta-cristais' }, { id: 'pingos', nome: 'Pingos', carta: 'axolote-na-tinta-bichos' }, { id: 'pinceis', nome: 'Pincéis', carta: 'axolote-na-tinta-ouro' }, { id: 'mistura', nome: 'Mistura de tintas', carta: 'axolote-na-tinta-mira' },
    { id: 'raios', nome: 'Roda de bicicleta', carta: 'bike-na-ladeira-estrelas' }, { id: 'corrente', nome: 'Corrente', carta: 'bike-na-ladeira-manobras' }, { id: 'bandeirinhas', nome: 'Bandeirinhas', carta: 'bike-na-ladeira-ouro' }, { id: 'cadentes', nome: 'Estrelas cadentes', carta: 'bike-na-ladeira-ceu' },
    { id: 'rabiola', nome: 'Fita ao vento', carta: 'rasante-na-montanha-giros' }, { id: 'aros-de-voo', nome: 'Colar de aros', carta: 'rasante-na-montanha-colar' }, { id: 'pinheiros', nome: 'Pinheiros na neve', carta: 'rasante-na-montanha-ouro' }, { id: 'asas-de-ouro', nome: 'Asas de ouro', carta: 'rasante-na-montanha-mestre' },
    { id: 'flocos', nome: 'Flocos de neve', carta: 'manobras-na-neve-manobras' }, { id: 'baloes', nome: 'Balões', carta: 'manobras-na-neve-festa' }, { id: 'pranchas', nome: 'Pranchas', carta: 'manobras-na-neve-ouro' }, { id: 'neve-de-ouro', nome: 'Neve de ouro', carta: 'manobras-na-neve-mestre' },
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
type Ganhos = Pick<Guardado, 'cartas' | 'vencidos'>
export const liberada = (p: Peca, g: Ganhos): boolean => !p.carta || !!g.cartas[p.carta] || !!p.ou && g.vencidos >= p.ou
export const conquistaDe = (p: Peca): Conquista | undefined => CONQUISTAS.find(c => c.id === p.carta)
/** Como ganhar, em uma ou duas frases. O dia do bicho é o lugar dele na lista do mês. */
export function comoLiberar(p: Peca): string {
  const c = conquistaDe(p), dia = BICHOS.findIndex(b => b.id === p.carta) + 1
  if (c) return p.ou ? `${c.como}. Ou, em qualquer aparelho, vença ${p.ou} desafios do dia` : c.como
  return dia ? `Vença um desafio no dia ${dia} de qualquer mês. Se perder o dia, dá para buscar depois, no mesmo mês` : ''
}
/** O caminho em que a pessoa está mais adiantada. Nulo quando só dá para saber dentro da partida. */
export function quantoFalta(p: Peca, g: Pick<Guardado, 'cartas' | 'meses' | 'dias' | 'vencidos' | 'hoje'>, recordes: Partial<Record<Jogo, number>>): { tem: number; de: number; desafios?: boolean } | null {
  const c = conquistaDe(p), tem = c ? andamento(c, g, recordes) : null
  const jogo = c && tem !== null ? { tem, de: c.valor } : null, desafios = p.ou ? { tem: Math.min(p.ou, g.vencidos), de: p.ou, desafios: true } : null
  return jogo && desafios ? (desafios.tem / desafios.de > jogo.tem / jogo.de ? desafios : jogo) : jogo ?? desafios
}
/** O que uma carta de conquista libera, para mostrar junto dela. */
export function premioDe(carta: string): string {
  for (const p of ['fundo', 'enfeite', 'moldura'] as const) { const x = PARTES[p].find(y => y.carta === carta); if (x) return p === 'enfeite' ? x.nome : `${p === 'fundo' ? 'Fundo' : 'Moldura'} ${x.nome}` }
  return ''
}
