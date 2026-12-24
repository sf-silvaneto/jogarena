// Cadastro único dos jogos. A página inicial é montada a partir daqui.
interface Base {
  id: string;
  nome: string;
  imagem: string;
}
export type Entrada = 'celular' | 'computador' | 'controle';
/** Quem falta não funciona. Use 'em-teste' enquanto ninguém jogou assim em um aparelho de verdade. */
export type Compatibilidade = Partial<Record<Entrada, 'sim' | 'em-teste'>>;
export interface JogoPronto extends Base {
  situacao: 'pronto';
  endereco: string;
  detalhes: string;
  /** O que se faz no jogo, sem termo de quem já joga. */
  resumo: string;
  onde: Compatibilidade;
  /** Chave do localStorage em que o jogo guarda a melhor onda. */
  chaveRecorde: string;
}
export interface JogoFuturo extends Base {
  situacao: 'em-breve';
  genero: string;
}
export type Jogo = JogoPronto | JogoFuturo;

export const brasa: JogoPronto = {
  situacao: 'pronto',
  id: 'brasa',
  nome: 'Brasa',
  imagem: '/img/brasa-figurinha.webp',
  endereco: '/jogar/brasa/',
  detalhes: '/jogos/brasa/',
  resumo: 'Construa torres e não deixe os monstros apagarem o fogo. Aqui o mapa muda a cada partida.',
  onde: { celular: 'sim', computador: 'sim', controle: 'em-teste' },
  chaveRecorde: 'brasa.recorde',
};

export const jogos: Jogo[] = [
  brasa,
  { situacao: 'em-breve', id: 'barco', nome: 'Barco na tempestade', genero: 'Aventura no mar', imagem: '/img/vaga-barco.svg' },
  { situacao: 'em-breve', id: 'surfe', nome: 'Surfe', genero: 'Manobras na onda', imagem: '/img/vaga-surfe.svg' },
  { situacao: 'em-breve', id: 'ladeira', nome: 'Ladeira', genero: 'Descida de skate', imagem: '/img/vaga-ladeira.svg' },
];
