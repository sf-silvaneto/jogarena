// Cadastro único dos jogos. A página inicial é montada a partir daqui.
interface Base {
  id: string;
  nome: string;
  imagem: string;
  /** Que tipo de jogo é, em duas a quatro palavras, para quem nunca ouviu o nome. */
  genero: string;
}
export type Entrada = 'celular' | 'computador' | 'controle';
/** Quem falta não funciona. Use 'em-teste' enquanto ninguém jogou assim em um aparelho de verdade. */
export type Compatibilidade = Partial<Record<Entrada, 'sim' | 'em-teste'>>;
export const categorias = ['Estratégia', 'Corrida', 'Aventura'] as const;
export type Categoria = (typeof categorias)[number];
export interface JogoPronto extends Base {
  categoria: Categoria;
  situacao: 'pronto';
  endereco: string;
  detalhes: string;
  /** Duas frases: o que se faz e o que faz pontuar ou dá graça. Só sobre o jogo; aparelho e peso ficam na página dele. */
  resumo: string;
  onde: Compatibilidade;
  /** O que aparece no jogo, para os pais decidirem. Uma ou duas frases. */
  paraPais: string;
  /** Quanto baixa na primeira visita, em MB. O teste compara com os arquivos montados. */
  peso: number;
  /** Chave do localStorage em que o jogo guarda o melhor resultado, e como ele se le. */
  chaveRecorde: string;
  lerRecorde: (n: number) => string;
}
export interface JogoFuturo extends Base {
  situacao: 'em-breve';
}
export type Jogo = JogoPronto | JogoFuturo;

export const brasa: JogoPronto = {
  situacao: 'pronto',
  id: 'brasa',
  categoria: 'Estratégia',
  nome: 'Defenda o Fogo',
  genero: 'Defesa de torre',
  imagem: '/img/brasa-figurinha.webp',
  endereco: '/jogar/brasa/',
  detalhes: '/jogos/brasa/',
  resumo: 'Construa torres e não deixe os monstros apagarem o fogo. O desafio traz um mapa novo todo dia.',
  onde: { celular: 'sim', computador: 'sim', controle: 'sim' },
  peso: 0.5,
  paraPais: 'Tem monstros e combate de fantasia, sem sangue. Os clarões podem ser suavizados no menu de pausa.',
  chaveRecorde: 'brasa.recorde',
  lerRecorde: n => `onda\u00a0${n}`,
};

export const poeira: JogoPronto = {
  situacao: 'pronto',
  id: 'poeira',
  categoria: 'Corrida',
  nome: 'Drift na Serra',
  genero: 'Derrapagem na terra',
  imagem: '/img/poeira-figurinha.webp',
  endereco: '/jogar/poeira/',
  detalhes: '/jogos/poeira/',
  resumo: 'Derrape pela estrada de terra da serra, entre ipês em flor. Quanto mais o carro anda de lado, mais pontos.',
  onde: { celular: 'sim', computador: 'sim', controle: 'sim' },
  peso: 0.2,
  paraPais: 'É uma corrida de carro sozinho, sem outras pessoas na pista.',
  chaveRecorde: 'poeira.recorde',
  lerRecorde: n => `${n.toLocaleString('pt-BR')} pontos`,
};

export const cerejeira: JogoPronto = {
  situacao: 'pronto',
  id: 'cerejeira',
  categoria: 'Corrida',
  nome: 'Drift no Lago',
  genero: 'Derrapagem à beira do lago',
  imagem: '/img/cerejeira-figurinha.webp',
  endereco: '/jogar/cerejeira/',
  detalhes: '/jogos/cerejeira/',
  resumo: 'Derrape entre o lago, a mata e uma vila com cerejeiras. O carro roda fácil, e quem segura a curva pontua mais.',
  onde: { computador: 'sim', controle: 'sim' },
  peso: 60,
  paraPais: 'É uma corrida de carro sozinho, sem outras pessoas na pista.',
  chaveRecorde: 'cerejeira.recorde',
  lerRecorde: n => `${n.toLocaleString('pt-BR')} pontos`,
};

export const marBravo: JogoPronto = {
  situacao: 'pronto',
  id: 'mar-bravo',
  categoria: 'Aventura',
  nome: 'Resgate no Temporal',
  genero: 'Resgate no mar',
  imagem: '/img/mar-bravo-figurinha.webp',
  endereco: '/jogar/mar-bravo/',
  detalhes: '/jogos/mar-bravo/',
  resumo: 'Enfrente o temporal, ache os pescadores e leve todos ao farol. Encher o barco dá mais tempo para resgatar.',
  onde: { celular: 'sim', computador: 'sim', controle: 'sim' },
  peso: 0.2,
  paraPais: 'É um salvamento no mar, e ninguém se fere. Os relâmpagos são fracos e podem ser desligados no menu de pausa.',
  chaveRecorde: 'mar-bravo.recorde',
  lerRecorde: n => `${n} ${n === 1 ? 'pescador' : 'pescadores'}`,
};

export const jogos: Jogo[] = [
  brasa,
  poeira,
  cerejeira,
  marBravo,
  { situacao: 'em-breve', id: 'surfe', nome: 'Surfe', genero: 'Manobras na onda', imagem: '/img/vaga-surfe.svg' },
  { situacao: 'em-breve', id: 'ladeira', nome: 'Ladeira', genero: 'Descida de skate', imagem: '/img/vaga-ladeira.svg' },
];

/** A busca, os filtros e os mais jogados só aparecem com esta quantidade de jogos prontos. Com menos, é mais rápido olhar o álbum. */
export const JOGOS_PARA_FILTRAR = 10;
export const muitosJogos = jogos.filter(j => j.situacao === 'pronto').length >= JOGOS_PARA_FILTRAR;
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
