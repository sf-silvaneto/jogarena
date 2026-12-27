// A lista do portal, montada a partir de jogos/cadastro.ts, onde ficam o nome, os textos e os números de cada jogo.
import { FICHAS, IDS, REGRAS, type Categoria, type Compatibilidade, type Entrada, type Ficha, type Jogo as Id } from '../../jogos/cadastro.ts';
import { lerValor } from '../../jogos/comum/album.ts';
export { categorias, type Categoria, type Compatibilidade, type Entrada } from '../../jogos/cadastro.ts';

interface Base {
  nome: string;
  imagem: string;
  genero: string;
}
export interface JogoPronto extends Base, Ficha {
  id: Id;
  situacao: 'pronto';
  endereco: string;
  detalhes: string;
  /** A mesma figurinha com 480 px, feita por ferramentas/imagens/miniaturas.mjs. */
  miniatura: string;
  onde: Compatibilidade;
  /** Chave do localStorage em que o jogo guarda o melhor resultado, e como ele se le. */
  chaveRecorde: string;
  pasta: string;
  lerRecorde: (n: number) => string;
}
export interface JogoFuturo extends Base {
  id: string;
  situacao: 'em-breve';
}
export type Jogo = JogoPronto | JogoFuturo;

const pronto = (id: Id): JogoPronto => ({
  ...FICHAS[id], situacao: 'pronto', id, nome: REGRAS[id].nome, pasta: id, onde: REGRAS[id].onde,
  imagem: `/img/${id}-figurinha.webp`, miniatura: `/img/${id}-figurinha-480.webp`, endereco: `/jogar/${id}/`, detalhes: `/jogos/${id}/`,
  chaveRecorde: `${id}.recorde`, lerRecorde: n => lerValor(id, n).replace(/^onda /, 'onda\u00a0'),
});
export const prontos = IDS.map(pronto);
const jogo = (id: Id) => prontos.find(j => j.id === id)!;
export const fogo = jogo('defenda-o-fogo'), serra = jogo('drift-na-serra'), lago = jogo('drift-no-lago'), temporal = jogo('resgate-no-temporal'), desenhe = jogo('desenhe-e-corra'), samurai = jogo('samurai-saltador'), voo = jogo('voo-na-costa'), axolote = jogo('axolote-na-tinta'), bike = jogo('bike-na-ladeira'), rasante = jogo('rasante-na-montanha'), neve = jogo('manobras-na-neve');

export const jogos: Jogo[] = [
  ...prontos,
  { situacao: 'em-breve', id: 'surfe', nome: 'Surfe', genero: 'Manobras na onda', imagem: '/img/vaga-surfe.svg' },
  { situacao: 'em-breve', id: 'ladeira', nome: 'Ladeira', genero: 'Descida de skate', imagem: '/img/vaga-ladeira.svg' },
];

/** A busca, os filtros e os mais jogados só aparecem com esta quantidade de jogos prontos. Com menos, é mais rápido olhar o álbum. */
export const JOGOS_PARA_FILTRAR = 10;
export const muitosJogos = prontos.length >= JOGOS_PARA_FILTRAR;
export interface Procura {
  aparelho: Entrada | null;
  tipo: Categoria | 'favoritos' | null;
  busca: string;
}
export const semProcura: Procura = { aparelho: null, tipo: null, busca: '' };
const simples = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** O que o álbum mostra, com o número de cada figurinha. `naFrente` são os jogos que vêm primeiro; os que virão somem quando há filtro. */
export function montarAlbum(todos: Jogo[], favoritos: string[], naFrente: string[], { aparelho, tipo, busca }: Procura) {
  const procura = simples(busca), achou = (...textos: string[]) => simples(textos.join(' ')).includes(procura);
  const numerados = todos.map((jogo, i) => ({ jogo, numero: i + 1 }));
  const prontos = numerados
    .flatMap(({ jogo, numero }) => (jogo.situacao === 'pronto' ? [{ jogo, numero }] : []))
    .filter(({ jogo: j }) => (!aparelho || j.onde[aparelho]) && (!tipo || (tipo === 'favoritos' ? favoritos.includes(j.id) : j.categoria === tipo)) && achou(j.nome, j.categoria, j.genero, j.resumo))
    .sort((a, b) => Number(naFrente.includes(b.jogo.id)) - Number(naFrente.includes(a.jogo.id)));
  const vagas = numerados.flatMap(({ jogo, numero }) => (jogo.situacao === 'em-breve' && !aparelho && !tipo && achou(jogo.nome, jogo.genero) ? [{ jogo, numero }] : []));
  return { prontos, vagas };
}

/** A arte em dois tamanhos: o navegador baixa a grande (2560 px) só em tela grande ou muito nítida. */
export const tamanhosDaArte = (arte: string) => `${arte}.webp 1600w, ${arte}-grande.webp 2560w`;
