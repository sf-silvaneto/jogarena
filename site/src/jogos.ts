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

const pronto = (id: Id): JogoPronto => ({
  ...FICHAS[id], id, nome: REGRAS[id].nome, pasta: id, onde: REGRAS[id].onde,
  imagem: `/img/${id}-figurinha.webp`, miniatura: `/img/${id}-figurinha-480.webp`, endereco: `/jogar/${id}/`, detalhes: `/jogos/${id}/`,
  chaveRecorde: `${id}.recorde`, lerRecorde: n => lerValor(id, n).replace(/^onda /, 'onda\u00a0'),
});
export const prontos = IDS.map(pronto);
const jogo = (id: Id) => prontos.find(j => j.id === id)!;
export const fogo = jogo('defenda-o-fogo'), serra = jogo('drift-na-serra'), lago = jogo('drift-no-lago'), temporal = jogo('resgate-no-temporal'), desenhe = jogo('desenhe-e-corra'), samurai = jogo('samurai-saltador'), voo = jogo('voo-na-costa'), axolote = jogo('axolote-na-tinta'), bike = jogo('bike-na-ladeira'), rasante = jogo('rasante-na-montanha'), neve = jogo('manobras-na-neve'), kart = jogo('kart-dos-bichos'), rali = jogo('rali-na-chuva'), robos = jogo('robos-no-subsolo'), farol = jogo('do-lago-ao-farol'), canion = jogo('saltos-no-canion'), duelo = jogo('duelo-de-dragoes'), ilha = jogo('vida-na-ilha'), pesca = jogo('pesca-em-alto-mar'), moto = jogo('moto-a-mil'), monstro = jogo('monstro-guloso');

/** De quantos MB em diante a página avisa que o jogo é pesado e pede Wi-Fi. */
export const PESADO = 10;
/** Baixa pouco e roda em celular simples, pela medida de docs/desempenho.md. */
export const leve = (j: JogoPronto) => !!j.onde.celular && !j.medio && j.peso <= 2;
/** A busca, os filtros e os mais jogados só aparecem com esta quantidade de jogos prontos. Com menos, é mais rápido olhar o álbum. */
export const JOGOS_PARA_FILTRAR = 10;
export const muitosJogos = prontos.length >= JOGOS_PARA_FILTRAR;
export interface Procura {
  aparelho: Entrada | null;
  tipo: Categoria | 'favoritos' | 'leves' | null;
  busca: string;
}
export const semProcura: Procura = { aparelho: null, tipo: null, busca: '' };
const simples = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** O lugar de um jogo na lista: os favoritos na frente, o mais novo primeiro, e os outros na ordem de sempre. */
export const lugarDoFavorito = (favoritos: string[], id: string) => { const i = favoritos.lastIndexOf(id); return i < 0 ? favoritos.length : favoritos.length - 1 - i; };
/** O favorito vem primeiro, e o que não abre neste aparelho, por último: na tela e para quem usa teclado ou leitor. */
export function emOrdem(jogos: JogoPronto[], favoritos: string[], toque: boolean): JogoPronto[] {
  const peso = (j: JogoPronto) => (toque && !j.onde.celular ? 100 : 0) + lugarDoFavorito(favoritos, j.id);
  return [...jogos].sort((a, b) => peso(a) - peso(b));
}
/** O que o álbum mostra, com os favoritos primeiro. */
export function montarAlbum(todos: JogoPronto[], favoritos: string[], { aparelho, tipo, busca }: Procura, toque = false) {
  const procura = simples(busca), achou = (...textos: string[]) => simples(textos.join(' ')).includes(procura);
  return emOrdem(todos
    .filter(j => (!aparelho || j.onde[aparelho]) && (!tipo || (tipo === 'favoritos' ? favoritos.includes(j.id) : tipo === 'leves' ? leve(j) : j.categoria === tipo)) && achou(j.nome, j.categoria, j.genero, j.resumo)), favoritos, toque);
}

/** A arte em dois tamanhos: o navegador baixa a grande (2560 px) só em tela grande ou muito nítida. */
export const tamanhosDaArte = (arte: string) => `${arte}.webp 1600w, ${arte}-grande.webp 2560w`;
