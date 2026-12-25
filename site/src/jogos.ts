// Cadastro único dos jogos. A página inicial é montada a partir daqui.
interface Base {
  id: string;
  nome: string;
  imagem: string;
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
  /** O que se faz no jogo, sem termo de quem já joga. */
  resumo: string;
  onde: Compatibilidade;
  /** Chave do localStorage em que o jogo guarda o melhor resultado, e como ele se le. */
  chaveRecorde: string;
  lerRecorde: (n: number) => string;
}
export interface JogoFuturo extends Base {
  situacao: 'em-breve';
  genero: string;
}
export type Jogo = JogoPronto | JogoFuturo;

export const brasa: JogoPronto = {
  situacao: 'pronto',
  id: 'brasa',
  categoria: 'Estratégia',
  nome: 'Brasa',
  imagem: '/img/brasa-figurinha.webp',
  endereco: '/jogar/brasa/',
  detalhes: '/jogos/brasa/',
  resumo: 'Construa torres e não deixe os monstros apagarem o fogo. Aqui o mapa muda a cada partida.',
  onde: { celular: 'sim', computador: 'sim', controle: 'em-teste' },
  chaveRecorde: 'brasa.recorde',
  lerRecorde: n => `onda\u00a0${n}`,
};

export const poeira: JogoPronto = {
  situacao: 'pronto',
  id: 'poeira',
  categoria: 'Corrida',
  nome: 'Poeira',
  imagem: '/img/poeira-figurinha.webp',
  endereco: '/jogar/poeira/',
  detalhes: '/jogos/poeira/',
  resumo: 'Dê uma volta na serra, em estrada de terra. Quanto mais o carro derrapa, mais pontos você faz.',
  onde: { celular: 'sim', computador: 'sim', controle: 'em-teste' },
  chaveRecorde: 'poeira.recorde',
  lerRecorde: n => `${n.toLocaleString('pt-BR')} pontos`,
};

export const cerejeira: JogoPronto = {
  situacao: 'pronto',
  id: 'cerejeira',
  categoria: 'Corrida',
  nome: 'Cerejeira Drift',
  imagem: '/img/cerejeira-figurinha.webp',
  endereco: '/jogar/cerejeira/',
  detalhes: '/jogos/cerejeira/',
  resumo: 'Dê uma volta entre o lago e a mata, com visual de foto. Só para computador: baixa cerca de 90 MB na primeira vez.',
  onde: { computador: 'sim', controle: 'em-teste' },
  chaveRecorde: 'cerejeira.recorde',
  lerRecorde: n => `${n.toLocaleString('pt-BR')} pontos`,
};

export const marBravo: JogoPronto = {
  situacao: 'pronto',
  id: 'mar-bravo',
  categoria: 'Aventura',
  nome: 'Mar Bravo',
  imagem: '/img/mar-bravo-figurinha.webp',
  endereco: '/jogar/mar-bravo/',
  detalhes: '/jogos/mar-bravo/',
  resumo: 'Enfrente o temporal, ache os pescadores e leve todos ao farol. Encher o barco dá mais tempo para resgatar.',
  onde: { celular: 'em-teste', computador: 'sim', controle: 'em-teste' },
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
